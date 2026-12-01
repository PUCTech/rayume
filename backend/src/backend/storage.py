"""Where compiled PDFs live. One small interface; only the local-disk backend is built.

The production provider is open (docs/backend/architecture/render-worker.md). Keys are made by the
dispatcher as `renders/<uuid>.pdf`; anything else is refused, so a key can't climb out of the root.
"""

import os
import re
import uuid
from pathlib import Path
from typing import Protocol

from .config import settings

KEY = re.compile(r"^renders/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$")


class RenderStorage(Protocol):
    def put(self, key: str, data: bytes) -> None: ...

    def path_for(self, key: str) -> Path: ...


class LocalStorage:
    def __init__(self, root: Path):
        self.root = root.resolve()

    def path_for(self, key: str) -> Path:
        if not KEY.fullmatch(key):
            raise ValueError("invalid storage key")
        path = (self.root / key).resolve()
        if self.root not in path.parents:
            raise ValueError("invalid storage key")
        return path

    def put(self, key: str, data: bytes) -> None:
        path = self.path_for(key)
        path.parent.mkdir(parents=True, exist_ok=True)
        # write beside the target and rename, so a reader never sees half a file
        tmp = path.with_name(f".{path.name}.{uuid.uuid4().hex}.tmp")
        tmp.write_bytes(data)
        os.replace(tmp, path)


def render_key(render_id: uuid.UUID) -> str:
    # one key per render row: a failed row that is queued again overwrites the same file
    return f"renders/{render_id}.pdf"


def get_storage() -> RenderStorage:
    return LocalStorage(settings.render_storage_dir)
