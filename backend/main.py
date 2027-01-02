from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

try:
    from .config import settings
    from .ollama_client import (
        OllamaClient,
        OllamaModelNotFoundError,
        OllamaUnavailableError,
        OllamaUpstreamError,
    )
    from .schemas import HealthResponse, InferRequest, InferResponse
except ImportError:
    from config import settings
    from ollama_client import (
        OllamaClient,
        OllamaModelNotFoundError,
        OllamaUnavailableError,
        OllamaUpstreamError,
    )
    from schemas import HealthResponse, InferRequest, InferResponse


def create_app(ollama_client: OllamaClient | None = None) -> FastAPI:
    app = FastAPI(
        title="TamilKavasam Local Inference API",
        description="Modular FastAPI backend for local Ollama (TinyLlama) inference and health checks.",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    client = ollama_client or OllamaClient()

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

    @app.post("/infer", response_model=InferResponse)
    @app.post("/api/infer", response_model=InferResponse)
    async def infer(request: InferRequest) -> InferResponse:
        try:
            result = await client.generate(
                prompt=request.prompt,
                model=request.model,
                system_prompt=request.system_prompt,
                temperature=request.temperature,
                max_tokens=request.max_tokens,
            )
            return InferResponse(**result)
        except OllamaUnavailableError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        except OllamaModelNotFoundError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except OllamaUpstreamError as exc:
            raise HTTPException(status_code=502, detail=str(exc)) from exc

    return app


app = create_app()
