from django.contrib import admin

from .models import LeadCapture, Student, StudentSessionToken, Topic


@admin.register(Topic)
class TopicAdmin(admin.ModelAdmin):
    list_display = ["code", "title", "level", "access", "audiences_preview"]
    search_fields = ["code", "title"]
    list_filter = ["access", "level"]
    ordering = ["title"]
    prepopulated_fields = {"code": ("title",)}

    def audiences_preview(self, obj: Topic) -> str:
        return ", ".join(obj.audiences) if isinstance(obj.audiences, list) else ""


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ["email", "name", "region", "school", "last_login_at"]
    search_fields = ["email", "name"]
    list_filter = ["region"]
    readonly_fields = ["created_at", "last_login_at", "password_hash"]


@admin.register(StudentSessionToken)
class StudentSessionTokenAdmin(admin.ModelAdmin):
    list_display = ["student", "token", "issued_at", "expires_at"]
    list_filter = ["expires_at"]


@admin.register(LeadCapture)
class LeadCaptureAdmin(admin.ModelAdmin):
    list_display = ["email", "name", "region", "event", "created_at", "consent_marketing"]
    search_fields = ["email", "name", "school"]
    list_filter = ["event", "region", "consent_marketing"]
    ordering = ["-created_at"]
