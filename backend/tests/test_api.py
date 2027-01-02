import json
import sys
from pathlib import Path
import httpx
from fastapi.testclient import TestClient

try:
    from backend.main import create_app
    from backend.ollama_client import OllamaClient
except ImportError:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from main import create_app
    from ollama_client import OllamaClient


def test_health_when_ollama_reachable_and_model_present():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/tags"
        return httpx.Response(
            200,
            json={"models": [{"name": "tinyllama:latest"}, {"name": "llama3:8b"}]},
        )

    client = OllamaClient(
        base_url="http://127.0.0.1:11434",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(ollama_client=client)
    with TestClient(app) as tc:
        resp = tc.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["ollama_reachable"] is True
    assert data["model_available"] is True
    assert "tinyllama:latest" in data["available_models"]


def test_health_when_ollama_unreachable():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    client = OllamaClient(
        base_url="http://127.0.0.1:11434",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(ollama_client=client)
    with TestClient(app) as tc:
        resp = tc.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "unavailable"
    assert data["ollama_reachable"] is False
    assert data["model_available"] is False
    assert "Cannot connect to Ollama" in data["error"]


def test_infer_returns_503_when_ollama_unavailable_no_mock_fallback():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    client = OllamaClient(
        base_url="http://127.0.0.1:11434",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(ollama_client=client)
    with TestClient(app) as tc:
        resp = tc.post("/infer", json={"prompt": "What is 2+2?", "model": "tinyllama"})
    assert resp.status_code == 503
    assert "Cannot connect to Ollama" in resp.json()["detail"]


def test_infer_returns_404_when_model_missing():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(404, json={"error": "model 'tinyllama' not found"})

    client = OllamaClient(
        base_url="http://127.0.0.1:11434",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(ollama_client=client)
    with TestClient(app) as tc:
        resp = tc.post("/infer", json={"prompt": "What is 2+2?", "model": "tinyllama"})
    assert resp.status_code == 404
    assert "ollama pull tinyllama" in resp.json()["detail"]


def test_infer_success_and_normalization():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/api/generate"
        body = json.loads(request.content.decode("utf-8"))
        assert body["model"] == "tinyllama"
        assert body["stream"] is False
        return httpx.Response(
            200,
            json={
                "model": "tinyllama",
                "response": "  Chithirai!  ",
                "done": True,
                "prompt_eval_count": 12,
                "eval_count": 4,
            },
        )

    client = OllamaClient(
        base_url="http://127.0.0.1:11434",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(ollama_client=client)
    with TestClient(app) as tc:
        resp = tc.post("/infer", json={"prompt": "First Tamil month?", "model": "tinyllama"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] == "tinyllama"
    assert data["response"] == "Chithirai!"
    assert data["normalized_response"] == "chithirai"
    assert data["latency_ms"] >= 1
    assert data["eval_count"] == 4
