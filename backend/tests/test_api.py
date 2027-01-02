import json
import sys
from pathlib import Path
import httpx
from fastapi.testclient import TestClient

try:
    from backend.gemini_client import GeminiClient
    from backend.main import create_app
    from backend.ollama_client import OllamaClient, normalize_text
except ImportError:
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from gemini_client import GeminiClient
    from main import create_app
    from ollama_client import OllamaClient, normalize_text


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
    assert data["provider"] == "ollama"


def test_normalize_text_preserves_tamil_marks():
    assert normalize_text("  Chithirai!  ") == "chithirai"
    assert normalize_text("சித்திரை!") == "சித்திரை"
    assert normalize_text("Chinna Mama (சின்ன மாமா) / Thai Mama") == "chinna mama சின்ன மாமா / thai mama"


def test_gemini_validate_success():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("x-goog-api-key") == "test-key-123"
        assert "key=" not in str(request.url)
        assert request.url.path.endswith("/models/gemini-2.5-flash:generateContent")
        return httpx.Response(
            200,
            json={
                "candidates": [{"content": {"parts": [{"text": "OK"}]}}],
            },
        )

    g_client = GeminiClient(
        default_model="gemini-2.5-flash",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(gemini_client=g_client)
    with TestClient(app) as tc:
        resp = tc.post("/gemini/validate", headers={"X-Gemini-Api-Key": "test-key-123"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is True
    assert data["status"] == "connected"
    assert data["message"] == "Connected successfully"
    assert data["model"] == "gemini-2.5-flash"


def test_gemini_validate_invalid_key_redacts_secret():
    secret = "AIzaSECRET-SHOULD-NOT-LEAK"

    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            400,
            json={
                "error": {
                    "code": 400,
                    "status": "INVALID_ARGUMENT",
                    "message": f"API key not valid: {secret}",
                }
            },
        )

    g_client = GeminiClient(transport=httpx.MockTransport(handler))
    app = create_app(gemini_client=g_client)
    with TestClient(app) as tc:
        resp = tc.post("/gemini/validate", headers={"X-Gemini-Api-Key": secret})
    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is False
    assert data["status"] == "invalid_key"
    assert data["message"] == "Invalid API key"
    assert secret not in json.dumps(data)


def test_gemini_validate_network_error():
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Network down", request=request)

    g_client = GeminiClient(transport=httpx.MockTransport(handler))
    app = create_app(gemini_client=g_client)
    with TestClient(app) as tc:
        resp = tc.post("/gemini/validate", headers={"X-Gemini-Api-Key": "some-key"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["valid"] is False
    assert data["status"] == "connection_failed"
    assert data["message"] == "Connection failed"


def test_gemini_infer_success_and_skips_thought_parts():
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.headers.get("x-goog-api-key") == "valid-key"
        body = json.loads(request.content.decode("utf-8"))
        assert body["contents"][0]["parts"][0]["text"] == "First Tamil month?"
        assert body["systemInstruction"]["parts"][0]["text"] == "Be concise."
        return httpx.Response(
            200,
            json={
                "candidates": [
                    {
                        "content": {
                            "parts": [
                                {"text": "internal thinking", "thought": True},
                                {"text": "  சித்திரை (Chithirai)!  "},
                            ]
                        }
                    }
                ],
                "usageMetadata": {
                    "promptTokenCount": 9,
                    "candidatesTokenCount": 5,
                },
            },
        )

    g_client = GeminiClient(
        default_model="gemini-2.5-flash",
        transport=httpx.MockTransport(handler),
    )
    app = create_app(gemini_client=g_client)
    with TestClient(app) as tc:
        resp = tc.post(
            "/infer",
            headers={"X-Gemini-Api-Key": "valid-key"},
            json={
                "provider": "gemini",
                "model": "gemini-2.5-flash",
                "prompt": "First Tamil month?",
                "system_prompt": "Be concise.",
            },
        )
    assert resp.status_code == 200
    data = resp.json()
    assert data["provider"] == "gemini"
    assert data["model"] == "gemini-2.5-flash"
    assert data["response"] == "சித்திரை (Chithirai)!"
    assert data["normalized_response"] == "சித்திரை chithirai"
    assert data["prompt_eval_count"] == 9
    assert data["eval_count"] == 5


def test_gemini_infer_requires_header_key():
    app = create_app()
    with TestClient(app) as tc:
        resp = tc.post(
            "/infer",
            json={"provider": "gemini", "model": "gemini-2.5-flash", "prompt": "Hi"},
        )
    assert resp.status_code == 400


def test_gemini_infer_quota_error_returns_429():
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            429,
            json={"error": {"status": "RESOURCE_EXHAUSTED", "message": "Quota exceeded"}},
        )

    g_client = GeminiClient(transport=httpx.MockTransport(handler))
    app = create_app(gemini_client=g_client)
    with TestClient(app) as tc:
        resp = tc.post(
            "/infer",
            headers={"X-Gemini-Api-Key": "valid-key"},
            json={"provider": "gemini", "model": "gemini-2.5-flash", "prompt": "Hi"},
        )
    assert resp.status_code == 429
    assert "quota" in resp.json()["detail"].lower()
