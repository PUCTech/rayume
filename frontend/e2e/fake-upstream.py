"""The API's outside services, faked for the end-to-end tests: the LaTeX worker and OpenRouter. Stdlib only.

    python3 e2e/fake-upstream.py [port]      (default 8200)

Point the API at it with RENDER_WORKER_URL=http://127.0.0.1:<port> and OPENROUTER_BASE_URL=http://127.0.0.1:<port>.
- POST /compile answers with a real PDF (the classic template's sample), so the editor's viewer has pages to draw.
- POST /chat/completions answers by the shape of the JSON schema the API asks for: CV import,
  refine, tailoring (one entry per id the schema allows), the home chat, job keywords or a translation. Anything else is a 400, so a new AI call
  fails loudly here instead of passing with nonsense. A prompt holding "[slow]" (put it in a job description) waits
  3 s first, so a test can look at a step halfway; a CV holding "[gaps]" imports an entry with no dates or bullets, and one holding
  "[nothing]" imports no entries at all, and one holding "[student]" a whole CV in Portuguese (STUDENT), slowly.
- POST /v1/checkout/sessions answers as Stripe's Checkout, with a page of its own (/pay) that only links back; the
  test sends the webhook.
- GET /users/<name>/repos and what it leads to answers as GitHub's API, with two repositories for anyone but "nobody" (a 404).
- POST /decisions answers the job fit's questions with a 75/100 fit, or 12 and 50 for a posting holding "[low]" or "[mid]".
  A posting holding "[many]" asks for 18 skills with long names, and reading one holding "[noskills]" fails.
Resend needs no fake: with RESEND_API_KEY empty and FRONTEND_URL on localhost, the API logs the reset link.
"""

import html
import json
import re
import sys
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit

PDF = (Path(__file__).parents[1] / "public" / "resumes" / "classic.pdf").read_bytes()

ENTRY = {
    "title": "Software engineering intern", "organization": "Acme", "start": "2024-01", "end": "2024-12",
    "location": "Remote", "bullets": ["Built an internal dashboard in React used by 40 people"],
    "hard_skills": ["React", "TypeScript"], "soft_skills": ["Teamwork"],
}


def _entry(type, source, title, organization, start, end, location, bullets, skills):
    return {"type": type, "source": source, "title": title, "organization": organization, "start": start, "end": end, "location": location,
            "bullets": bullets, "hard_skills": skills, "soft_skills": []}


STUDENT = [
    _entry("professional", "Estagiária de desenvolvimento, Loja Aurora", "Estagiária de desenvolvimento", "Loja Aurora", None, None, "Belo Horizonte", [], ["React"]),
    _entry("professional", "Atendente, Café Central", "Atendente", "Café Central", "2022-02", "2022-12", "Belo Horizonte",
           ["Atendi clientes no balcão e fechei o caixa em 3 turnos por semana"], []),
    _entry("project", "Mapa do Bandejão", "Mapa do Bandejão", None, None, None, None, ["Criei um app que mostra o cardápio e a fila do bandejão"], ["TypeScript", "Supabase"]),
    _entry("project", "Bot de prazos", "Bot de prazos", None, "2023", "2023", None, ["Desenvolvi um bot de Discord que lembra a turma dos prazos de entrega"], ["Python"]),
    _entry("education", "Ciência da Computação, UFMG", "Ciência da Computação", "UFMG", "2022", "2026", "Belo Horizonte", [], []),
]
DONE = {"Loja Aurora": ["Criei telas novas da loja virtual em React e corrigi bugs do carrinho"],
        "Mapa do Bandejão": ["Criei um app que mostra o cardápio e a fila do bandejão, usado por centenas de pessoas"]}


# what the translation call answers, from English; a text that isn't here comes back as it was, which the API refuses
PT = {
    "Software engineering intern": "Estagiário de engenharia de software", "Remote": "Remoto", "Teamwork": "Trabalho em equipe",
    "Built an internal dashboard in React used by 40 people": "Desenvolvi um painel interno em React usado por 40 pessoas",
    "Shipped a React dashboard used by 40 people": "Entreguei um painel em React usado por 40 pessoas",
    "Software engineer": "Engenheiro de software", "Student who builds web apps.": "Estudante que cria aplicações web.",
    "Developer who ships tested web apps.": "Pessoa desenvolvedora que entrega aplicações web testadas.",
}


