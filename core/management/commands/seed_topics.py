import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from core.models import Topic


class Command(BaseCommand):
    help = "Seed or refresh neurology topics from data/study-material.json"

    def handle(self, *args, **options):
        seed_file = Path(settings.BASE_DIR) / "data" / "study-material.json"
        if not seed_file.exists():
            self.stdout.write(self.style.WARNING("No data/study-material.json file found; nothing to seed."))
            return

        try:
            payload = json.loads(seed_file.read_text(encoding="utf-8"))
        except Exception as exc:  # pragma: no cover - defensive
            self.stderr.write(self.style.ERROR(f"Could not read seed file: {exc}"))
            return

        topics = payload.get("topics", []) if isinstance(payload, dict) else []
        created = 0
        updated = 0

        for item in topics:
            if not isinstance(item, dict):
                continue

            title = str(item.get("title", "")).strip() or "Untitled topic"
            code = slugify((item.get("id") or item.get("code") or title).strip())
            if not code:
                continue

            defaults = {
                "title": title,
                "level": item.get("level", "core"),
                "access": "pro" if str(item.get("access", "free")).lower() == "pro" else "free",
                "audiences": item.get("audiences", ["CA"]),
                "points": item.get("points", []),
                "qna": item.get("qna", []),
            }

            topic, was_created = Topic.objects.update_or_create(code=code, defaults=defaults)
            if was_created:
                created += 1
            else:
                updated += 1

        self.stdout.write(self.style.SUCCESS(f"Seed complete. Created: {created}, Updated: {updated}."))
