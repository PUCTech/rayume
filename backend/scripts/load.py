"""How many people the API holds. Never against production: it makes accounts and saves things.

    uv run python scripts/load.py delay --port 5999      a door to the local Postgres, 1 ms away like production's
    uv run python scripts/load.py run http://localhost:8100 --people 25,100 --pid <the API's>

Start the API against that door, with the fake AI and LaTeX worker (frontend/e2e/fake-upstream.py) and
RATE_LIMITS_ENABLED=false. Each person opens a page (the calls a page makes, together), reads it for about 4 seconds, and
now and then saves a resume or types in the editor. It prints how long each call took, which failed and, with --pid, how
much processor the API used, which is what a hosting plan sells.
"""

import argparse
import asyncio
import os
import random
import secrets
import time
from collections import Counter, defaultdict
from pathlib import Path

import httpx

PAGES = {
    "home": ["/me", "/job-postings", "/calendar", "/resumes"],
    "jobs": ["/me", "/job-postings", "/resumes", "/skills"],
    "resumes": ["/me", "/resumes", "/me/plan"],
    "calendar": ["/me", "/calendar", "/job-postings"],
}
TEX = "\\documentclass{article}\\begin{document}Hi\\end{document}"
ENTRY = {"title": "Intern", "organization": "Acme", "start": "2024-01", "end": None, "location": None,
         "bullets": ["Built a dashboard in React used by 40 people"], "hard_skills": ["React"], "soft_skills": []}


class Person:
    def __init__(self, api: str, times: dict, failures: Counter):
        self.http = httpx.AsyncClient(base_url=api, timeout=60)
        self.times, self.failures = times, failures

    async def call(self, method: str, path: str, name: str | None = None, **kw):
        name, start = name or f"{method} {path}", time.perf_counter()
        try:
            res = await self.http.request(method, path, **kw)
        except httpx.HTTPError as e:
            self.failures[f"{name}: {type(e).__name__}"] += 1
            return None
        self.times[name].append(time.perf_counter() - start)
        if res.status_code >= 400:
            self.failures[f"{name}: {res.status_code}"] += 1
            return None
        return res

    async def arrive(self) -> None:
        tag = secrets.token_hex(6)
        res = await self.call("POST", "/auth/register", "set up", json={
            "email": f"load-{tag}@example.com", "username": f"load{tag}", "password": "correct-horse-battery", "name": "Load"})
        self.http.headers["Authorization"] = f"Bearer {res.json()['access_token']}"
        await self.call("POST", "/experiences", "set up", json={"type": "professional", "data": ENTRY})
        res = await self.call("POST", "/resumes", "set up", json={"title": "Load", "template": "classic"})
        self.resume = res.json()

    async def live(self, until: float) -> None:
        await asyncio.sleep(random.random() * 4)
        while time.perf_counter() < until:
            page = random.choice(list(PAGES))
            start = time.perf_counter()
            await asyncio.gather(*(self.call("GET", p) for p in PAGES[page]))
            self.times["a whole page"].append(time.perf_counter() - start)
            if random.random() < 0.3:
                saved = await self.call("POST", f"/resumes/{self.resume['public_id']}/versions", "save a resume",
                                        json={"content": self.resume["content"], "base_version": self.resume["version"]})
                self.resume = saved.json() if saved else self.resume
            if random.random() < 0.3:
                for _ in range(3):
                    await self.call("POST", "/renders/live", "live preview", json={"template": "classic", "tex": TEX})
            await asyncio.sleep(random.uniform(2, 6))


def at(times: list[float], share: float) -> str:
    return f"{sorted(times)[min(len(times) - 1, int(len(times) * share))] * 1000:7.0f}"


def cpu(pid: int | None) -> float:
    """Seconds of processor the API has used (Linux)."""
    if not pid:
        return 0
    fields = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
    return (int(fields[11]) + int(fields[12])) / os.sysconf("SC_CLK_TCK")


async def run(api: str, crowds: list[int], seconds: int, pid: int | None) -> None:
    for crowd in crowds:
        times, failures = defaultdict(list), Counter()
        people = [Person(api, times, failures) for _ in range(crowd)]
        for i in range(0, crowd, 10):
            await asyncio.gather(*(p.arrive() for p in people[i:i + 10]))
        times.pop("set up")
        until, before = time.perf_counter() + seconds, cpu(pid)
        await asyncio.gather(*(p.live(until) for p in people))
        calls = sum(len(t) for n, t in times.items() if n != "a whole page")
        print(f"\n{crowd} people, {calls / seconds:.0f} calls a second        half under   95% under (ms)")
        for name, took in sorted(times.items(), key=lambda t: -len(t[1])):
            print(f"  {name:44}{at(took, 0.5)}     {at(took, 0.95)}")
        if pid:
            print(f"  processor: {(cpu(pid) - before) / seconds:.2f} of a core")
        print("  failed:", dict(failures) or "none")
        await asyncio.gather(*(p.http.aclose() for p in people))


async def delay(port: int, ms: float, to: int) -> None:
    async def pump(reader, writer):
        """Every piece arrives half a round trip after it was sent, however many are on the way."""
        loop, late = asyncio.get_running_loop(), ms / 2000
        try:
            while data := await reader.read(65536):
                loop.call_later(late, writer.write, data)
        finally:
            loop.call_later(late, writer.close)

    async def door(reader, writer):
        there, back = await asyncio.open_connection("127.0.0.1", to)
        await asyncio.gather(pump(reader, back), pump(there, writer), return_exceptions=True)

    async with await asyncio.start_server(door, "127.0.0.1", port) as server:
        await server.serve_forever()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    do = parser.add_subparsers(dest="do", required=True)
    r = do.add_parser("run")
    r.add_argument("api")
    r.add_argument("--people", default="25,50,100")
    r.add_argument("--seconds", type=int, default=20)
    r.add_argument("--pid", type=int)
    d = do.add_parser("delay")
    d.add_argument("--port", type=int, default=5999)
    d.add_argument("--ms", type=float, default=1)
    d.add_argument("--to", type=int, default=5432)
    a = parser.parse_args()
    if a.do == "run" and not a.api.startswith(("http://localhost", "http://127.0.0.1")):
        parser.error("only a local API: this makes accounts")
    asyncio.run(run(a.api, [int(n) for n in a.people.split(",")], a.seconds, a.pid) if a.do == "run" else delay(a.port, a.ms, a.to))
