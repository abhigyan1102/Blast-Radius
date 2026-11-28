PYTHON ?= python3.12
VENV := .venv
PY := $(VENV)/bin/python

.PHONY: setup dev dev-insforge api test build evaluate smoke
setup:
	$(PYTHON) -m venv $(VENV)
	$(PY) -m pip install --upgrade "pip>=26.2"
	$(PY) -m pip install -r backend/requirements.txt
	cd frontend && npm ci

dev:
	bash scripts/dev.sh

dev-insforge:
	cd frontend && npm run dev -- --mode insforge

api:
	$(PY) -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --no-access-log

test:
	$(PY) -m pytest -q
	cd frontend && npm run lint && npm run typecheck

build:
	cd frontend && npm run build

evaluate:
	$(PY) -m scripts.evaluate

smoke:
	cd frontend && npm run smoke
