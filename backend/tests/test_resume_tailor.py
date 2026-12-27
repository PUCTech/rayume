from types import SimpleNamespace as Row

import pytest

from backend.latex import build_body
from backend.resume_tailor import _in_order, bolded, closest, emphasized, fits_one_page, for_internship, grounded, lost, new_field, newest_first, stems, tidied, with_facts, without_praise, worth_it
from backend.schemas import ResumeContent


def entry(id, start, end, bullets=()):
    return Row(public_id=id, data={"start": start, "end": end, "bullets": list(bullets)})


def test_entries_print_newest_first_whatever_the_model_says():
    rows = [entry("undated", None, None), entry("school", "2022-02", "2024-12"), entry("old job", "2024", "2025-07"),
            entry("current", "2025-01", None), entry("degree", "2026-02", "2029-12"), entry("newer current", "2026-09", None), entry("undated 2", None, None)]
    assert newest_first(rows) == ["newer current", "current", "degree", "old job", "school", "undated", "undated 2"]


@pytest.mark.parametrize(("title", "seniority", "is_one"), [
    ("Software Engineer, Internship - 2027", None, True), ("Estagiário(a) de Desenvolvimento", None, True), ("Programa de Estágio B3", None, True),
    ("Short Job", "intern", True), ("Internal Tools Engineer", None, False), ("Backend Developer", "junior", False),
])
def test_an_internship_is_known_by_its_title_or_its_score(title, seniority, is_one):
    assert for_internship(Row(title=title, fit={"seniority": seniority} if seniority else None)) is is_one


def test_education_prints_first_for_an_internship():
    content = {"profile": {"name": "Zz", "email": "zz@example.com"}, "entries": [
        {"type": kind, "title": kind, "organization": "Zz", "start": "2025-01", "end": None, "location": None, "bullets": [], "hard_skills": [], "soft_skills": []}
        for kind in ("professional", "education")]}
    first = build_body(ResumeContent.model_validate(content | {"education_first": True}))
    usual = build_body(ResumeContent.model_validate(content))
    assert first.index("{Education}") < first.index("{Experience}") and usual.index("{Education}") > usual.index("{Experience}")


def test_a_short_master_fits_the_page_and_a_long_one_does_not():
    assert fits_one_page([entry("a", None, None, ["x" * 120] * 4)] * 5)
    assert not fits_one_page([entry("a", None, None, ["x" * 170] * 5)] * 6)


def test_the_first_person_is_the_same_claim():
    assert grounded("Liderei o projeto", "Liderou o projeto") and not grounded("Liderei o projeto", "Ajudei no projeto")


ASKED = stems("Build REST APIs in Python with PostgreSQL relational databases")


@pytest.mark.parametrize(("rewrite", "original", "kept"), [
    ("Built an async pipeline archiving files via Graph into S3", "Built an asynchronous pipeline to archive files through Graph into S3", False),
    ("Built a dashboard with React and PostgreSQL", "Built a dashboard with React and Supabase", True),  # the job's word
    ("Wrote a game in Godot where two players trade cards by turns", "Wrote a game where two players trade cards by turns", True),  # a tool it left out
    ("Criei um jogo da velha com TypeScript e MySQL", "Criei um jogo da velha com Typescript e Mysql", True),  # spelled right
    ("Cut report time from 2h to 10 min with a FastAPI service", "Built a FastAPI service for 3 clinics, cut report time from 2h to 10 min", True),
    ("Built and tested dashboards for the sales team", "Responsible for building and testing dashboards for the sales team", True),
    ("Fui responsável por criar painéis de vendas", "Fui responsável por criar os painéis de vendas", False),
    ("Wrote small Javascript forms and Node.js scripts", "Wrote small Javascrip forms and Nodejs scripts", True),
    ("Trained 6 new cashiers on the register", "Proactive, always trained 6 new cashiers on the register", True),
])
def test_a_rewrite_has_to_earn_its_place(rewrite, original, kept):
    best, ratio = closest(rewrite, ["Something else entirely", original])
    assert best == original and worth_it(rewrite, original, ratio, ASKED) is kept


