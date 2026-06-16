import json
from datetime import timedelta
from pathlib import Path
from typing import Any, Dict

from django.http import JsonResponse, HttpRequest, HttpResponse
from django.shortcuts import render
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt

from .models import LeadCapture, Student, StudentSessionToken, Topic
from django.utils.text import slugify
import secrets


TOKEN_TTL_DAYS = 30


def _json_response(payload: Dict[str, Any], status: int = 200):
    return JsonResponse(payload, status=status)


def _parse_json(request: HttpRequest) -> Dict[str, Any]:
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except Exception:
        return {}


def _serialize_topic(topic: Topic) -> Dict[str, Any]:
    return {
        "id": topic.code,
        "title": topic.title,
        "level": topic.level,
        "access": topic.access,
        "audiences": topic.audiences or [],
        "points": topic.points or [],
        "qna": topic.qna or [],
    }


def _serialize_student(student: Student) -> Dict[str, Any]:
    return {
        "id": student.id,
        "name": student.name,
        "email": student.email,
        "region": student.region,
        "school": student.school,
        "goal": student.goal,
    }


def _find_student_by_token(request: HttpRequest):
    token = request.META.get("HTTP_X_STUDENT_TOKEN", "").strip()
    if not token and request.headers.get("Authorization", "").startswith("Bearer "):
        token = request.headers.get("Authorization", "").split(" ", 1)[1].strip()
    if not token:
        return None

    now = timezone.now()
    try:
        session = StudentSessionToken.objects.select_related("student").get(token=token)
    except StudentSessionToken.DoesNotExist:
        return None

    if not session.is_valid():
        session.delete()
        return None

    session.expires_at = now + timedelta(days=TOKEN_TTL_DAYS)
    session.save(update_fields=["expires_at"])
    return session.student


def _issue_student_token(student: Student) -> str:
    token = secrets.token_urlsafe(32)
    now = timezone.now()
    StudentSessionToken.objects.filter(student=student).delete()
    StudentSessionToken.objects.create(
        student=student,
        token=token,
        expires_at=now + timedelta(days=TOKEN_TTL_DAYS),
    )
    return token


def _ensure_topics_from_seed() -> None:
    if Topic.objects.exists():
        return

    seed_file = Path(__file__).resolve().parents[1] / "data" / "study-material.json"
    if not seed_file.exists():
        return

    try:
        payload = json.loads(seed_file.read_text(encoding="utf-8"))
    except Exception:
        return

    topics = payload.get("topics", []) if isinstance(payload, dict) else []
    for item in topics:
        if not isinstance(item, dict):
            continue
        code = slugify((item.get("id") or item.get("code") or item.get("title") or "topic").strip())
        if not code:
            continue
        Topic.objects.get_or_create(
            code=code,
            defaults={
                "title": item.get("title", "Untitled topic").strip() or "Untitled topic",
                "level": item.get("level", "core"),
                "access": "pro" if str(item.get("access", "free")).lower() == "pro" else "free",
                "audiences": item.get("audiences", ["CA"]),
                "points": item.get("points", []),
                "qna": item.get("qna", []),
            },
        )


def preview_view(request: HttpRequest) -> HttpResponse:
    return render(request, "core/preview.html")


def student_view(request: HttpRequest) -> HttpResponse:
    return render(request, "core/student.html")


@csrf_exempt
def topics_api(request: HttpRequest):
    _ensure_topics_from_seed()
    if request.method != "GET":
        return _json_response({"error": "Method not allowed"}, status=405)

    items = [_serialize_topic(topic) for topic in Topic.objects.all()]
    return _json_response({"topics": items})


@csrf_exempt
def student_register_api(request: HttpRequest):
    _ensure_topics_from_seed()
    if request.method != "POST":
        return _json_response({"error": "Method not allowed"}, status=405)

    payload = _parse_json(request)
    name = (payload.get("name") or "").strip()
    email = (payload.get("email") or "").strip().lower()
    password = (payload.get("password") or "").strip()
    region = (payload.get("region") or "CA").strip().upper()
    school = (payload.get("school") or "").strip()
    goal = (payload.get("goal") or "").strip()
    if not email or not password or len(password) < 6 or not name:
        return _json_response({"error": "Name, email and password (min 6 chars) are required."}, status=400)

    if region not in {"CA", "US"}:
        region = "CA"

    student, created = Student.objects.get_or_create(email=email)
    if not created:
        if not student.check_password(password):
            return _json_response({"error": "Account already exists. Use sign in from the student portal."}, status=409)
    else:
        student.name = name
        student.school = school
        student.region = region
        student.goal = goal
        student.set_password(password)

    student.last_login_at = timezone.now()
    student.save()

    LeadCapture.objects.create(
        email=email,
        name=name,
        region=region,
        school=school,
        goal=goal,
        source=payload.get("source", "preview"),
        event="signup",
        consent_marketing=bool(payload.get("consentMarketing") or False),
    )

    token = _issue_student_token(student)
    return _json_response(
        {
            "token": token,
            "student": _serialize_student(student),
        },
        status=201,
    )


@csrf_exempt
def student_login_api(request: HttpRequest):
    if request.method != "POST":
        return _json_response({"error": "Method not allowed"}, status=405)

    payload = _parse_json(request)
    email = (payload.get("email") or "").strip().lower()
    password = (payload.get("password") or "").strip()

    if not email or not password or len(password) < 6:
        return _json_response({"error": "Invalid email or password."}, status=401)

    try:
        student = Student.objects.get(email=email)
    except Student.DoesNotExist:
        return _json_response({"error": "Invalid email or password."}, status=401)

    if not student.check_password(password):
        return _json_response({"error": "Invalid email or password."}, status=401)

    student.last_login_at = timezone.now()
    student.save(update_fields=["last_login_at"])

    LeadCapture.objects.create(
        email=email,
        name=student.name,
        region=student.region,
        school=student.school,
        goal=student.goal,
        source=payload.get("source", "student"),
        event="login",
        consent_marketing=False,
    )

    token = _issue_student_token(student)
    return _json_response(
        {
            "token": token,
            "student": _serialize_student(student),
        }
    )


@csrf_exempt
def student_me_api(request: HttpRequest):
    if request.method != "GET":
        return _json_response({"error": "Method not allowed"}, status=405)

    student = _find_student_by_token(request)
    if not student:
        return _json_response({"error": "Unauthorized."}, status=401)

    return _json_response(
        {
            "authenticated": True,
            "user": _serialize_student(student),
        }
    )


@csrf_exempt
def preview_lead_api(request: HttpRequest):
    if request.method != "POST":
        return _json_response({"error": "Method not allowed"}, status=405)

    payload = _parse_json(request)
    email = (payload.get("email") or "").strip().lower()
    name = (payload.get("name") or "").strip()
    region = (payload.get("region") or "CA").strip().upper()
    if region not in {"CA", "US"}:
        region = "CA"

    if not email:
        return _json_response({"error": "Email is required."}, status=400)

    if not name:
        return _json_response({"error": "Name is required for lead capture."}, status=400)

    lead = LeadCapture.objects.create(
        email=email,
        name=name,
        region=region,
        school=(payload.get("school") or "").strip(),
        goal=(payload.get("goal") or "").strip(),
        source=payload.get("source", "preview"),
        event="lead",
        consent_marketing=bool(payload.get("consentMarketing") or False),
    )
    return _json_response({"ok": True, "id": lead.id}, status=201)
