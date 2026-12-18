from backend.resume_diff import ADD, DEL, GAP, _pair, marked_bodies
from backend.schemas import ResumeContent


def content(entries, summary=None):
    return ResumeContent.model_validate({"profile": {"name": "Zz", "email": "zz@example.com", "summary": summary, "links": []},
                                         "entries": entries})


def job(bullets, skills=(), title="Dev"):
    return {"type": "professional", "title": title, "organization": "Acme", "start": "2024-01", "end": None,
            "bullets": bullets, "hard_skills": list(skills), "soft_skills": []}


def test_pair_marks_only_the_words_that_differ_and_joins_a_run():
    master, resume = _pair("Built a fast API in Python.", "Build a fast API in Go and Python.")
    assert master == f"{DEL[0]}Built{DEL[1]} a fast API in Python."
    # "Go and" is one run: the space inside it is tinted too
    assert resume == f"{ADD[0]}Build{ADD[1]} a fast API in {ADD[0]}Go{ADD[1]}{GAP[ADD]}{ADD[0]}and{ADD[1]} Python."


def test_bodies_mark_left_out_entries_new_bullets_and_skills():
    m, r = marked_bodies(
        content([job(["Led a team of four."], ["Python", "Excel"]), job(["Old work."], title="Intern")], summary="Plain."),
        content([job(["Led a team of four.", "Shipped search."], ["Python", "Go"])], summary="Plain."),
    )
    assert "\\raydel{Intern}" in m and "\\raydel{Old}\\raydelsp \\raydel{work.}" in m and "\\raydel{Excel}" in m
    assert "\\rayadd{Shipped}\\rayaddsp \\rayadd{search.}" in r and "\\rayadd{Go}" in r
    assert "Led a team of four." in r and "\\rayadd{Led" not in r and "Plain." in r


def test_tags_stay_outside_marks_and_user_sentinels_are_dropped():
    m, r = marked_bodies(content([job(["<b>Built</b> it"])]), content([job([f"<b>Build</b> it{ADD[0]}"])]))
    assert "\\textbf{\\raydel{Built}}" in m and "\\textbf{\\rayadd{Build}}" in r
    assert r.count("\\rayadd{") == 1  # the sentinel the user typed became nothing
