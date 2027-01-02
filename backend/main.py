from typing import Optional

from fastapi import Body, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

try:
    from .config import settings
    from .gemini_client import (
        GeminiClient,
        GeminiInvalidKeyError,
        GeminiQuotaError,
        GeminiUnavailableError,
        GeminiUpstreamError,
    )
    from .ollama_client import (
        OllamaClient,
        OllamaModelNotFoundError,
        OllamaUnavailableError,
        OllamaUpstreamError,
    )
    from .schemas import (
        GeminiValidateRequest,
        GeminiValidateResponse,
        HealthResponse,
        InferRequest,
        InferResponse,
    )
except ImportError:
    from config import settings
    from gemini_client import (
        GeminiClient,
        GeminiInvalidKeyError,
        GeminiQuotaError,
        GeminiUnavailableError,
        GeminiUpstreamError,
    )
    from ollama_client import (
        OllamaClient,
        OllamaModelNotFoundError,
        OllamaUnavailableError,
        OllamaUpstreamError,
    )
    from schemas import (
        GeminiValidateRequest,
        GeminiValidateResponse,
        HealthResponse,
        InferRequest,
        InferResponse,
    )


def create_app(
    ollama_client: OllamaClient | None = None,
    gemini_client: GeminiClient | None = None,
) -> FastAPI:
    app = FastAPI(
        title="TamilKavasam Inference API",
        description="Modular FastAPI backend for local Ollama (TinyLlama) and Google Gemini inference.",
        version="1.1.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    client = ollama_client or OllamaClient()
    g_client = gemini_client or GeminiClient()

    @app.get("/health", response_model=HealthResponse)
    @app.get("/api/health", response_model=HealthResponse)
    async def health_check(model: str = Query(default=settings.default_model)) -> HealthResponse:
        try:
            available = await client.list_models()
            model_available = any(
                m == model or m.startswith(f"{model}:") for m in available
            )
            return HealthResponse(
                status="ok" if model_available else "degraded",
                ollama_reachable=True,
                ollama_url=client.base_url,
                model=model,
                model_available=model_available,
                available_models=available,
                error=None
                if model_available
                else f"Model '{model}' not pulled in Ollama. Run `ollama pull {model}`.",
            )
        except OllamaUnavailableError as exc:
            return HealthResponse(
                status="unavailable",
                ollama_reachable=False,
                ollama_url=client.base_url,
                model=model,
                model_available=False,
                available_models=[],
                error=str(exc),
            )
        except OllamaUpstreamError as exc:
            return HealthResponse(
                status="error",
                ollama_reachable=True,
                ollama_url=client.base_url,
                model=model,
                model_available=False,
                available_models=[],
                error=str(exc),
            )

    @app.post("/gemini/validate", response_model=GeminiValidateResponse)
    @app.post("/api/gemini/validate", response_model=GeminiValidateResponse)
    async def validate_gemini(
        payload: Optional[GeminiValidateRequest] = Body(default=None),
        x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
    ) -> GeminiValidateResponse:
        target_model = (payload.model if payload and payload.model else g_client.default_model)
        if not x_gemini_api_key or not x_gemini_api_key.strip():
            return GeminiValidateResponse(
                valid=False,
                status="invalid_key",
                model=target_model,
                message="Invalid API key",
                error="Please enter your Google Gemini API key.",
            )
        try:
            result = await g_client.validate_api_key(
                api_key=x_gemini_api_key,
                model=target_model,
            )
            return GeminiValidateResponse(**result)
        except GeminiInvalidKeyError as exc:
            return GeminiValidateResponse(
                valid=False,
                status="invalid_key",
                model=target_model,
                message="Invalid API key",
                error=str(exc),
            )
        except GeminiQuotaError as exc:
            return GeminiValidateResponse(
                valid=False,
                status="quota_exceeded",
                model=target_model,
                message="Connection failed",
                error=str(exc),
            )
        except (GeminiUnavailableError, GeminiUpstreamError) as exc:
            return GeminiValidateResponse(
                valid=False,
                status="connection_failed",
                model=target_model,
                message="Connection failed",
                error=str(exc),
            )

    @app.post("/infer", response_model=InferResponse)
    @app.post("/api/infer", response_model=InferResponse)
    async def infer(
        request: InferRequest,
        x_gemini_api_key: Optional[str] = Header(default=None, alias="X-Gemini-Api-Key"),
    ) -> InferResponse:
        resolved_provider = (
            request.provider.strip().lower()
            if request.provider
            else ("gemini" if request.model.lower().startswith("gemini") else "ollama")
        )

        if resolved_provider == "gemini":
            if not x_gemini_api_key or not x_gemini_api_key.strip():
                raise HTTPException(
                    status_code=400,
                    detail="Gemini API key is required in the X-Gemini-Api-Key header.",
                )
            try:
                gemini_model = (
                    request.model
                    if request.model and request.model.lower().startswith("gemini")
                    else g_client.default_model
                )
                result = await g_client.generate(
                    prompt=request.prompt,
                    api_key=x_gemini_api_key,
                    model=gemini_model,
                    system_prompt=request.system_prompt,
                    temperature=request.temperature,
                    max_tokens=request.max_tokens,
                )
                return InferResponse(**result)
            except GeminiInvalidKeyError as exc:
                raise HTTPException(status_code=401, detail=str(exc)) from exc
            except GeminiQuotaError as exc:
                raise HTTPException(status_code=429, detail=str(exc)) from exc
            except GeminiUnavailableError as exc:
                raise HTTPException(status_code=503, detail=str(exc)) from exc
            except GeminiUpstreamError as exc:
                raise HTTPException(status_code=502, detail=str(exc)) from exc

        if resolved_provider != "ollama":
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported model provider '{resolved_provider}'.",
            )

        try:
            result = await client.generate(
                prompt=request.prompt,
                model=request.model,
                system_prompt=request.system_prompt,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            )
            return InferResponse(**result, provider="ollama")
        except OllamaUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except OllamaModelNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except OllamaUpstreamError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    return app


app = create_app()
