import re
import time
from typing import Any, Optional

import httpx

try:
    from .config import settings
    from .ollama_client import normalize_text
except ImportError:
    from config import settings
    from ollama_client import normalize_text


class GeminiError(Exception):
    """Base exception for Google Gemini API failures."""


class GeminiInvalidKeyError(GeminiError):
    """Raised when the user-provided Gemini API key is invalid or unauthorized."""


class GeminiQuotaError(GeminiError):
    """Raised when the Gemini API quota or rate limit is exceeded."""


class GeminiUnavailableError(GeminiError):
    """Raised when the Gemini API cannot be reached or times out."""


class GeminiUpstreamError(GeminiError):
    """Raised when the Gemini API returns an unexpected error response."""


_VALID_MODEL_NAME = re.compile(r"^[a-zA-Z0-9._-]+$")


def _sanitize_error_detail(detail: str, api_key: str) -> str:
    """Guarantee the API key is never echoed in returned error messages."""
    sanitized = detail
    if api_key:
        sanitized = sanitized.replace(api_key, "[REDACTED]")
    return sanitized.strip()


def _extract_gemini_error_message(resp: httpx.Response, api_key: str) -> tuple[str, str]:
    """Return (status_code_label, sanitized_message) from a Gemini error response."""
    try:
        payload = resp.json()
        err = payload.get("error") or {}
        message = str(err.get("message") or resp.text or f"HTTP {resp.status_code}")
        status_label = str(err.get("status") or "")
    except ValueError:
        message = resp.text or f"HTTP {resp.status_code}"
        status_label = ""
    return status_label, _sanitize_error_detail(message, api_key)


def _is_invalid_key_error(status_code: int, status_label: str, message: str) -> bool:
    if status_code in (401, 403):
        return True
    lower = message.lower()
    if status_code == 400 and (
        "api key" in lower
        or "api_key" in lower
        or "invalid argument" in lower and "key" in lower
        or status_label.upper() == "INVALID_ARGUMENT" and "key" in lower
    ):
        return True
    return "api_key_invalid" in lower or "api key not valid" in lower


