"""Downloads each Overleaf template's preview image into frontend/public/previews/<overleaf id>.jpg.

Run from the repo root: python3 scripts/overleaf/previews.py   (macOS: resizes with `sips`)

Overleaf only serves previews behind S3 links signed for 4 hours, so the manifest's preview_url is
dead by the time anyone loads it. This refetches each template page for a fresh link, downloads the
image right away and shrinks it to 600px wide. load_overleaf.py then points preview_url at the file.
Existing files are skipped, so a re-run only fetches what's missing.
"""

import html
import json
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from scrape import PREVIEW_RE, USER_AGENT, fetch  # noqa: E402

ROOT = Path(__file__).parents[2]
MANIFEST = Path(__file__).parent / "data" / "manifest.jsonl"
OUT = ROOT / "frontend" / "public" / "previews"


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    failed = []
    for line in MANIFEST.read_text().splitlines():
        item = json.loads(line)
        dest = OUT / f"{item['id']}.jpg"  # slugs repeat across templates, ids don't
        if dest.exists():
            continue
        m = PREVIEW_RE.search(fetch(item["url"]))
        if not m:
            failed.append(item["slug"])
            continue
        req = urllib.request.Request(html.unescape(m.group(1)), headers={"User-Agent": USER_AGENT})
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                dest.write_bytes(resp.read())
            subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "40", "--resampleWidth", "600",
                            str(dest), "--out", str(dest)], check=True, capture_output=True)
        except Exception as e:  # one bad image shouldn't stop the batch
            dest.unlink(missing_ok=True)
            failed.append(f"{item['slug']} ({e})")
        time.sleep(0.5)
    print(f"{len(list(OUT.glob('*.jpg')))} previews in {OUT}")
    if failed:
        print(f"failed {len(failed)}: {', '.join(failed)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
