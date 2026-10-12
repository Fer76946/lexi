"""Local HTTP API; inference runs in FastAPI's worker thread pool."""
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

from lexi.languages import LANGUAGE_PROFILES
from lexi.llm import rewrite_with_ai
from lexi.providers.base import ModelProvider, ProviderError
from lexi.providers.ollama import OllamaProvider

app = FastAPI(title="Lexi", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["GET", "POST"], allow_headers=["Content-Type"],
)


class RewriteRequest(BaseModel):
    text: str = Field(min_length=1, max_length=5000)
    language: str = "english"
    intensity: int = Field(default=50, ge=0, le=100, strict=True)

    @field_validator("text")
    @classmethod
    def not_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Please enter some text.")
        return value

    @field_validator("language")
    @classmethod
    def supported_language(cls, value: str) -> str:
        if value not in LANGUAGE_PROFILES:
            raise ValueError("Only English is supported in this version.")
        return value


class RewriteResponse(BaseModel):
    rewritten_text: str
    language: str
    intensity: int


def get_provider() -> ModelProvider:
    return OllamaProvider()


@app.get("/health")
def health():
    provider = OllamaProvider()
    return {"status": "ok", "provider": "ollama", "model": provider.model,
            "languages": list(LANGUAGE_PROFILES), "inference": provider.health()}


@app.post("/rewrite", response_model=RewriteResponse)
def rewrite(request: RewriteRequest, provider: ModelProvider = Depends(get_provider)):
    try:
        result = rewrite_with_ai(request.text, request.language, request.intensity, provider)
    except ProviderError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    return RewriteResponse(rewritten_text=result, language=request.language, intensity=request.intensity)
