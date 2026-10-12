"""Language rules and orchestration, independent of the inference provider."""
from lexi.languages import build_prompt
from lexi.providers.base import ModelProvider
from lexi.providers.ollama import OllamaProvider


def rewrite_with_ai(text: str, language: str = "english", intensity: int = 50,
                    provider: ModelProvider | None = None) -> str:
    instructions = build_prompt(language, intensity)
    if not text.strip():
        raise ValueError("Please enter some text.")
    if intensity == 0:
        return text
    return (provider or OllamaProvider()).generate(instructions, text)
