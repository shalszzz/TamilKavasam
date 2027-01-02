import re
import time
import unicodedata
from typing import Any, Optional

import httpx

try:
    from .config import settings
except ImportError:
    from config import settings


class OllamaError(Exception):
    """Base exception for Ollama communication failures."""


class OllamaUnavailableError(OllamaError):
    """Raised when the local Ollama daemon cannot be reached or times out."""


class OllamaModelNotFoundError(OllamaError):
    """Raised when the requested model is not installed in local Ollama."""


class OllamaUpstreamError(OllamaError):
    """Raised when Ollama returns an unexpected error response."""


def normalize_text(text: str) -> str:
    """Normalize English, Tanglish, and Tamil text without stripping combining marks."""
    normalized = unicodedata.normalize("NFC", text).lower()
    cleaned_chars = [
        ch
        for ch in normalized
        if ch.isspace()
        or ch in "/%-"
        or unicodedata.category(ch)[0] in ("L", "M", "N")
    ]
    return re.sub(r"\s+", " ", "".join(cleaned_chars)).strip()


class OllamaClient:
    """Async HTTP client for local Ollama REST API."""

    def __init__(
        self,
        base_url: str = settings.ollama_base_url,
        timeout_seconds: float = settings.request_timeout_seconds,
        transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.timeout_seconds = timeout_seconds
        self._transport = transport

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=httpx.Timeout(self.timeout_seconds),
            transport=self._transport,
        )

    async def list_models(self) -> list[str]:
        try:
            async with self._client() as client:
                resp = await client.get("/api/tags")
        except (httpx.ConnectError, httpx.TimeoutException, httpx.NetworkError) as exc:
            raise OllamaUnavailableError(
                f"Cannot connect to Ollama at {self.base_url}. Ensure Ollama is running locally."
            ) from exc
        except httpx.HTTPError as exc:
            raise OllamaUpstreamError(f"HTTP error querying Ollama tags: {exc}") from exc

        if resp.status_code >= 400:
            raise OllamaUpstreamError(
                f"Ollama /api/tags returned HTTP {resp.status_code}: {resp.text}"
            )

        payload: dict[str, Any] = resp.json()
        models = payload.get("models") or []
        return [str(m.get("name", "")) for m in models if m.get("name")]

    async def generate(
        self,
        prompt: str,
        model: str = settings.default_model,
        system_prompt: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: Optional[int] = 256,
    ) -> dict[str, Any]:
        body: dict[str, Any] = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": temperature,
            },
        }
        if max_tokens is not None:
            body["options"]["num_predict"] = max_tokens
        if system_prompt:
            body["system"] = system_prompt

        started = time.perf_counter()
        try:
            async with self._client() as client:
                resp = await client.post("/api/generate", json=body)
        except (httpx.ConnectError, httpx.TimeoutException, httpx.NetworkError) as exc:
            raise OllamaUnavailableError(
                f"Cannot connect to Ollama at {self.base_url}. Ensure Ollama is running locally."
            ) from exc
        except httpx.HTTPError as exc:
            raise OllamaUpstreamError(f"HTTP error during Ollama inference: {exc}") from exc

        elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))

        if resp.status_code == 404:
            raise OllamaModelNotFoundError(
                f"Model '{model}' was not found in local Ollama. Run `ollama pull {model}` first."
            )
        if resp.status_code >= 400:
            detail = resp.text
            if "not found" in detail.lower():
                raise OllamaModelNotFoundError(
                    f"Model '{model}' was not found in local Ollama. Run `ollama pull {model}` first."
                )
            raise OllamaUpstreamError(
                f"Ollama /api/generate returned HTTP {resp.status_code}: {detail}"
            )

        data: dict[str, Any] = resp.json()
        raw_response = str(data.get("response", "")).strip()
        return {
            "model": str(data.get("model", model)),
            "response": raw_response,
            "normalized_response": normalize_text(raw_response),
            "latency_ms": elapsed_ms,
            "prompt_eval_count": data.get("prompt_eval_count"),
            "eval_count": data.get("eval_count"),
            "done": bool(data.get("done", True)),
        }
