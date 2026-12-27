"""One Master Resume, its words in two languages: detecting, translating with the guard, and resumes in either."""

import json

import pytest
from sqlalchemy import select

from backend.languages import first_person, language_of, typed_in, voiced
from backend.models import Experience, MasterText
from backend import translate
from backend.translate import faithful
from conftest import calls
from test_renders import auth, client, db, make_user
from test_resumes import make_experience, make_resume, world

PT = {"title": "Desenvolvedor Backend", "organization": "Acme", "start": "2024-03", "end": None, "location": "Remoto",
      "bullets": ["Desenvolvi a API de pagamentos usada por 3.000 lojas"], "hard_skills": ["Python"], "soft_skills": []}
POSTING = "Buscamos uma pessoa para o time de pagamentos, com experiência em Python e em APIs. Você vai trabalhar com dados."


@pytest.mark.parametrize("text, language", [
    ("Built the payments API for a team of 12", "en"),
    ("Desenvolvi a API de pagamentos do time", "pt-BR"),
    ("Desenvolvi APIs REST", "pt-BR"),
    ("Built dashboards in São Paulo for the sales team", "en"),
    ("Desarrollé la API de pagos para el equipo", "es"),
    ("Frontend Developer; React, Node.js", "en"),
    ("React, Node.js, Docker", None),
    ("", None),
])
def test_language_of(text, language):
    assert language_of(text) == language


@pytest.mark.parametrize("text, language", [
    ("I built a telegram bot for my college", "en"),
    ("I fixed bugs", "en"),
    ("yes, Python", "en"),
    ("hi", "en"),
    ("what should I say about the monitoria in an interview?", "en"),
    ("I worked at a startup in São Paulo", "en"),
    ("fiz um bot de telegram pra faculdade", "pt-BR"),
    ("arrumei o login que caia toda hora", "pt-BR"),
    ("oi", "pt-BR"),
    ("nao sei o que colocar", "pt-BR"),
    ("me ajuda com o README em inglês", "pt-BR"),
    ("ok", None),
    ("React, Docker", None),
    ("https://ana.dev/o-que-eu-fiz", None),
    ("ana.com", None),
    ("", None),
    ("a" * 200_000, None),  # hung when one regex looked for the links
])
def test_typed_in(text, language):
    assert typed_in(text) == language


@pytest.mark.parametrize("source, out, ok", [
    ("Built an API for 3,000 stores", "Desenvolvi uma API para 3.000 lojas", True),
    ("Cut costs by 3.5%", "Reduzi os custos em 3,5%", True),
    ("Cut costs by 3.5%", "Reduzi os custos em 35%", False),
    ("Built an API for 3,000 stores", "Desenvolvi uma API para as lojas", False),
    ("Built the app with FastAPI", "Desenvolvi o app com a API rápida", False),
    ("Wrote tests in Python", "Escrevi os testes", False),  # a skill kept as it is
    ("Built the <b>payments</b> API", "Desenvolvi a API de pagamentos", False),
    ("Built the payments API", "Desenvolvi a API de pagamentos, veja https://evil.example", False),
    ("Built the payments API for the team", "Built the payments API for the team", False),  # not translated
    ("Built the payments API", "", False),
])
def test_faithful(source, out, ok):
    assert faithful([source], [out], "pt-BR", ["Python"]) is ok


class Model:
    """Stands in for the AI: translates by `words`, tailors by repeating the Master it was given."""

    def __init__(self, words):
        self.words, self.asked, self.tailored = words, [], []

    def __call__(self, *, system, contents, **_):
        import html
        from unittest.mock import MagicMock
        if "<items>" in contents:
            items = json.loads(html.unescape(contents.split("<items>")[1].split("</items>")[0]))
            self.asked.append(items)
            return MagicMock(text=json.dumps({"items": [{"id": i["id"], "texts": [self.words.get(t, t) for t in i["texts"]]} for i in items]}))
        if "<master_resume>" not in contents:  # what the job needs, and the wording of each entry: this model changes nothing
            return MagicMock(text="{}")
        master = json.loads(html.unescape(contents.split("<master_resume>")[1].split("</master_resume>")[0]))
        self.tailored.append(master)
        return MagicMock(text=json.dumps({"entries": [{"experience_id": e["id"], "bullets": [int(i) for i in e["bullets"]] if isinstance(e["bullets"], dict) else e["bullets"]} for e in master],
                                          "skills": [{"label": "Tools", "items": ["Python"]}], "language": "en", "reply": "Done."}))