class GeminiClient:
    """Async REST client for the official Google Gemini API (v1beta)."""

    def __init__(
        self,
        base_url: str = settings.gemini_api_base_url,
        default_model: str = settings.gemini_default_model,
        timeout_seconds: float = settings.gemini_timeout_seconds,
        transport: Optional[httpx.AsyncBaseTransport] = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.default_model = default_model
        self.timeout_seconds = timeout_seconds
        self._transport = transport

    def _client(self) -> httpx.AsyncClient:
        return httpx.AsyncClient(
            base_url=self.base_url,
            timeout=httpx.Timeout(self.timeout_seconds),
            transport=self._transport,
        )

    def _resolve_model(self, model: Optional[str]) -> str:
        resolved = (model or self.default_model).strip()
        if resolved.startswith("models/"):
            resolved = resolved[len("models/") :]
        if not resolved or not _VALID_MODEL_NAME.match(resolved):
            raise GeminiUpstreamError("Invalid Gemini model name.")
        return resolved

    def _validate_non_empty_key(self, api_key: str) -> str:
        key = (api_key or "").strip()
        if not key:
            raise GeminiInvalidKeyError("Gemini API key is required.")
        return key

    def _raise_for_http_error(self, resp: httpx.Response, api_key: str, model: str) -> None:
        status_label, message = _extract_gemini_error_message(resp, api_key)
        if _is_invalid_key_error(resp.status_code, status_label, message):
            raise GeminiInvalidKeyError(
                "Invalid API key. Please check your Google Gemini API key and try again."
            )
        if resp.status_code == 429 or status_label.upper() == "RESOURCE_EXHAUSTED":
            raise GeminiQuotaError(
                "Gemini API quota limit reached or rate limited. Please try again later."
            )
        if resp.status_code == 404:
            raise GeminiUpstreamError(
                f"Configured Gemini model '{model}' was not found or is unavailable for this key."
            )
        raise GeminiUpstreamError(
            f"Gemini API returned HTTP {resp.status_code}: {message or 'Unknown error'}"
        )

    async def validate_api_key(
        self,
        api_key: str,
        model: Optional[str] = None,
    ) -> dict[str, Any]:
        """Validate a user-supplied Gemini API key with a minimal generateContent request."""
        key = self._validate_non_empty_key(api_key)
        resolved_model = self._resolve_model(model)

        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": "Reply with OK."}]}],
            "generationConfig": {"temperature": 0.0, "maxOutputTokens": 16},
        }
        headers = {
            "x-goog-api-key": key,
            "Content-Type": "application/json",
        }

        started = time.perf_counter()
        try:
            async with self._client() as client:
                resp = await client.post(
                    f"/models/{resolved_model}:generateContent",
                    headers=headers,
                    json=body,
                )
        except (httpx.ConnectError, httpx.TimeoutException, httpx.NetworkError) as exc:
            raise GeminiUnavailableError(
                "Connection failed. Unable to reach the Google Gemini API."
            ) from exc
        except httpx.HTTPError as exc:
            raise GeminiUpstreamError(
                _sanitize_error_detail(f"HTTP error validating Gemini API key: {exc}", key)
            ) from exc

        elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))

        if resp.status_code >= 400:
            self._raise_for_http_error(resp, key, resolved_model)

        try:
            payload = resp.json()
        except ValueError as exc:
            raise GeminiUpstreamError("Gemini API returned an invalid JSON response.") from exc

        if isinstance(payload, dict) and payload.get("error"):
            err_msg = _sanitize_error_detail(str(payload["error"]), key)
            raise GeminiUpstreamError(f"Gemini API validation error: {err_msg}")

        return {
            "valid": True,
            "status": "connected",
            "model": resolved_model,
            "latency_ms": elapsed_ms,
            "message": "Connected successfully",
            "error": None,
        }

    async def generate(
        self,
        prompt: str,
        api_key: str,
        model: Optional[str] = None,
        system_prompt: Optional[str] = None,
        temperature: float = 0.1,
        max_tokens: Optional[int] = 1024,
    ) -> dict[str, Any]:
        """Generate a completion using Google Gemini and return the standardized response."""
        key = self._validate_non_empty_key(api_key)
        resolved_model = self._resolve_model(model)

        body: dict[str, Any] = {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": temperature},
        }
        if max_tokens is not None:
            body["generationConfig"]["maxOutputTokens"] = max(max_tokens, 256)
        if system_prompt:
            body["systemInstruction"] = {"parts": [{"text": system_prompt}]}

        headers = {
            "x-goog-api-key": key,
            "Content-Type": "application/json",
        }

        started = time.perf_counter()
        try:
            async with self._client() as client:
                resp = await client.post(
                    f"/models/{resolved_model}:generateContent",
                    headers=headers,
                    json=body,
                )
        except (httpx.ConnectError, httpx.TimeoutException, httpx.NetworkError) as exc:
            raise GeminiUnavailableError(
                "Connection failed. Unable to reach the Google Gemini API."
            ) from exc
        except httpx.HTTPError as exc:
            raise GeminiUpstreamError(
                _sanitize_error_detail(f"HTTP error during Gemini inference: {exc}", key)
            ) from exc

        elapsed_ms = max(1, int((time.perf_counter() - started) * 1000))

        if resp.status_code >= 400:
            self._raise_for_http_error(resp, key, resolved_model)

        try:
            data: dict[str, Any] = resp.json()
        except ValueError as exc:
            raise GeminiUpstreamError("Gemini API returned an invalid JSON response.") from exc

        candidates = data.get("candidates") or []
        if not candidates:
            feedback = data.get("promptFeedback") or {}
            block_reason = feedback.get("blockReason")
            if block_reason:
                raise GeminiUpstreamError(
                    f"Gemini blocked the response (reason: {block_reason})."
                )
            raise GeminiUpstreamError("Gemini API returned no candidate responses.")

        content = candidates[0].get("content") or {}
        parts = content.get("parts") or []
        text_parts = [
            str(part.get("text", ""))
            for part in parts
            if isinstance(part, dict) and not part.get("thought") and part.get("text")
        ]
        raw_response = "".join(text_parts).strip()

        usage = data.get("usageMetadata") or {}
        return {
            "model": resolved_model,
            "provider": "gemini",
            "response": raw_response,
            "normalized_response": normalize_text(raw_response),
            "latency_ms": elapsed_ms,
            "prompt_eval_count": usage.get("promptTokenCount"),
            "eval_count": usage.get("candidatesTokenCount"),
            "done": True,
        }
