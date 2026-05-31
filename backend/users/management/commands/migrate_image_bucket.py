from django.core.files.storage import storages
from django.core.management.base import BaseCommand

from certification.models import Certification
from event.models import Event


class Command(BaseCommand):
    help = "Copies event and certification images from the document bucket to the public image bucket."

    def add_arguments(self, parser):
        parser.add_argument(
            "--delete-source",
            action="store_true",
            help="Delete the source object from the current storage after the copy succeeds.",
        )

    def handle(self, *args, **options):
        copied = 0
        deleted = 0
        skipped = 0
        failed = []

        field_specs = [
            ("event", Event.objects.exclude(event_img="").exclude(event_img__isnull=True), "event_img"),
            ("certification", Certification.objects.exclude(cover_image="").exclude(cover_image__isnull=True), "cover_image"),
        ]
        source_storage = storages["default"]

        for label, queryset, field_name in field_specs:
            for instance in queryset.iterator():
                field_file = getattr(instance, field_name)
                target_storage = instance._meta.get_field(field_name).storage
                source_name = field_file.name.replace("\\", "/")

                if source_storage.bucket == target_storage.bucket:
                    skipped += 1
                    self.stdout.write(f"Skipped ({label}): {source_name} sudah di bucket {target_storage.bucket}")
                    continue

                try:
                    with source_storage.open(source_name, "rb") as handle:
                        target_storage.save(source_name, handle)
                    copied += 1
                    self.stdout.write(self.style.SUCCESS(f"Copied ({label}): {source_name} -> {target_storage.bucket}"))

                    if options["delete_source"]:
                        source_storage.delete(source_name)
                        deleted += 1
                except Exception as exc:
                    failed.append((label, source_name, str(exc)))
                    self.stderr.write(self.style.ERROR(f"Failed ({label}): {source_name} :: {exc}"))

        summary = f"Image bucket migration selesai. copied={copied}, deleted_source={deleted}, skipped={skipped}, failed={len(failed)}"
        if failed:
            self.stderr.write(self.style.ERROR(summary))
        else:
            self.stdout.write(self.style.SUCCESS(summary))