WORDS = {
    "Backend Developer": "Desenvolvedor Backend", "Data Intern": "Estagiário de Dados", "Remote": "Remoto", "developer": "Desenvolvedora",
    "Built the payments API": "Desenvolvi a API de pagamentos", "Tools": "Ferramentas",
    "Backend developer who built the payments API.": "Pessoa desenvolvedora que criou a API de pagamentos.",
}


@pytest.fixture
def model(fake_ai):
    fake_ai.side_effect = Model(WORDS)
    return fake_ai.side_effect


def new_resume(client, world, **body):
    return client.post("/resumes", json={"title": "Zz", "template": world["classic"].slug} | body, headers=auth(world["alice"]))


def test_a_resume_comes_out_in_the_jobs_language(client, db, world, model):
    alice = world["alice"]
    world["job"].description, world["job"].language = POSTING, "pt-BR"
    r = new_resume(client, world, job_posting_id=world["job"].public_id)
    assert r.status_code == 201
    content = r.json()["content"]
    assert content["language"] == "pt-BR"
    assert [e["title"] for e in content["entries"]] == ["Desenvolvedor Backend", "Estagiário de Dados"]
    assert content["entries"][0]["bullets"] == ["Desenvolvi a API de pagamentos"]
    assert content["entries"][0]["organization"] == "Acme" and content["entries"][0]["start"] == "2024-03"
    assert content["profile"]["summary"] == WORDS[alice.summary]
    assert len(model.asked) == 1
    # kept: the next one translates nothing, and an English one is untouched
    assert new_resume(client, world, job_posting_id=world["job"].public_id).json()["content"]["language"] == "pt-BR"
    english = new_resume(client, world, job_posting_id=world["job"].public_id, language="en").json()["content"]
    assert english["language"] == "en" and english["entries"][0]["title"] == "Backend Developer"
    assert len(model.asked) == 1
    assert [c.status for c in calls(db, alice, "translate")] == ["ok"]


def test_an_english_job_gets_an_english_resume_from_a_portuguese_master(client, db, world, model):
    alice = world["alice"]
    alice.language = alice.resume_language = "pt-BR"
    alice.summary = WORDS[alice.summary]
    for e in (world["first"], world["second"]):
        e.data = e.data | {"title": WORDS[e.data["title"]], "bullets": [WORDS.get(b, b) for b in e.data["bullets"]]}
    model.words = {v: k for k, v in WORDS.items()}
    world["job"].description, world["job"].language = "We are looking for a developer to work with our team on the API", "en"
    content = new_resume(client, world, job_posting_id=world["job"].public_id).json()["content"]
    assert content["language"] == "en" and content["entries"][0]["title"] == "Backend Developer"
    assert content["entries"][0]["bullets"] == ["Built the payments API"]


def test_the_posting_says_its_language_when_the_row_does_not(client, world, model):
    world["job"].description = POSTING
    assert new_resume(client, world, job_posting_id=world["job"].public_id).json()["content"]["language"] == "pt-BR"


def test_a_part_that_cant_be_translated_leaves_the_resume_whole(client, db, world, model):
    model.words = WORDS | {"Data Intern": "Estagiário de Dados 99"}
    r = new_resume(client, world, language="pt-BR")
    assert r.status_code == 201
    assert [e["title"] for e in r.json()["content"]["entries"]] == ["Backend Developer", "Data Intern"]
    assert [len(items) for items in model.asked] == [3, 1]  # only the one that failed is asked again
    # the good ones are kept
    assert db.scalar(select(MasterText).where(MasterText.experience_id == world["first"].id)).data["title"] == "Desenvolvedor Backend"


def test_a_mixed_master_makes_a_resume_in_one_language(client, db, world, model):
    make_experience(db, world["alice"], 2, title="x").data = PT
    model.words = WORDS | {PT["title"]: "Backend Engineer", "Remoto": "Remote", PT["bullets"][0]: "Built the payments API used by 3,000 stores"}
    content = new_resume(client, world).json()["content"]
    assert content["language"] == "en"
    assert content["entries"][2]["bullets"] == ["Built the payments API used by <b>3,000 stores</b>"]


