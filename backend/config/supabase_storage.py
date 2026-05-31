import mimetypes
import os
import json
import logging
from io import BytesIO
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from django.core.files.base import File
from django.core.files.storage import Storage, storages


logger = logging.getLogger(__name__)


class SupabaseStorage(Storage):
    def __init__(
        self,
        bucket=None,
        use_signed_urls=None,
        signed_url_expires_in=None,
        fallback_to_public_urls=None,
        project_url=None,
        key=None,
    ):
        self.project_url = (project_url or os.environ["SUPABASE_STORAGE_URL"]).rstrip("/")
        self.bucket = bucket or os.environ.get("SUPABASE_STORAGE_BUCKET", "media")
        self.key = key or os.environ["SUPABASE_SERVICE_ROLE_KEY"]
        if use_signed_urls is None:
            use_signed_urls = os.environ.get("SUPABASE_STORAGE_USE_SIGNED_URLS", "true").lower() not in {"false", "0", "no"}
        if signed_url_expires_in is None:
            signed_url_expires_in = int(os.environ.get("SUPABASE_STORAGE_SIGNED_URL_EXPIRES_IN", 86400))
        if fallback_to_public_urls is None:
            fallback_to_public_urls = os.environ.get("SUPABASE_STORAGE_FALLBACK_TO_PUBLIC_URLS", "true").lower() not in {"false", "0", "no"}
        self.use_signed_urls = use_signed_urls
        self.signed_url_expires_in = int(signed_url_expires_in)
        self.fallback_to_public_urls = fallback_to_public_urls

    def _object_url(self, name):
        safe_name = quote(name.replace("\\", "/"), safe="/")
        return f"{self.project_url}/storage/v1/object/{self.bucket}/{safe_name}"

    def _signed_object_url(self, name):
        safe_name = quote(name.replace("\\", "/"), safe="/")
        return f"{self.project_url}/storage/v1/object/sign/{self.bucket}/{safe_name}"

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

    def open(self, name, mode="rb"):
        if "r" not in mode:
            raise NotImplementedError("SupabaseStorage hanya mendukung read mode untuk open().")

        request = Request(self._object_url(name), headers=self._headers(), method="GET")
        try:
            content = urlopen(request, timeout=30).read()
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            raise RuntimeError(f"Gagal membaca file dari Supabase Storage: {detail}") from exc

        return File(BytesIO(content), name=name)

    def delete(self, name):
        if not name:
            return
        clean_name = name.replace("\\", "/")
        url = f"{self.project_url}/storage/v1/object/{self.bucket}"
        data = json.dumps({"prefixes": [clean_name]}).encode("utf-8")
        headers = self._headers(content_type="application/json")
        request = Request(url, data=data, headers=headers, method="DELETE")
        try:
            urlopen(request, timeout=30).read()
        except HTTPError as exc:
            if exc.code != 404:
                raise

    def exists(self, name):
        return False

    def url(self, name):
        safe_name = quote(name.replace("\\", "/"), safe="/")
        public_url = f"{self.project_url}/storage/v1/object/public/{self.bucket}/{safe_name}"
        if not self.use_signed_urls:
            return public_url

        payload = json.dumps({"expiresIn": self.signed_url_expires_in}).encode("utf-8")
        request = Request(
            self._signed_object_url(name),
            data=payload,
            headers=self._headers(content_type="application/json"),
            method="POST",
        )

        try:
            response = urlopen(request, timeout=30).read().decode("utf-8")
            body = json.loads(response or "{}")
            signed_path = body.get("signedURL") or body.get("signedUrl")
            if not signed_path:
                raise RuntimeError("Supabase tidak mengembalikan signed URL.")
            if signed_path.startswith("http://") or signed_path.startswith("https://"):
                return signed_path
            if signed_path.startswith("/storage/v1/"):
                return f"{self.project_url}{signed_path}"
            return f"{self.project_url}/storage/v1{signed_path}"
        except HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="ignore")
            if self.fallback_to_public_urls:
                logger.warning("Falling back to Supabase public URL after signed URL HTTP error: %s", detail)
                return public_url
            raise RuntimeError(f"Gagal membuat signed URL Supabase Storage: {detail}") from exc
        except URLError as exc:
            if self.fallback_to_public_urls:
                logger.warning("Falling back to Supabase public URL after signed URL network error", exc_info=True)
                return public_url
            raise RuntimeError("Gagal menghubungi Supabase saat membuat signed URL.") from exc


def get_public_media_storage():
    return storages["public_media"]