def test_a_fact_is_lost_when_its_number_or_its_words_are_gone():
    login = "Implementei autenticação (login e cadastro)"
    assert lost(login, ["Desenvolvi plataforma web com PHP"]) and not lost(login, ["Implementei login, cadastro e autenticação em PHP"])
    assert lost("Levantei dados com 52 estudantes", ["Levantei dados com estudantes"])
    praise = "Dynamic, proactive and results-driven team player who trained 6 new cashiers on the register system with a passion for excellence."
    assert not lost(praise, ["Trained 6 new cashiers on the register system."]) and lost(praise, ["Trained new cashiers."])


OWN = "Infrastructure Engineer with 3+ years in hospitals. Hands-on with Linux and Veeam. Passionate about systems."


@pytest.mark.parametrize("new,resume,out", [
    (["Infrastructure Engineer with 3 years in hospitals.", "Moved 2 servers."], "Linux, Veeam", None),
    # the years are gone: their opening is back, and "3 clinics" elsewhere is no substitute
    (["Infrastructure Engineer.", "Moved 2 servers."], "Linux, Veeam, 3 clinics", "Infrastructure Engineer with 3+ years in hospitals. Moved 2 servers."),
    # a tool said nowhere else on the resume
    (["Infrastructure Engineer with 3+ years."], "Linux", "Infrastructure Engineer with 3+ years. Hands-on with Linux and Veeam."),
    (["Infrastructure Engineer."], "Linux, Veeam", OWN),  # nothing new would be left
])
def test_a_summary_keeps_the_years_and_tools_the_person_wrote(new, resume, out):
    assert with_facts(new, OWN, resume) == (out or " ".join(new))
    assert with_facts(["Engineer.", "x" * 600], OWN, resume) == OWN  # too long with it put back


def test_a_buzzword_or_i_is_no_tool_the_summary_has_to_keep():
    assert with_facts(["Developer."], "Moving into software. I got into code at the store where I worked.", "") == "Developer."
    assert with_facts(["AI developer."], "Helping businesses with AI-powered tooling. Passionate.", "AI ad generator") == "AI developer."


@pytest.mark.parametrize("bullet,short", [
    ("Completed the full site build, from planning to deployment, demonstrating end-to-end web development capability", "Completed the full site build, from planning to deployment"),
    ("Organizei a feira de ciências da escola, demonstrando capacidade de liderança.", "Organizei a feira de ciências da escola."),
    ("Built a visitor counter using AWS Lambda and DynamoDB, demonstrating serverless compute and NoSQL integration end-to-end.", "Built a visitor counter using AWS Lambda and DynamoDB."),
    ("Presented to clients every week, demonstrating the end-to-end flow of the checkout", None),
    ("Presented to clients every week, demonstrating the new checkout", None),  # that's work
    ("Built a visitor counter on AWS Lambda, demonstrating NoSQL knowledge", None),  # a tool said nowhere else
    ("Sold phones in a shop, demonstrating the ability to serve 40 people a day", None),
    ("Taught, showcasing skills", None),  # nothing would be left
])
def test_an_ending_that_only_grades_the_person_goes(bullet, short):
    assert without_praise(bullet) == (short or bullet)


@pytest.mark.parametrize("headline,profession,titles,new", [
    ("Cloud Infrastructure Engineer", "Infrastructure Engineer", ["ICT Officer"], ["Cloud"]),
    ("Cloud Infrastructure Engineer", "Infrastructure Engineer", ["Cloud Intern"], []),  # a title they held
    ("Frontend Developer", "Software Developer", [], []),  # no field yet: it can be aimed
    ("Front-end Engineer", "Frontend Developer", [], []),
    ("AI Developer", "Desenvolvedor Backend", [], ["AI"]),
    ("Backend Developer", None, [], []),
])
def test_a_profession_with_a_field_keeps_it(headline, profession, titles, new):
    assert new_field(headline, profession, titles) == new


