from django.urls import path

from . import views

urlpatterns = [
    path("", views.student_view, name="student"),
    path("dashboard/", views.student_view, name="student-dashboard"),
    path("api/topics", views.topics_api, name="api-topics"),
    path("api/student/register", views.student_register_api, name="api-student-register"),
    path("api/student/login", views.student_login_api, name="api-student-login"),
    path("api/student/me", views.student_me_api, name="api-student-me"),
    path("api/preview/lead", views.preview_lead_api, name="api-preview-lead"),
]
