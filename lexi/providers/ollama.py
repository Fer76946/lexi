"""Ollama transport only: no language-specific rewriting rules."""
import os

import httpx
from dotenv import load_dotenv

from lexi.providers.base import ProviderError

load_dotenv()


class OllamaProvider:
    def __init__(self, *, transport: httpx.BaseTransport | None = None):
        self.model = os.getenv("OLLAMA_MODEL", "qwen3:4b")
        self.base_url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        self.timeout = float(os.getenv("OLLAMA_TIMEOUT", "120"))
        self.transport = transport

    @property
    def setup_message(self) -> str:
        return (
            "Install Ollama from https://ollama.com/download, start the Ollama app "
            f"or run `ollama serve`, then run `ollama pull {self.model}`. "
            "Lexi never downloads models automatically."
        )

    def _request(self, method: str, path: str, *, timeout: float, **kwargs) -> dict:
        try:
            with httpx.Client(base_url=self.base_url, timeout=timeout,
                              transport=self.transport, trust_env=False) as client:
                response = client.request(method, path, **kwargs)
            if response.status_code == 404:
                raise ProviderError(f"The configured model ({self.model}) is unavailable. {self.setup_message}")
            response.raise_for_status()
            data = response.json()
            if not isinstance(data, dict) or data.get("error"):
                raise ValueError("Invalid Ollama response")
            return data
        except httpx.TimeoutException as error:
            raise ProviderError("Ollama took too long. Try shorter text or increase OLLAMA_TIMEOUT in .env.") from error
        except httpx.RequestError as error:
            raise ProviderError(f"Cannot reach Ollama at {self.base_url}. {self.setup_message}") from error
        except (httpx.HTTPStatusError, ValueError) as error:
            raise ProviderError("Ollama returned an invalid response. Check the Ollama app and configured model.") from error

    def health(self) -> dict:
        try:
            data = self._request("GET", "/api/tags", timeout=3)
            models = data.get("models")
            if not isinstance(models, list) or any(not isinstance(item, dict) for item in models):
                raise ProviderError("Ollama returned an invalid model list.")
            names = {item.get("name") for item in models}
            if self.model not in names:
                return {"ready": False, "message": f"Model {self.model} is not installed. {self.setup_message}"}
            return {"ready": True, "message": "Local model is ready."}
        except ProviderError as error:
            return {"ready": False, "message": str(error)}

    def generate(self, instructions: str, text: str) -> str:
        data = self._request("POST", "/api/chat", timeout=self.timeout, json={
            "model": self.model,
            "messages": [{"role": "system", "content": instructions},
                         {"role": "user", "content": text}],
            "stream": False, "think": False, "options": {"temperature": 0.2},
        })
        message = data.get("message")
        output = message.get("content") if isinstance(message, dict) else None
        if not isinstance(output, str) or not output.strip():
            raise ProviderError("Ollama returned no rewritten text. Try again or check the model.")
        if data.get("done_reason") == "length":
            raise ProviderError("The model stopped before finishing. Try shorter text.")
        return output.strip()
