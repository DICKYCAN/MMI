import mimetypes
import os
from urllib.error import HTTPError
from urllib.parse import quote
from urllib.request import Request, urlopen

from django.core.files.storage import Storage


class SupabaseStorage(Storage):
    def __init__(self):
        self.project_url = os.environ["SUPABASE_STORAGE_URL"].rstrip("/")
        self.bucket = os.environ.get("SUPABASE_STORAGE_BUCKET", "media")
        self.key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]

    def _object_url(self, name):
        safe_name = quote(name.replace("\\", "/"), safe="/")
        return f"{self.project_url}/storage/v1/object/{self.bucket}/{safe_name}"

    def _headers(self, content_type=None):
        headers = {
            "Authorization": f"Bearer {self.key}",
            "apikey": self.key,
        }
        if content_type:
            headers["Content-Type"] = content_type
        return headers

    def _save(self, name, content):
        clean_name = name.replace("\\", "/")
        content_type = getattr(content, "content_type", None) or mimetypes.guess_type(clean_name)[0] or "application/octet-stream"
        if hasattr(content, "seek"):
            content.seek(0)
        request = Request(
            self._object_url(clean_name),
            data=content.read(),
            headers={**self._headers(content_type), "x-upsert": "true"},
            method="POST",
        )
        try:
            urlopen(request, timeout=30).read()
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"Gagal upload file ke Supabase Storage: {detail}") from exc
        return clean_name

    def delete(self, name):
        if not name:
            return
        request = Request(self._object_url(name), headers=self._headers(), method="DELETE")
        try:
            urlopen(request, timeout=30).read()
        except HTTPError as exc:
            if exc.code != 404:
                raise

    def exists(self, name):
        return False

    def url(self, name):
        safe_name = quote(name.replace("\\", "/"), safe="/")
        return f"{self.project_url}/storage/v1/object/public/{self.bucket}/{safe_name}"