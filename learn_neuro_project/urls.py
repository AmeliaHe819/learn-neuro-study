from django.contrib import admin
from django.urls import include, path
from core import views

urlpatterns = [
    path("", views.preview_view, name="preview"),
    path("preview/", views.preview_view, name="preview-trailing"),
    path("student/", include("core.urls")),
    path("api/", include("core.urls")),
    path("admin/", admin.site.urls),
]
