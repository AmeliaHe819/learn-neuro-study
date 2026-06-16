#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

python3 -m pip install -r requirements.txt
python3 manage.py migrate
python3 manage.py seed_topics
python3 manage.py runserver 5173