REPOS = {
    "cafeteria-queue": ("Shows how long the queue at the university cafeteria is", "Web app used by 600 students. Built with React and FastAPI."),
    "course-notes": ("My notes from the algorithms course, week by week", ""),
}


MANY = ("Python", "Kubernetes", "Arquitetura orientada a eventos", "Terraform", "PostgreSQL", "Observabilidade com OpenTelemetry", "Docker",
        "Integração e entrega contínuas (CI/CD)", "Go", "Kafka", "Testes automatizados", "gRPC", "Git", "Amazon Web Services", "APIs REST", "Redis",
        "Desenvolvimento orientado a testes, TDD", "Segurança de aplicações web")


FOUND = [
    ("https://building.nubank.com/hiring", "How Nubank hires engineers", "Three steps: a take-home exercise, pair programming and a talk about culture."),
    ("https://entrevia.app/nubank", "Nubank interview: steps, exercise and how to prepare", "The exercise takes about ten days."),
    ("https://www.glassdoor.com/Interview/nubank", "Nubank interview questions", "Expect questions about your own code."),
]


def pt(text: str) -> str:
    """Its translation, with the bold around the same words."""
    said = PT.get(text) or PT.get(re.sub("</?b>", "", text))
    return re.sub("React|40 pessoas", r"<b>\g<0></b>", said) if said and "<b>" in text else said or text


def translate(prompt: str) -> object:
    items = json.loads(html.unescape(prompt.split("<items>")[1].split("</items>")[0]))
    return {"items": [{"id": i["id"], "texts": [pt(t) for t in i["texts"]]} for i in items]}


