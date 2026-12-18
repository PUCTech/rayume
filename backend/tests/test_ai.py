import threading
import time

from backend import ai


def test_concurrent_first_calls_share_one_client(monkeypatch):
    made = []

    class Slow:
        def __init__(self, **_):
            time.sleep(0.05)  # wide enough for both threads to miss the cache without the lock
            made.append(self)

    monkeypatch.setattr(ai.genai, "Client", Slow)  # conftest empties the cache around each test
    got = []
    threads = [threading.Thread(target=lambda: got.append(ai.gemini(1.5))) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    assert len(made) == 1 and all(c is made[0] for c in got)