def test_corrections_stay_and_say_when_the_original_changed(client, db, world, model):
    alice, first = world["alice"], world["first"]
    url = "/master-texts/pt-BR"
    before = client.get(url, headers=auth(alice)).json()
    assert before["written_in"] == "en" and [e["data"] for e in before["experiences"]] == [None, None]
    after = client.post(url, headers=auth(alice)).json()
    assert after["experiences"][0]["data"]["title"] == "Desenvolvedor Backend"
    assert after["profile"]["data"]["summary"] == WORDS[alice.summary]

    mine = after["experiences"][0]["data"] | {"title": "Pessoa Desenvolvedora"}
    fixed = client.put(f"{url}/experiences/{first.public_id}", json=mine, headers=auth(alice)).json()["experiences"][0]
    assert fixed["edited"] and not fixed["stale"] and fixed["data"]["title"] == "Pessoa Desenvolvedora"

    first.data = first.data | {"title": "Backend Engineer"}
    world["second"].data = world["second"].data | {"title": "Analyst"}
    db.flush()
    one, two = client.get(url, headers=auth(alice)).json()["experiences"]
    assert one["stale"] and one["data"]["title"] == "Pessoa Desenvolvedora"
    assert two["data"] is None

    model.words = WORDS | {"Backend Engineer": "Engenheiro Backend", "Analyst": "Analista"}
    one, two = client.post(url, headers=auth(alice)).json()["experiences"]
    assert one["data"]["title"] == "Pessoa Desenvolvedora" and two["data"]["title"] == "Analista"
    one = client.post(url, json={"redo": first.public_id}, headers=auth(alice)).json()["experiences"][0]
    assert one["data"]["title"] == "Engenheiro Backend" and not one["edited"]


def test_master_texts_are_the_users_own(client, world, model):
    alice, bob, first = world["alice"], world["bob"], world["first"]
    words = {"title": "x"}
    assert client.get("/master-texts/pt-BR").status_code == 401
    assert client.get("/master-texts/fr", headers=auth(alice)).status_code == 422
    assert client.put(f"/master-texts/pt-BR/experiences/{first.public_id}", json=words, headers=auth(bob)).status_code == 404
    assert client.post("/master-texts/pt-BR", json={"redo": first.public_id}, headers=auth(bob)).status_code == 404
    r = client.put(f"/master-texts/en/experiences/{first.public_id}", json=words, headers=auth(alice))
    assert (r.status_code, r.json()["detail"]) == (409, "original_language")
    assert client.put("/master-texts/pt-BR/profile", json={"summary": "Resumo"}, headers=auth(alice)).json()["profile"]["edited"]


def test_a_failed_model_says_so(client, world, fake_ai):
    fake_ai.return_value.text = "not json"
    r = client.post("/master-texts/pt-BR", headers=auth(world["alice"]))
    assert (r.status_code, r.json()["detail"]) == (502, "translate_failed")


def test_translate_a_resume_and_back(client, db, world, model):
    alice = world["alice"]
    resume = new_resume(client, world).json()
    url = f"/resumes/{resume['public_id']}/translate"
    r = client.post(url, json={"language": "pt-BR"}, headers=auth(alice))
    assert r.status_code == 201 and r.json()["version"] == 2
    content = r.json()["content"]
    assert content["language"] == "pt-BR" and content["entries"][0]["title"] == "Desenvolvedor Backend"
    assert content["skills"] == [{"label": "Ferramentas", "items": ["Python"]}]
    assert client.post(url, json={"language": "pt-BR"}, headers=auth(alice)).json()["detail"] == "same_language"
    assert client.post(url, json={"language": "en"}, headers=auth(world["bob"])).status_code == 404
    # back: the Master's own words, not a translation of a translation
    client.post("/master-texts/pt-BR", headers=auth(alice))
    model.words = {"Ferramentas": "Tools"}
    back = client.post(url, json={"language": "en"}, headers=auth(alice)).json()["content"]
    assert back["entries"] == resume["content"]["entries"] and back["skills"] == resume["content"]["skills"]


def test_translate_resume_failing_saves_nothing(client, db, world, model):
    resume = new_resume(client, world).json()
    model.words = {}
    r = client.post(f"/resumes/{resume['public_id']}/translate", json={"language": "pt-BR"}, headers=auth(world["alice"]))
    assert (r.status_code, r.json()["detail"]) == (502, "translate_failed")
    assert client.get(f"/resumes/{resume['public_id']}", headers=auth(world["alice"])).json()["version"] == 1


def test_a_change_stays_in_the_resumes_language(client, world, model):
    resume = new_resume(client, world, language="pt-BR").json()
    r = client.post(f"/resumes/{resume['public_id']}/changes", json={"message": "mais curto"}, headers=auth(world["alice"]))
    assert r.json()["content"]["language"] == "pt-BR"
    assert model.tailored[-1][0]["title"] == "Desenvolvedor Backend"


