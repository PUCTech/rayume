#!/usr/bin/env python3
"""Scrape the Overleaf resume/CV template gallery into a local manifest + .tex files.

Overleaf has no public API for the gallery, but every template page is server-rendered HTML that
carries the template's metadata (name, author, license, last-updated, abstract, tags) and, inside
the "View Source" modal, the main LaTeX source. This script walks the paginated listing under
`/latex/templates/tagged/cv`, then fetches each template page and extracts all of that.

Output (under --out, default data/):
  manifest.jsonl   one JSON object per line (see `entry` below); also used by `load_overleaf.py`
  tex/<slug>.tex   the main source of each template that has one

It is deliberately stdlib-only, sequential and polite: it sets a real User-Agent and waits
--delay seconds between detail-page requests (please keep the default). It resumes: a slug already
in the manifest is skipped unless you pass --force.

Caveats (see scripts/overleaf/README.md):
  - Only the *main* file is captured. Templates whose main file depends on a class file, images or
    fonts (most of them) are not complete projects here.
  - Overleaf's preview images are signed S3 URLs that expire; they are recorded, not downloaded.
  - Scraping Overleaf is against their Terms of Service. These files keep their own licenses, which
    are recorded per entry in the manifest. Review licensing before republishing anything.

Usage:
  python3 scripts/overleaf/scrape.py --pages 1 --limit 5            # smoke test
  python3 scripts/overleaf/scrape.py                                # the whole cv tag
"""

from __future__ import annotations

import argparse
import html
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = "https://www.overleaf.com"
LISTING = f"{BASE}/latex/templates/tagged/cv"
USER_AGENT = "rayume-template-scraper/1.0 (stdlib urllib)"

# a card links to /latex/templates/<slug>/<id>; the id is 12 lowercase alphanumerics in practice,
# but accept a range so an older/shorter id is not missed. The negative lookahead excludes the
# "Related Tags" links (/latex/templates/tagged/<tag>), which are not templates.
CARD_RE = re.compile(r'href="(/latex/templates/(?!tagged/)[^/"]+/[a-z0-9]{8,16})"')
LAST_PAGE_RE = re.compile(r'aria-label="Go to last page" href="[^"]*/page/(\d+)"')
OPEN_RE = re.compile(r'href="(/project/new/template/(\d+)\?([^"]*))"')
SOURCE_RE = re.compile(r'id="modalViewSource".*?<pre><code>(.*?)</code></pre>', re.S)
TITLE_RE = re.compile(r'<div class="gallery-item-title"><h1 class="h2">(.*?)</h1>', re.S)
ABSTRACT_RE = re.compile(r'<div class="gallery-abstract"[^>]*>(.*?)</div>', re.S)
TAGS_BLOCK_RE = re.compile(r'<div class="template-detail tags">(.*?)</div>\s*</div>', re.S)
TAG_RE = re.compile(r'<span class="badge-content"[^>]*>([^<]*)</span>')
PREVIEW_RE = re.compile(r'<img src="(https://writelatex\.s3\.amazonaws\.com/published_ver/[^"]+)"')
PDF_RE = re.compile(r'href="(/latex/templates/[^"]+\.pdf)"')
FIELD_RE = re.compile(r'<b>([A-Za-z ]+):</b></div><div>(.*?)</div>', re.S)
_TAG_STRIP = re.compile(r"<[^>]+>")


def clean(s: str) -> str:
    """Strip tags and entities, then collapse whitespace to single spaces."""
    return " ".join(html.unescape(_TAG_STRIP.sub("", s)).split())


def fetch(url: str, timeout: int = 30, retries: int = 4) -> str:
    last: BaseException | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(
                url, headers={"User-Agent": USER_AGENT, "Accept-Language": "en"}
            )
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as exc:
            # 404/410 are permanent; don't retry those
            if exc.code in (404, 410):
                raise RuntimeError(f"fetch failed for {url}: {exc}") from exc
            last = exc
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last = exc
        if attempt < retries - 1:
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"fetch failed for {url}: {last}")


def field(html_text: str, label: str) -> str | None:
    """Read one `<b>Label:</b></div><div>value</div>` pair from a template page."""
    for m in FIELD_RE.finditer(html_text):
        if m.group(1).strip() == label:
            return clean(m.group(2))
    return None


def parse_detail(html_text: str, slug: str, id_: str, url: str) -> dict:
    entry: dict = {
        "slug": slug,
        "id": id_,
        "url": url,
        "name": None,
        "author": None,
        "license": None,
        "last_updated": None,
        "abstract": None,
        "tags": [],
        "main_file": None,
        "latex_engine": None,
        "tex_image": None,
        "template_version_id": None,
        "preview_url": None,
        "pdf_url": None,
        "tex": None,
    }

    m = TITLE_RE.search(html_text)
    if m:
        entry["name"] = clean(m.group(1))

    entry["author"] = field(html_text, "Author")
    entry["license"] = field(html_text, "License")
    entry["last_updated"] = field(html_text, "Last Updated")

    m = ABSTRACT_RE.search(html_text)
    if m:
        entry["abstract"] = clean(m.group(1))

    m = TAGS_BLOCK_RE.search(html_text)
    if m:
        entry["tags"] = [clean(t) for t in TAG_RE.findall(m.group(1)) if clean(t)]

    m = OPEN_RE.search(html_text)
    if m:
        entry["template_version_id"] = m.group(2)
        # the href is HTML-escaped (&amp;), so unescape before splitting query params
        qs = urllib.parse.parse_qs(html.unescape(m.group(3)))
        entry["main_file"] = (qs.get("mainFile") or [None])[0]
        entry["latex_engine"] = (qs.get("latexEngine") or [None])[0]
        entry["tex_image"] = (qs.get("texImage") or [None])[0]

    m = PREVIEW_RE.search(html_text)
    if m:
        entry["preview_url"] = m.group(1)

    m = PDF_RE.search(html_text)
    if m:
        entry["pdf_url"] = BASE + m.group(1)

    m = SOURCE_RE.search(html_text)
    if m:
        entry["tex"] = html.unescape(m.group(1)).strip()

    return entry


