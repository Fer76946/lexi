from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient

from lexi.api import app, get_provider
from lexi.providers.base import ProviderError
from lexi.providers.ollama import OllamaProvider


@pytest.fixture
def provider():
    return Mock(spec=OllamaProvider)


@pytest.fixture
def client(provider):
    app.dependency_overrides[get_provider] = lambda: provider
    with TestClient(app) as client:
        yield client
    app.dependency_overrides.clear()


@pytest.mark.parametrize('payload', [
    {}, {'text': ''}, {'text': '   \n\t'}, {'text': 'x' * 5001},
    {'text': 'Hello', 'language': 'japanese'},
    {'text': 'Hello', 'language': 'persian'},
    {'text': 'Hello', 'intensity': -1},
    {'text': 'Hello', 'intensity': 101},
    {'text': 'Hello', 'intensity': 50.5},
    {'text': 'Hello', 'intensity': True},
    {'text': 'Hello', 'intensity': '50'},
])
def test_request_validation(client, provider, payload):
    assert client.post('/rewrite', json=payload).status_code == 422
    provider.generate.assert_not_called()


def test_zero_preserves_exact_input_without_model(client, provider):
    text = '  The patients at the hospital are numerous.\n'
    response = client.post('/rewrite', json={'text': text, 'intensity': 0})
    assert response.status_code == 200
    assert response.json()['rewritten_text'] == text
    provider.generate.assert_not_called()


@pytest.mark.parametrize('intensity', [1, 50, 100])
def test_mocked_model_response(client, provider, intensity):
    provider.generate.return_value = 'The sick folk at the healing house are many.'
    response = client.post('/rewrite', json={
        'text': 'The patients at the hospital are numerous.', 'intensity': intensity,
    })
    assert response.status_code == 200
    assert response.json() == {
        'rewritten_text': provider.generate.return_value,
        'language': 'english', 'intensity': intensity,
    }
    instructions, text = provider.generate.call_args.args
    assert f'{intensity}/100' in instructions
    assert 'Germanic' in instructions
    assert text == 'The patients at the hospital are numerous.'


def test_model_failure_becomes_helpful_error(client, provider):
    provider.generate.side_effect = ProviderError('Start Ollama and pull qwen3:4b.')
    response = client.post('/rewrite', json={'text': 'Hello'})
    assert response.status_code == 503
    assert response.json()['detail'] == 'Start Ollama and pull qwen3:4b.'


def test_health_backend_remains_healthy_without_ollama(client, monkeypatch):
    monkeypatch.setattr(OllamaProvider, 'health', lambda self: {
        'ready': False, 'message': 'Install Ollama.',
    })
    response = client.get('/health')
    assert response.status_code == 200
    assert response.json()['status'] == 'ok'
    assert response.json()['inference']['ready'] is False


def test_cors_local_frontend(client):
    response = client.options('/rewrite', headers={
        'Origin': 'http://127.0.0.1:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
    })
    assert response.status_code == 200
    assert response.headers['access-control-allow-origin'] == 'http://127.0.0.1:5173'
    response = client.options('/rewrite', headers={
        'Origin': 'https://example.com', 'Access-Control-Request-Method': 'POST',
    })
    assert response.status_code == 400
