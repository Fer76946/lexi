from typing import Protocol


class ProviderError(Exception):
    """A safe, user-facing inference error."""


class ModelProvider(Protocol):
    def generate(self, instructions: str, text: str) -> str:
        """Return rewritten text from a system instruction and input."""
        ...