def last_page(html_text: str) -> int:
    m = LAST_PAGE_RE.search(html_text)
    return int(m.group(1)) if m else 1


def listing_templates(html_text: str) -> list[tuple[str, str, str]]:
    """Return unique (slug, id, url) from a listing page, in document order."""
    seen: set[str] = set()
    out: list[tuple[str, str, str]] = []
    for href in CARD_RE.findall(html_text):
        slug, id_ = href.rsplit("/", 2)[1:]
        if id_ in seen:
            continue
        seen.add(id_)
        out.append((slug, id_, BASE + href))
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--tag", default="cv", help="gallery tag (default cv)")
    ap.add_argument("--pages", type=int, default=0, help="listing pages to read (0 = all)")
    ap.add_argument("--limit", type=int, default=0, help="max templates to fetch (0 = all)")
    ap.add_argument("--delay", type=float, default=0.5, help="seconds between detail requests")
    ap.add_argument("--out", type=Path, default=Path("scripts/overleaf/data"))
    ap.add_argument("--force", action="store_true", help="re-fetch templates already in the manifest")
    args = ap.parse_args()

    listing = f"{BASE}/latex/templates/tagged/{args.tag}"
    out_dir: Path = args.out
    tex_dir = out_dir / "tex"
    tex_dir.mkdir(parents=True, exist_ok=True)
    manifest = out_dir / "manifest.jsonl"

    done: dict[str, dict] = {}
    if manifest.exists():
        for line in manifest.read_text().splitlines():
            if not line.strip():
                continue
            item = json.loads(line)
            done[item["id"]] = item

    # 1) enumerate the listing pages
    first = fetch(listing)
    pages = args.pages or last_page(first)
    print(f"tag={args.tag!r}: {pages} listing pages", file=sys.stderr)

    candidates: list[tuple[str, str, str]] = []
    for page in range(1, pages + 1):
        url = listing if page == 1 else f"{listing}/page/{page}"
        text = first if page == 1 else fetch(url)
        found = listing_templates(text)
        candidates.extend(found)
        print(f"  page {page}/{pages}: {len(found)} templates ({len(candidates)} so far)", file=sys.stderr)
        if args.limit and len(candidates) >= args.limit:
            candidates = candidates[: args.limit]
            break

    if args.limit:
        candidates = candidates[: args.limit]

    # dedupe across pages: a template can appear in the top-picks banner and the recent list, and
    # a listing link can repeat. Keep the first occurrence (by id).
    deduped: dict[str, tuple[str, str, str]] = {}
    for slug, id_, url in candidates:
        deduped.setdefault(id_, (slug, id_, url))
    candidates = list(deduped.values())
    if args.limit:
        candidates = candidates[: args.limit]

    # 2) fetch each template page
    total = len(candidates)
    fetched = skipped = failed = 0
    slug_count: dict[str, int] = {}
    with manifest.open("a", encoding="utf-8") as out:
        for i, (slug, id_, url) in enumerate(candidates, 1):
            if id_ in done and not args.force:
                skipped += 1
                print(f"  [{i}/{total}] skip {slug} (already fetched)", file=sys.stderr)
                continue
            try:
                text = fetch(url)
                entry = parse_detail(text, slug, id_, url)
            except Exception as exc:  # noqa: BLE001 — one bad page must never abort the run
                failed += 1
                print(f"  [{i}/{total}] FAIL {slug}: {exc}", file=sys.stderr)
                continue
            fetched += 1
            if entry["tex"]:
                # Overleaf slugs can collide; keep a unique filename so no source is overwritten
                n = slug_count.get(slug, 0) + 1
                slug_count[slug] = n
                fname = slug if n == 1 else f"{slug}-{n}"
                (tex_dir / f"{fname}.tex").write_text(entry["tex"], encoding="utf-8")
            out.write(json.dumps(entry, ensure_ascii=False) + "\n")
            out.flush()
            print(
                f"  [{i}/{total}] {slug}  ({entry['name'] or '?'}, "
                f"{'tex' if entry['tex'] else 'no source'})",
                file=sys.stderr,
            )
            if i < total and args.delay:
                time.sleep(args.delay)

    print(
        f"\ndone: {total} candidates, {fetched} fetched, {skipped} skipped, {failed} failed",
        file=sys.stderr,
    )
    print(f"manifest: {manifest}", file=sys.stderr)
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
