from unittest.mock import AsyncMock, patch

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from backend.app.guide import router

app = FastAPI()
app.include_router(router)
client = TestClient(app)
question = {"message": "Where do I find the graph?", "page": "home"}


def test_missing_secret(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    assert client.post("/api/guide/chat", json=question).status_code == 503


def test_gemini_response(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "test-only")
    result = httpx.Response(200, request=httpx.Request("POST", "https://example.test"),
                            json={"candidates": [{"content": {"parts": [{"text": "Open Infrastructure."}]}}]})
    with patch("backend.app.guide.httpx.AsyncClient.post", new_callable=AsyncMock, return_value=result) as send:
        response = client.post("/api/guide/chat", json=question)
    assert response.json() == {"answer": "Open Infrastructure."}
    assert send.await_args.kwargs["headers"]["x-goog-api-key"] == "test-only"


def test_invalid_context():
    assert client.post("/api/guide/chat", json={**question, "page": "unknown"}).status_code == 422
