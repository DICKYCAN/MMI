from pathlib import Path

from django.conf import settings
from django.core.files import File
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Uploads local media files to the active default storage and optionally deletes the local copies."

    def add_arguments(self, parser):
        parser.add_argument(
            "--delete-local",
            action="store_true",
            help="Delete local files after they are uploaded successfully.",
        )
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Show which files would be migrated without uploading them.",
        )

    def handle(self, *args, **options):
        media_root = Path(settings.MEDIA_ROOT)
        if not media_root.exists():
            self.stdout.write(self.style.WARNING(f"Media folder tidak ditemukan: {media_root}"))
            return

        storage_backend = default_storage.__class__.__module__ + "." + default_storage.__class__.__name__
        if storage_backend == "django.core.files.storage.filesystem.FileSystemStorage":
            raise CommandError("Default storage masih FileSystemStorage. Aktifkan Supabase storage terlebih dahulu.")

        files = [path for path in media_root.rglob("*") if path.is_file()]
        if not files:
            self.stdout.write(self.style.SUCCESS("Tidak ada file lokal di folder media yang perlu dipindahkan."))
            return

        uploaded = 0
        deleted = 0
        failed = []

        for file_path in files:
            relative_path = file_path.relative_to(media_root).as_posix()

            if options["dry_run"]:
                self.stdout.write(f"DRY RUN: {relative_path}")
                continue

            try:
                with file_path.open("rb") as handle:
                    saved_name = default_storage.save(relative_path, File(handle, name=file_path.name))

                uploaded += 1
                self.stdout.write(self.style.SUCCESS(f"Uploaded: {saved_name}"))

                if options["delete_local"]:
                    file_path.unlink(missing_ok=True)
                    deleted += 1
            except Exception as exc:
                failed.append((relative_path, str(exc)))
                self.stderr.write(self.style.ERROR(f"Failed: {relative_path} :: {exc}"))

        if options["delete_local"]:
            for directory in sorted((path for path in media_root.rglob("*") if path.is_dir()), reverse=True):
                try:
                    directory.rmdir()
                except OSError:
                    continue

        summary = f"Upload selesai. uploaded={uploaded}, deleted_local={deleted}, failed={len(failed)}"
        if failed:
            raise CommandError(summary)

        self.stdout.write(self.style.SUCCESS(summary))
