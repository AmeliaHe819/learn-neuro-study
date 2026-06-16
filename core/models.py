from __future__ import annotations

from django.contrib.auth.hashers import check_password, make_password
from django.db import models
from django.utils import timezone


class Topic(models.Model):
    ACCESS_CHOICES = (
        ("free", "Free"),
        ("pro", "Pro"),
    )

    LEVEL_CHOICES = (
        ("core", "Core"),
        ("advanced", "Advanced"),
    )

    code = models.SlugField(unique=True)
    title = models.CharField(max_length=220)
    level = models.CharField(max_length=16, choices=LEVEL_CHOICES, default="core")
    access = models.CharField(max_length=10, choices=ACCESS_CHOICES, default="free")
    audiences = models.JSONField(default=list)
    points = models.JSONField(default=list)
    qna = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]

    def __str__(self) -> str:
        return f"{self.code}: {self.title}"


class Student(models.Model):
    REGION_CHOICES = (
        ("CA", "Canada"),
        ("US", "United States"),
    )

    email = models.EmailField(unique=True)
    name = models.CharField(max_length=160)
    school = models.CharField(max_length=220, blank=True)
    region = models.CharField(max_length=2, choices=REGION_CHOICES, default="CA")
    goal = models.TextField(blank=True)
    password_hash = models.CharField(max_length=128)
    created_at = models.DateTimeField(auto_now_add=True)
    last_login_at = models.DateTimeField(blank=True, null=True)

    def set_password(self, raw_password: str) -> None:
        self.password_hash = make_password(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password(raw_password, self.password_hash)

    def __str__(self) -> str:
        return self.email


class StudentSessionToken(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="session_tokens")
    token = models.CharField(max_length=128, unique=True)
    issued_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    def is_valid(self) -> bool:
        return self.expires_at > timezone.now()

    def __str__(self) -> str:
        return f"{self.student.email} token"


class LeadCapture(models.Model):
    EVENT_CHOICES = (
        ("lead", "Lead"),
        ("signup", "Signup"),
        ("login", "Login"),
    )

    email = models.EmailField()
    name = models.CharField(max_length=180)
    region = models.CharField(max_length=2, choices=Student.REGION_CHOICES, default="CA")
    school = models.CharField(max_length=220, blank=True)
    goal = models.TextField(blank=True)
    source = models.CharField(max_length=120, default="preview")
    event = models.CharField(max_length=16, choices=EVENT_CHOICES)
    consent_marketing = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"{self.email} ({self.event})"
