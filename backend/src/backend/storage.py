"""Where compiled PDFs live: Cloudflare R2 when R2_BUCKET is set, else the local disk.

Keys are made by the dispatcher as `renders/<uuid>.pdf`; anything else is refused, so a key can't climb out of
the root or reach another object. The bucket is private: files leave it only through GET /files/{token}.
"""

import functools
import os
import re
import uuid
from pathlib import Path
from typing import Protocol

from .config import settings

# a render's PDF, an imported template's sample PDF, a profile picture or a company logo (only renders/ expires)
KEY = re.compile(
    r"^(renders/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf|templates/[a-z0-9-]{1,120}\.pdf|pictures/[A-Za-z0-9_-]{22}\.webp|logos/[A-Za-z0-9_-]{22}\.webp)$"
)
TYPES = {".pdf": "application/pdf", ".webp": "image/webp"}


def check_key(key: str) -> str:
    if not KEY.fullmatch(key):
        raise ValueError("invalid storage key")
    return key


class RenderStorage(Protocol):
    def put(self, key: str, data: bytes) -> None: ...

    def get(self, key: str) -> bytes | None:
        """The file's bytes, or None when it doesn't exist (never written, or expired)."""
        ...

    def delete(self, key: str) -> None:
        """Gone; already gone is fine."""
        ...


class LocalStorage:
    def __init__(self, root: Path):
        self.root = root.resolve()

    def path_for(self, key: str) -> Path:
        path = (self.root / check_key(key)).resolve()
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

    def get(self, key: str) -> bytes | None:
        path = self.path_for(key)
        return path.read_bytes() if path.is_file() else None

    def delete(self, key: str) -> None:
        self.path_for(key).unlink(missing_ok=True)


class R2Storage:
    """A private R2 bucket over its S3 API. The bucket's lifecycle rule deletes renders/ after RENDER_RETENTION_DAYS."""

    def __init__(self, client, bucket: str):
        self.client = client
        self.bucket = bucket

    def put(self, key: str, data: bytes) -> None:
        self.client.put_object(Bucket=self.bucket, Key=check_key(key), Body=data, ContentType=TYPES[Path(key).suffix])

    def get(self, key: str) -> bytes | None:
        try:
            return self.client.get_object(Bucket=self.bucket, Key=check_key(key))["Body"].read()
        except self.client.exceptions.NoSuchKey:
            return None

    def delete(self, key: str) -> None:
        self.client.delete_object(Bucket=self.bucket, Key=check_key(key))


@functools.cache
def r2_client():
    import boto3  # only the R2 path needs it

    return boto3.client(
        "s3",
        endpoint_url=f"https://{settings.r2_account_id}.r2.cloudflarestorage.com",
        aws_access_key_id=settings.r2_access_key_id,
        aws_secret_access_key=settings.r2_secret_access_key,
        region_name="auto",  # required by boto3, ignored by R2
    )


def render_key(render_id: uuid.UUID) -> str:
    # one key per render row: a failed or expired row that is queued again overwrites the same file
    return f"renders/{render_id}.pdf"


def template_pdf_key(slug: str) -> str:
    return f"templates/{slug}.pdf"


def get_storage() -> RenderStorage:
    if settings.r2_bucket:
        return R2Storage(r2_client(), settings.r2_bucket)
    return LocalStorage(settings.render_storage_dir)
