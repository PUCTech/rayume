"""Does translating the Master Resume keep its facts, on the real model? One invented student, one posting in English and
one in Portuguese. Costs a few cents, so it runs by hand, from backend/ (OPENROUTER_API_KEY in .env, no database):

    uv run python languages_eval.py
"""

import json
from types import SimpleNamespace as Row

from backend import translate
from backend.languages import language_of
from backend.models import ExperienceType
from backend.resume_tailor import tailor_resume

USER = Row(name="Ana Lima", address=None, profession="Computer science student", links=[],
           email="ana@example.com", phone=None, summary="Backend student who shipped a payments API used by 3,000 stores.")
MASTER = [
    ("job00000000a", ExperienceType.professional, {
        "title": "Backend Intern", "organization": "Nimbus", "location": "Remote", "start": "2025-02", "end": None,
        "bullets": ["Built a Kafka consumer in Python that cut failed syncs by 40%",
                    "Helped migrate 12 services from Heroku to Kubernetes",
                    "Reduced p95 latency from 1.8 s to 350 ms by adding Redis caching"],
        "hard_skills": ["Python", "Kafka", "Kubernetes", "Redis"], "soft_skills": ["Teamwork"]}),
    ("project0000b", ExperienceType.project, {
        "title": "Campus menu app", "organization": None, "location": None, "start": "2024-03", "end": "2024-11",
        "bullets": ["Shipped a Next.js app that 2,000 students open each month",
                    "Wrote end-to-end tests with Playwright, covering 85% of the flows"],
        "hard_skills": ["Next.js", "TypeScript", "Playwright"], "soft_skills": []}),
    ("education00c", ExperienceType.education, {
        "title": "BSc in Computer Science", "organization": "PUC-SP", "location": "São Paulo", "start": "2023-02", "end": "2026-12",
        "bullets": ["Teaching assistant for Data Structures, with 60 students"], "hard_skills": ["C"], "soft_skills": []}),
]
JOBS = {
    "en": "We are looking for a backend intern to work with Python, Kafka and PostgreSQL. You will build and test the APIs our stores use.",
    "pt-BR": "Buscamos uma pessoa estagiária de backend para trabalhar com Python, Kafka e PostgreSQL. Você vai construir e testar as APIs que nossas lojas usam.",
}


def check(name: str, ok: bool) -> bool:
    print("ok  " if ok else "FAIL", name)
    return ok


def words(content: dict) -> list[str]:
    return [t for t in [content["profile"].get("summary"), *(b for e in content["entries"] for b in e["bullets"])] if t]


def main() -> bool:
    user_words = {"profession": USER.profession, "summary": USER.summary}
    english = [translate.Entry(id, type, data) for id, type, data in MASTER]
    parts = {translate.PROFILE: user_words} | {e.public_id: translate.words_of(e.data) for e in english}
    done, usage = translate.translate(parts, "pt-BR")
    cost = usage.cost_usd or 0
    ok = check(f"every part translated ({len(done)} of {len(parts)})", done.keys() == parts.keys())
    for id, out in done.items():
        for before, after in zip(translate.flat(parts[id]), translate.flat(out)):
            if before != after:
                print(f"       {before}\n    -> {after}")
    if not ok:
        return False
    portuguese = [translate.Entry(e.public_id, e.type, e.data | done[e.public_id]) for e in english]
    for language, entries, profile in (("en", english, user_words), ("pt-BR", portuguese, done[translate.PROFILE])):
        job = Row(title="Backend Intern", company="Acme", description=JOBS[language])
        content, used, _, _ = tailor_resume(USER, entries, job, profile=profile)
        cost += used.cost_usd or 0
        said = words(content)
        ok &= check(f"{language}: one language", all(language_of(t) in (language, None) for t in said))
        ok &= check(f"{language}: no PostgreSQL, which only the posting has", "PostgreSQL" not in json.dumps(content))
        ok &= check(f"{language}: the 40% is still there", any("40%" in t for t in said))
        print("      ", "\n       ".join(said))
    print(f"cost: ${cost:.4f}")
    return ok


if __name__ == "__main__":
    raise SystemExit(0 if main() else 1)
