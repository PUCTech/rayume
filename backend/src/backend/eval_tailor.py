"""Runs job tailoring on the cases in backend/eval/cases/ and writes a side-by-side Markdown report, so a prompt or
pipeline change is judged on the same inputs every time instead of by feel.

Run from backend/ (needs OPENROUTER_API_KEY; spends real tokens, a few cents a run on Haiku):
    uv run python -m backend.eval_tailor                       # both pipelines, every case
    uv run python -m backend.eval_tailor --pipeline staged --case thin-master-ptbr --model anthropic/claude-sonnet-5.5

Each case is a JSON file: user (name, email, profession, summary), experiences (id, type, data as in
experiences.data), and job (title, company, description) or null. Add real ones (with consent, contacts removed):
the cases are the product's test set, and the report is what you read before shipping a prompt change.

What to read in the report:
- dropped: bullets the model wrote that grounded() threw away (it invented something). High means the prompt pushes
  the model to invent, or the check is too strict for that language.
- unchanged: bullets shown exactly as in the master. High on a job means it wasn't tailored.
- fell back: staged only, rewrites replaced by their own source bullet.
"""

import argparse
import json
import time
from pathlib import Path
from types import SimpleNamespace

from . import resume_staged, resume_tailor
from .config import settings
from .models import ExperienceType

CASES = Path(__file__).parents[2] / "eval" / "cases"


def load(path: Path):
    case = json.loads(path.read_text())
    u = case["user"]
    user = SimpleNamespace(name=u["name"], email=u.get("email", "case@example.com"), phone=None, address=None,
                           links=[], profession=u.get("profession"), summary=u.get("summary"))
    experiences = [SimpleNamespace(public_id=e["id"], type=ExperienceType(e["type"]),
                                   data={"organization": None, "start": None, "end": None, "location": None,
                                         "hard_skills": [], "soft_skills": [], **e["data"]})
                   for e in case["experiences"]]
    job = SimpleNamespace(**case["job"]) if case.get("job") else None
    return user, experiences, job


def run_single(user, experiences, job):
    """The single call, with finish()'s counts (tailor_resume itself only returns the content)."""
    counts = {}
    real = resume_tailor.finish

    def counting(*args, **kwargs):
        content, removed, reply, stats = real(*args, **kwargs)
        counts.update(stats)
        return content, removed, reply, stats

    resume_tailor.finish = counting
    try:
        content, tokens, _, _ = resume_tailor.tailor_resume(user, experiences, job)
    finally:
        resume_tailor.finish = real
    return content, {**counts, "tokens": tokens, "calls": 1}


def run_staged(user, experiences, job):
    content, _, stats = resume_staged.run(user, experiences, job)
    return content, stats


PIPELINES = {"single": run_single, "staged": run_staged}


def section(name: str, content: dict, stats: dict, seconds: float, master: dict) -> list[str]:
    p = content["profile"]
    lines = [f"#### {name}", "",
             f"{seconds:.1f}s, {stats.get('calls')} calls, {stats.get('tokens')} tokens. Bullets written "
             f"{stats.get('bullets_written', 0)}, dropped {stats.get('bullets_dropped', 0)}, unchanged "
             f"{stats.get('bullets_unchanged', 0)}, fell back {stats.get('rewrites_fell_back', '–')}. Summary "
             f"sentences dropped {stats.get('summary_sentences_dropped', 0)}"
             + (", headline dropped" if stats.get("headline_dropped") else "") + ".", ""]
    if stats.get("needs"):
        lines += [f"Needs: {', '.join(stats['needs'])}", ""]
    lines += [f"**{p.get('profession')}**", "", f"> {p.get('summary') or '(no summary)'}", ""]
    for entry in content["entries"]:
        lines.append(f"- **{entry['title']}**{' — ' + entry['organization'] if entry.get('organization') else ''}")
        for bullet in entry["bullets"]:
            mark = " ⟲" if bullet in master.get(entry["title"], []) else ""
            lines.append(f"  - {bullet}{mark}")
    lines.append("")
    lines += [f"- {g['label']}: {', '.join(g['items'])}" for g in content.get("skills", [])]
    return lines + [""]


def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--pipeline", choices=[*PIPELINES, "both"], default="both")
    parser.add_argument("--case", help="one case's file name, without .json")
    parser.add_argument("--model", help="an OpenRouter slug instead of AI_MODEL")
    parser.add_argument("--out", type=Path, default=Path("eval-report.md"))
    args = parser.parse_args()
    if not settings.openrouter_api_key:
        raise SystemExit("Set OPENROUTER_API_KEY in backend/.env first.")
    if args.model:
        settings.ai_model = args.model
    settings.tailor_pipeline = "single"  # run_staged calls the staged pipeline directly
    names = list(PIPELINES) if args.pipeline == "both" else [args.pipeline]
    paths = [CASES / f"{args.case}.json"] if args.case else sorted(CASES.glob("*.json"))

    report = [f"# Tailoring eval, {time.strftime('%Y-%m-%d %H:%M')}, {settings.ai_model}", "",
              "⟲ marks a bullet shown exactly as in the master.", ""]
    totals = {n: {"bullets_written": 0, "bullets_dropped": 0, "bullets_unchanged": 0, "tokens": 0, "failed": 0}
              for n in names}
    for path in paths:
        user, experiences, job = load(path)
        master = {e.data["title"]: e.data.get("bullets", []) for e in experiences}
        report += [f"## {path.stem}", "", f"Job: {job.title} at {job.company}" if job else "No job (master only)", ""]
        report += ["<details><summary>Master</summary>", ""]
        for e in experiences:
            report += [f"- **{e.data['title']}**"] + [f"  - {b}" for b in e.data.get("bullets", [])]
        report += ["", "</details>", ""]
        for name in names:
            started = time.monotonic()
            try:
                content, stats = PIPELINES[name](user, experiences, job)
            except Exception as error:  # noqa: BLE001 — a failed case is a result, not a crash
                totals[name]["failed"] += 1
                report += [f"#### {name}", "", f"**Failed:** {type(error).__name__}: {str(error)[:300]}", ""]
                continue
            for key in ("bullets_written", "bullets_dropped", "bullets_unchanged", "tokens"):
                totals[name][key] += stats.get(key) or 0
            report += section(name, content, stats, time.monotonic() - started, master)
        print(f"done {path.stem}")

    summary = ["## Totals", "", "| pipeline | written | dropped | unchanged | tokens | failed |", "|---|---|---|---|---|---|"]
    summary += [f"| {n} | {t['bullets_written']} | {t['bullets_dropped']} | {t['bullets_unchanged']} | {t['tokens']} "
                f"| {t['failed']} |" for n, t in totals.items()]
    args.out.write_text("\n".join(report[:4] + summary + [""] + report[4:]))
    print(f"wrote {args.out}")


if __name__ == "__main__":
    main()