def test_a_page_with_room_loses_at_most_one_line_and_never_evidence():
    mine = ["Built the API", "Handled errors smoothly", "Served 3 clinics"]
    assert _in_order(mine, [2, 0], [], True) == [mine[2], mine[0]]
    assert _in_order(mine, [0, 1], [], True) == mine  # the one cut has a number
    assert _in_order([*mine[:2], "Set up access rules in Azure"], [0, 1], [], True)[2] == "Set up access rules in Azure"  # or names a tool
    assert _in_order(mine, [2], [], True) == [mine[2], mine[0], mine[1]]
    assert _in_order(mine[:2], [0], [], True) == mine[:2]
    assert _in_order(mine, [2], [], False) == [mine[2]]


@pytest.mark.parametrize("text,new", [
    ("Wrote 40 tests in Python", []),
    ("Wrote 4 tests", ["4"]),  # part of the source's 40 isn't in it
    ("GraphQL and Python tests", ["GraphQL"]),  # a sentence's first word, when it's clearly a name
    ("Wrote 40 tests at Google", ["Google"]),
])
def test_unsupported_names_what_the_source_does_not_say(text, new):
    from backend.resume_tailor import unsupported
    assert unsupported(text, "Wrote 40 tests in Python") == new


@pytest.mark.parametrize("text,source,new", [
    ("Modelled PostgreSQL tables", "Modelled tables in Supabase", []),
    ("Built React pages in Next.js", "Built pages in Next.js", []),
    ("Built Next.js pages", "Built React pages", ["Next.js"]),  # it only goes one way
    ("Built REST services in FastAPI", "Built services in FastAPI", ["REST"]),  # likely isn't by definition
    ("Used JavaScript, Node.js and PostgreSQL", "Used Javascrip, Nodejs and Postgre", []),  # spelled right, not added
    ("Built it with AngularJS", "Built it with Angular", ["AngularJS"]),  # alike, but two tools
    ("Built it with Java", "Built it with JavaScript", ["Java"]),  # a name inside another isn't that name
    ("Styled it with CSS", "Wrote it in C", ["CSS"]),
    ("Styled HTML/CSS pages in Recife-PE", "Styled pages in HTML5 and CSS3, Recife, PE", []),
    ("Wrote HTML/Django pages", "Wrote HTML pages", ["HTML/Django"]),
])
def test_a_name_may_come_from_what_a_tool_is_and_nothing_looser(text, source, new):
    from backend.resume_tailor import unsupported
    assert unsupported(text, source) == new


def test_a_grammar_fix_or_a_cut_reaches_the_checker():
    was = "Deployed the app on AWS Lambda with DynamoDB in a quarterly basis, demonstrating serverless integration end-to-end"
    assert tidied("Deployed the app on AWS Lambda with DynamoDB on a quarterly basis", was)
    assert not tidied(was + ".", was) and not tidied("Deployed the scalable app on AWS Lambda with DynamoDB", was)


def test_bold_lands_on_numbers_and_tools_only():
    lines = ["Cut report time by 40% with Redis for 1,200 clinics in the north", "Used Redis to queue jobs", "Kept <i>every</i> report under 40 pages"]
    said = ["40%", "Redis", "1,200 clinics", "in the north", "200", "40"]
    assert bolded(lines, said, ["Redis"]) == [
        "Cut report time by <b>40%</b> with <b>Redis</b> for 1,200 clinics in the north", lines[1], lines[2]]
    assert bolded(["Cut costs by 40%"], ["Cut costs by 40%"], []) == ["Cut costs by 40%"]  # the whole line isn't an emphasis


def test_numbers_and_tools_stand_out_with_no_ai():
    skills = ["Next.js", "React", "TypeScript", "C"]
    assert emphasized(["Built a dashboard with Next.js and React for over 12,000 weekly reports for an app",
                       "Cut the build time by 40% in 2024 with React and TypeScript, on call 24/7",
                       "Relevant Activities: Director, PUC Tech League; 3 talks given",
                       "Wrote <i>all</i> the docs in React", "Reached level C1 in English"], skills) == [
        "Built a dashboard with Next.js and <b>React</b> for over <b>12,000 weekly reports</b> for an app",
        "Cut the build time by <b>40%</b> in 2024 with React and <b>TypeScript</b>, on call 24/7",
        "<b>Relevant Activities:</b> Director, PUC Tech League; 3 talks given",
        "Wrote <i>all</i> the docs in React", "Reached level C1 in English"]
