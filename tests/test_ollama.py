import json

import httpx
import pytest

from lexi.providers.base import ProviderError
from lexi.providers.ollama import OllamaProvider


@pytest.fixture(autouse=True)
def default_config(monkeypatch):
    monkeypatch.setenv('OLLAMA_MODEL', 'qwen3:4b')
    monkeypatch.setenv('OLLAMA_BASE_URL', 'http://127.0.0.1:11434')
    monkeypatch.setenv('OLLAMA_TIMEOUT', '120')


def test_chat_protocol_and_response():
    def handle(request):
        assert request.url.path == '/api/chat'
        body = json.loads(request.content)
        assert body['model'] == 'qwen3:4b'
        assert body['stream'] is False
        assert body['think'] is False
        assert body['messages'] == [
            {'role': 'system', 'content': 'Rules'},
            {'role': 'user', 'content': 'Input'},
        ]
        return httpx.Response(200, json={'message': {'content': '  Output\n'}})
    provider = OllamaProvider(transport=httpx.MockTransport(handle))
    assert provider.generate('Rules', 'Input') == 'Output'


@pytest.mark.parametrize('data', [{}, {'message': None},
    {'message': {'content': ''}}, {'message': {'content': 12}},
    {'message': {'content': 'partial'}, 'done_reason': 'length'},
])
def test_invalid_or_truncated_output(data):
    provider = OllamaProvider(transport=httpx.MockTransport(
        lambda request: httpx.Response(200, json=data)))
    with pytest.raises(ProviderError):
        provider.generate('Rules', 'Input')


@pytest.mark.parametrize('status', [404, 500])
def test_http_errors(status):
    provider = OllamaProvider(transport=httpx.MockTransport(
        lambda request: httpx.Response(status, json={'error': 'missing'})))
    with pytest.raises(ProviderError) as error:
        provider.generate('Rules', 'Input')
    if status == 404:
        assert 'ollama pull qwen3:4b' in str(error.value)


@pytest.mark.parametrize('exception,expected', [
    (httpx.ConnectError, 'Cannot reach Ollama'),
    (httpx.ReadTimeout, 'took too long'),
])
def test_connection_failures(exception, expected):
    def handle(request):
        raise exception('test', request=request)
    provider = OllamaProvider(transport=httpx.MockTransport(handle))
    with pytest.raises(ProviderError, match=expected):
        provider.generate('Rules', 'Input')
    assert provider.health()['ready'] is False


@pytest.mark.parametrize('models,ready', [([], False), ([{'name': 'qwen3:4b'}], True)])
def test_installed_models(models, ready):
    def handle(request):
        assert request.url.path == '/api/tags'
        return httpx.Response(200, json={'models': models})
    provider = OllamaProvider(transport=httpx.MockTransport(handle))
    assert provider.health()['ready'] is ready


def test_non_json_response():
    provider = OllamaProvider(transport=httpx.MockTransport(
        lambda request: httpx.Response(200, text='not JSON')))
    with pytest.raises(ProviderError, match='invalid response'):
        provider.generate('Rules', 'Input')


def test_model_configuration(monkeypatch):
    monkeypatch.setenv('OLLAMA_MODEL', 'qwen3:8b')
    provider = OllamaProvider()
    assert provider.model == 'qwen3:8b'
    assert 'ollama pull qwen3:8b' in provider.setup_message