def answer(schema: dict, gaps: bool = False, nothing: bool = False, messages: list = []) -> object:
    props = schema.get("properties", {})
    if set(props) == {"skills"}:  # what a job asks for
        said = messages[-1]["content"]
        if "[noskills]" in said:
            raise ValueError("no skills")
        names = MANY if "[many]" in said else ("Python", "React", "PostgreSQL", "Docker")
        return {"skills": [{"label": s, "key": s.lower(), "kind": "tool", "en": s, "pt": s} for s in names]}
    if set(props) == {"opened", "title", "text"}:
        url = messages[-1]["content"]
        time.sleep(1.5 if "slow" in url else 0.2)
        if "gone" in url:
            return {"opened": False, "title": "", "text": ""}
        return {"opened": True, "title": "Ana Souza, developer", "text": "I built a queue app for the university cafeteria, used by 600 students."}
    if set(props) == {"results"}:
        time.sleep(1)
        return {"results": [] if "empty" in messages[-1]["content"] else [{"url": u, "says": says} for u, _, says in FOUND]}
    said = messages[-1]["content"]
    pictures = not isinstance(said, str)
    said = said[0]["text"] if pictures else said
    if "search" in props and not pictures and "nubank" in said.lower():
        done = said.count("&quot;kind&quot;: &quot;search&quot;")
        if done < (2 if "salary" in said else 1):
            return {"posting": False, "language": "English", "reply": "Let me look.", "search": "empty" if "empty" in said else ["Nubank junior engineer hiring steps", "Nubank junior engineer salary"][done]}
    if "draft" in props and "nubank" in said.lower() and "<attached>" in said:
        time.sleep(0.5)
        return {"posting": False, "language": "English", "reply": "I found nothing about it. From memory, it starts with an exercise." if "could_not_open" in said else
                "Nubank's own blog says there are three steps: a take-home exercise, pair programming and a talk about culture. Entrevia says the exercise takes about ten days. "
                "Which of your projects could you explain line by line?", "title": "Interview at Nubank"}
    if "draft" in props and (pictures or "<attached>" in said):
        time.sleep(0.8)
        ours = "queue app" in said
        return {"posting": False, "language": "English", "reply": "On https://ana.dev your queue app stands out: 600 students used it. Which part did you write yourself?" if ours else "I read it. What did you do there?",
                "job": None, "step": None, "title": "What Ana sent", "draft": None, "seen": "A certificate: Docker course, 40 hours" if pictures else None}
    if "draft" in props and "interview" in said:  # a step for the first saved job, in the context
        job = json.loads(html.unescape(messages[1]["content"].split("<saved_jobs>")[1].split("</saved_jobs>")[0]))[0]["id"]
        return {"posting": False, "language": "English", "reply": "Confirm it below.", "draft": None, "job": None, "title": "Interview",
                "step": {"job_id": job, "do": "interviewing", "day": "2099-01-05", "time": "14:30"}}
    if "draft" in props:  # the home page's chat: otherwise always the same line, with no number the user didn't say
        return {"posting": False, "language": "English", "reply": "How many people used it?", "job": None, "step": None, "title": "Dashboard in React", "draft": {
            "experience_id": None, "type": "professional", "bullet": "Built a dashboard in React", "skills": ["React"]}}
    if "worth" in props:  # GitHub: the web app is worth showing, the notes aren't
        return {"same": False, "worth": "cafeteria-queue" in said, "facts": [], "title": "Cafeteria queue", "hard_skills": ["React", "FastAPI"],
                "bullets": ["Built a web app that shows the cafeteria queue, used by 600 students"]}
    # tailoring to a job: what it needs, each entry's rewrites, and the checker's yes (backend/src/backend/rewrite.py)
    if set(props) == {"questions", "gaps", "ask"}:  # the interview sheet
        return {"questions": [{"question": "What did you build with React?", "from": [0], "tip": "Start with who used it."},
                              {"question": "Why this company?", "from": [], "tip": ""}],
                "gaps": [{"i": 0, "near": 0}], "ask": ["Who reviews the code?"]}
    if set(props) == {"needs"}:
        return {"needs": ["React", "TypeScript"]}
    if set(props) == {"bullets"}:
        return {"bullets": [{"from": [0], "text": "Shipped a React dashboard used by 40 people", "need": 0}]}
    if set(props) == {"verdicts"}:
        return {"verdicts": [{"i": 0, "why": "", "honest": True, "better": True}]}
    item = props.get("entries", {}).get("items", {}).get("properties", {})
    if "experience_id" in item:
        ids = item["experience_id"]["enum"]
        # for a job, the plan picks bullets by number; otherwise the call writes them
        planning = item["bullets"]["items"]["type"] == "integer"
        out = {"summary": "Developer who ships tested web apps.", "language": "en",
               "entries": [{"experience_id": i, "bullets": [0] if planning else ["Shipped a React dashboard used by 40 people"]} for i in ids]}
        # a change answers with something changed (a shorter summary): one that changes nothing saves no version
        return out | ({"reply": "Done.", "summary": "Ships tested web apps."} if "reply" in props else {})
    if "type" in item and "[student]" in json.dumps(messages):
        time.sleep(4)
        return {"profile": {"profession": "Estudante de Ciência da Computação", "language": "pt-BR"}, "entries": STUDENT}
    if "type" in item and nothing:
        return {"profile": {}, "entries": []}
    if "type" in item:
        return {"profile": {"profession": "Software engineer", "summary": "Student who builds web apps.", "summary_source": "Student who builds web apps."},
                "entries": [ENTRY | {"type": item["type"]["enum"][0], "source": "Software engineering intern, Acme"}
                            # a CV holding "[gaps]": no dates and no bullets, for onboarding's questions to ask about
                            | ({"start": None, "end": None, "bullets": []} if gaps else {})]}
    if "bullets" in props and "title" in props:
        for name, bullets in DONE.items():
            if name in messages[-1]["content"]:
                e = next(e for e in STUDENT if name in (e["organization"], e["title"]))
                return {k: v for k, v in e.items() if k not in ("type", "source")} | {"bullets": bullets}
        return ENTRY
    raise ValueError(f"no canned answer for schema with {sorted(props)}")


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith("/pay?"):  # Stripe's page: paying or leaving, back to where the API said
            links = "".join(f'<a href="{html.escape(q[1])}">{q[0]}</a> ' for q in parse_qsl(urlsplit(self.path).query))
            return self.send(200, f"<title>Fake Stripe</title>{links}".encode(), "text/html")
        parts = self.path.split("?")[0].split("/")
        if parts[1] == "users":
            if parts[2] == "nobody":
                return self.send(404, b"{}", "application/json")
            repos = [{"name": n, "html_url": f"https://github.com/{parts[2]}/{n}", "description": d, "fork": False, "private": False, "size": 9, "topics": [],
                      "created_at": "2024-03-02T10:00:00Z", "pushed_at": "2024-11-20T10:00:00Z", "stargazers_count": 0} for n, (d, _) in REPOS.items()]
            return self.send(200, json.dumps(repos).encode(), "application/json")
        if parts[1] == "search":
            return self.send(200, b'{"items": []}', "application/json")
        if parts[1] == "repos":
            if parts[4] in ("commits", "contributors"):
                return self.send(200, b"[]", "application/json")
            if parts[4] == "languages":
                return self.send(200, b'{"TypeScript": 9}', "application/json")
            if parts[4] == "git":
                return self.send(200, b'{"tree": []}', "application/json")
            return self.send(200, REPOS[parts[3]][1].encode(), "text/plain")
        self.send(200, b'{"ok": true}', "application/json")

    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("Content-Length", 0)))
        if self.path == "/v1/checkout/sessions":
            sent = dict(parse_qsl(raw.decode()))
            page = f"http://{self.headers['Host']}/pay?" + urlencode({"Pay": sent["success_url"], "Leave": sent["cancel_url"]})
            return self.send(200, json.dumps({"id": "cs_test_e2e", "url": page}).encode(), "application/json")
        body = json.loads(raw or b"{}")
        if self.path == "/compile":
            return self.send(200, PDF, "application/pdf")
        if self.path == "/decisions":
            # the job fit (backend/src/backend/job_fit.py QUESTIONS): a "Good fit", so 75/100
            # and a yes to every other skill (k0, k2, ...)
            met = {k: {"noul": 0.9 if int(k[1:]) % 2 == 0 else 0.1} for k in body["questions"] if k[1:].isdigit()}
            low, mid = "[low]" in body["state"], "[mid]" in body["state"]
            out = {"answers": met or {"score": {"type": "score", "score": 0.48 if low else 2.0 if mid else 3.0},
                               "stack": {"noul": 0.1 if low else 0.9}, "level": {"noul": 0.1 if low or mid else 0.8},
                               "education": {"noul": 0.7}, "seniority": {"choice": "intern"}}, "usage": {"total_tokens": 42}}
            return self.send(200, json.dumps(out).encode(), "application/json")
        if self.path == "/chat/completions":
            if "[slow]" in json.dumps(body.get("messages")):
                time.sleep(3)
            schema = body.get("response_format", {}).get("json_schema", {}).get("schema", {})
            try:
                said = json.dumps(body.get("messages"))
                translating = set(schema.get("properties", {})) == {"items"}
                text = json.dumps(translate(body["messages"][-1]["content"]) if translating else answer(schema, "[gaps]" in said, "[nothing]" in said, body["messages"]))
            except ValueError as e:
                # 400, not 5xx: the API retries a 5xx, and a missing canned answer should fail at once
                return self.send(400, json.dumps({"error": {"code": 400, "message": str(e)}}).encode(), "application/json")
            cited = [{"type": "url_citation", "url_citation": {"url": u, "title": t}} for u, t, _ in FOUND] if "results" in schema.get("properties", {}) else []
            out = {"choices": [{"message": {"role": "assistant", "content": text, "annotations": cited}, "finish_reason": "stop"}],
                   "usage": {"total_tokens": 42, "server_tool_use_details": {"tool_calls_executed": len(body.get("tools", []))}}}
            return self.send(200, json.dumps(out).encode(), "application/json")
        self.send(404, b"{}", "application/json")

    def send(self, status: int, data: bytes, kind: str):
        self.send_response(status)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8200
    print(f"fake upstream on 127.0.0.1:{port}", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
