from typing import Optional
from pydantic import BaseModel, Field


class InferRequest(BaseModel):
    prompt: str = Field(..., min_length=1, description="User prompt to send to the model.")
    model: str = Field(default="tinyllama", min_length=1, description="Model name for the selected provider.")
    provider: Optional[str] = Field(
        default=None,
        description="Model provider ('ollama' for TinyLlama, 'gemini' for Google Gemini).",
    )
    system_prompt: Optional[str] = Field(
        default=None,
        description="Optional system instruction to keep answers concise and direct.",
    )
    temperature: float = Field(default=0.1, ge=0.0, le=2.0)
    max_tokens: Optional[int] = Field(default=256, ge=1, le=4096)


class InferResponse(BaseModel):
    model: str
    provider: str = "ollama"
    response: str
    normalized_response: str
    latency_ms: int
    prompt_eval_count: Optional[int] = None
    eval_count: Optional[int] = None
    done: bool = True


class GeminiValidateRequest(BaseModel):
    model: Optional[str] = Field(
        default=None,
        description="Optional Gemini model override; defaults to backend GEMINI_MODEL.",
    )


class GeminiValidateResponse(BaseModel):
    valid: bool
    status: str
    model: str
    latency_ms: Optional[int] = None
    message: str
    error: Optional[str] = None


class HealthResponse(BaseModel):
    status: str
    ollama_reachable: bool
    ollama_url: str
    model: str
    model_available: bool
    available_models: list[str]
    error: Optional[str] = None