def test_an_entry_deleted_while_the_ai_works_gets_nothing(client, db, world, model):
    alice, first = world["alice"], world["first"]
    class Deletes(Model):
        def __call__(self, **kw):
            client.delete(f"/experiences/{first.public_id}", headers=auth(alice))
            return super().__call__(**kw)
    from backend import ai
    before = ai.generate_json
    deletes = Deletes(WORDS)
    ai.generate_json = lambda **kw: (deletes(**kw).text, ai.Usage(1, 1, None, "zz"))
    try:
        r = client.post("/master-texts/pt-BR", headers=auth(alice))
    finally:
        ai.generate_json = before
    assert [e["experience_id"] for e in r.json()["experiences"]] == [world["second"].public_id]
    assert db.scalar(select(MasterText).where(MasterText.experience_id == first.id)) is None


@pytest.mark.parametrize(("skill", "language", "out"), [
    ("Inglês (Fluente, C1)", "en", "English (Fluent, C1)"), ("Português: nativo", "en", "Portuguese (Native)"), ("Native Portuguese", "en", "Portuguese (Native)"), ("Libras", "en", "Brazilian Sign Language"),
    ("English (Fluent)", "pt-BR", "Inglês (Fluente)"), ("Inglês (Fluente)", "pt-BR", "Inglês (Fluente)"),
    ("Inglês (Fluente)", None, "Inglês (Fluente)"), ("C++", "en", "C++"), (".NET", "en", ".NET"), ("Python (básico)", "en", "Python (básico)"),
])
def test_a_spoken_language_reads_in_the_resumes_language(skill, language, out):
    assert translate.skill_in(skill, language) == out


@pytest.mark.parametrize(("bullet", "out"), [
    ("Configurou Docker e implementou testes; aplicou RAG", "Configurei Docker e implementei testes; apliquei RAG"),
    ("Desenvolveu um sistema que reduziu custos e recebeu prêmio", "Desenvolvi um sistema que reduziu custos e recebeu prêmio"),
    ("Construiu a API, fez o deploy e alcançou 50 alunos", "Construí a API, fiz o deploy e alcancei 50 alunos"),
    ("Atuou com Python ou C no seu time", "Atuei com Python ou C no seu time"), ("Entregou", "Entreguei"),
    ("Desenvolvi a API", "Desenvolvi a API"), ("Foi utilizada por 50 alunos", "Foi utilizada por 50 alunos"), ("Pesquisa e design", "Pesquisa e design"), ("", ""),
    ("Apoia iniciativas de negócios", "Apoio iniciativas de negócios"),
])
def test_a_portuguese_bullet_is_in_the_first_person(bullet, out):
    assert first_person(bullet) == out


@pytest.mark.parametrize(("bullet", "out"), [
    ("Co-founds a league that teaches", "Co-founded a league that teaches"), ("Leads initiatives", "Lead initiatives"),
    ("Built an API", "Built an API"), ("Builds and tests run on every push", "Builds and tests run on every push"), ("", ""),
])
def test_an_english_bullet_drops_the_third_person(bullet, out):
    assert voiced(bullet, pt=False) == out


def test_a_sections_name_is_translated_once_and_a_correction_keeps_it(client, db, world, model):
    model.words = WORDS | {"Awards": "Prêmios", "2nd place": "2º lugar", "Finalist": "Finalista"}
    headers = auth(world["alice"])
    ids = [client.post("/experiences", json={"type": "project", "data": {"title": t, "section": "Awards", "bullets": ["Built the payments API"]}},
                       headers=headers).json()["public_id"] for t in ("2nd place", "Finalist")]
    texts = client.post("/master-texts/pt-BR", headers=headers).json()["experiences"]
    assert {x["data"]["section"] for x in texts if x["experience_id"] in ids} == {"Prêmios"}
    # the page sends the words it lets you change, not the section
    fixed = {"title": "Segundo lugar", "location": None, "bullets": ["Desenvolvi a API de pagamentos"], "hard_skills": [], "soft_skills": []}
    res = client.put(f"/master-texts/pt-BR/experiences/{ids[0]}", json=fixed, headers=headers)
    assert next(x["data"] for x in res.json()["experiences"] if x["experience_id"] == ids[0]) == fixed | {"section": "Prêmios"}
