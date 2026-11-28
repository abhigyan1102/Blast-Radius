FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 BLASTRADIUS_CLOUD=1
WORKDIR /app

COPY backend/runtime-requirements.txt ./requirements.txt
RUN python -m pip install --no-cache-dir "pip>=26.2" \
    && python -m pip install --no-cache-dir -r requirements.txt

COPY backend/app ./backend/app
COPY data/PS04_Before_It_Breaks.xlsx ./data/PS04_Before_It_Breaks.xlsx
COPY frontend/dist ./frontend/dist

USER 10001:10001
EXPOSE 8080
CMD ["python", "-m", "uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8080", "--no-access-log", "--limit-concurrency", "32"]
