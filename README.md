# Lexi

Lexi is a local AI linguistic exploration studio for etymology-aware text rewriting. It invites curiosity about word histories, language evolution, and contact between cultures and civilizations. Vocabulary preferences are an experimental lens; borrowed words are equally legitimate parts of a language.

The English-only MVP experiments with a preference for Germanic-origin vocabulary while asking the model to preserve meaning and grammar. Its dark studio interface separates the original text from the rewrite, with controls for language and rewriting strength.

> Input: The patients at the hospital are numerous.
>
> Illustrative output: The sick folk at the healing house are many.

Actual model output varies. Rewriting strength (0–100) is a request, **not a guaranteed percentage of Germanic words**. At 0, Lexi returns the original text exactly, without calling Ollama.

## Stack

- React, TypeScript, Vite: responsive UI, language selector, strength slider, loading and errors.
- Python 3.11+, FastAPI, Pydantic: validated local API.
- Ollama with configurable Qwen (default `qwen3:4b`): local inference.
- pytest and HTTP mocks: tests need no model, network, or Ollama daemon.

No OpenAI integration, database, authentication, containers, or public deployment.

## Install

From the repository root, with Python 3.11+ and Node.js 22.12+ installed:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
cd frontend
npm ci
cd ..
```

The `.env` file is optional: the defaults work out of the box. Do not overwrite an existing `.env` if you have customized it.

### Ollama and Qwen (manual)

Install [Ollama](https://ollama.com/download). Launch its desktop app, or run in a separate terminal:

```bash
ollama serve
```

If Ollama is already running, you do not need a second server. Download the default model explicitly:

```bash
ollama pull qwen3:4b
ollama list
```

This model download is substantial; Lexi never installs Ollama or downloads models automatically. If either is missing, the UI and API provide setup instructions. You can still test strength 0 with only the backend running.

Configuration in the repository-root `.env`:

```dotenv
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b
OLLAMA_TIMEOUT=120
```

Use an installed Qwen model's exact tag. Timeout is in seconds; increase it on slower hardware. Keep the Ollama URL on loopback for local-only inference. Restart the backend after configuration changes.

## Run locally

Terminal 1, from the repository root:

```bash
source .venv/bin/activate
python -m uvicorn lexi.api:app --reload --host 127.0.0.1 --port 8000
```

Terminal 2, from the repository root:

```bash
cd frontend
npm run dev
```

Open **http://127.0.0.1:5173**. API docs: **http://127.0.0.1:8000/docs**.

If port 5173 is occupied, run `npm run dev -- --port 5187` and open the URL Vite prints. The same-origin API proxy also works on that port; direct cross-origin API access is limited to port 5173.

Both development servers bind to loopback. Vite proxies `/api/*` to FastAPI; CORS also allows only the two local port-5173 frontend origins. Do not add `--host 0.0.0.0` for this local MVP. The preview command previews the static build only; use `npm run dev` for the working API proxy.

The existing CLI remains available:

```bash
python -m lexi.main
```

## API

`GET /health` returns backend status, model, supported languages, and inference readiness. Backend health remains `ok` when Ollama is absent; check `inference.ready` for model availability.

`POST /rewrite`:

```bash
curl http://127.0.0.1:8000/rewrite \
  -H 'Content-Type: application/json' \
  -d '{"text":"The patients at the hospital are numerous.","language":"english","intensity":50}'
```

Response shape:

```json
{"rewritten_text":"The sick folk at the healing house are many.","language":"english","intensity":50}
```

The text must contain non-whitespace content and be at most 5,000 characters. Language defaults to `english`; no other language is currently accepted. Intensity defaults to 50 and must be an integer in 0–100. Invalid requests return 422; inference failures return 503 with a readable `detail` message.

## Architecture

```text
frontend/src/App.tsx        UI and interaction state
frontend/src/api.ts         Typed HTTP requests and error messages
frontend/src/styles.css    Responsive visual design
frontend/vite.config.ts    Local server and API proxy
lexi/api.py                API schemas, routes, CORS, provider dependency
lexi/llm.py                Rewriting orchestration and intensity-0 bypass
lexi/languages.py          English lexical rules and strength prompt
lexi/providers/base.py     ModelProvider protocol and ProviderError
lexi/providers/ollama.py   Config, chat transport, readiness and error handling
lexi/engine.py             Preserved dictionary-based baseline
lexi/main.py               Preserved interactive CLI entry point
tests/                    API, mocked provider and baseline tests
```

Flow: UI → FastAPI validation → language prompt → provider → local Qwen → rewritten text. Ollama sends separate system/user messages, disables streaming and thinking output, and uses a low temperature. Network calls run in FastAPI's worker thread pool, so the event loop stays responsive. The provider is injected into the route, which makes testing and later replacement straightforward.

The baseline remains importable as `from lexi.engine import rewrite, explain`. It is intentionally not a silent fallback for AI failures: it uses a small fixed dictionary and can miss contextual meaning. Its inherited etymology labels are not independently verified.

## Verify

```bash
source .venv/bin/activate
python -m pytest -q
cd frontend
npm run build
```

The Python suite covers validation, unsupported languages, intensity boundaries and 0 bypass, empty input, prompt strength, mocked rewrites, CORS, health, transport errors, and model setup instructions. The frontend build checks TypeScript and bundles the UI. Commit `frontend/package-lock.json` with future approved changes for reproducible frontend installs.

Manual acceptance after installing Ollama/Qwen:

1. Open the UI, confirm model readiness, and use the example button.
2. Compare strengths 20, 50, and 100 for fluency and meaning; output may vary.
3. Set strength 0 and confirm exact preservation, including whitespace.
4. Stop Ollama, click **Check again**, and check setup guidance and the rewrite error.
5. Try long input, names, numbers, and negated sentences; manually review results.

## Limitations

- English only; Japanese, Persian, and historical varieties are future work.
- Semantic preservation, grammar, and Germanic origin are prompt goals, not guarantees. The model can hallucinate, change meaning, or use awkward compounds.
- Generated etymologies and existing dictionary labels have not been independently verified. No lexical compliance score is claimed.
- There is no streaming, history storage, or automatic retry. The first call can be slow while Qwen loads; hardware affects latency.
- Readiness checks verify the configured model appears in Ollama's list, not that a generation will succeed.
- Local requests are not persisted by Lexi. Future hosted providers would send text off-device and need clear user-facing disclosure.

## Roadmap and extension points

1. **Evaluate English quality:** build a small human-reviewed dataset, compare AI against `lexi.engine`, assess meaning and readability, then add evidence-backed lexical checks.
2. **Additional languages:** add a profile in `lexi/languages.py` plus tests and UI options. Refine language-specific prompt building only when actual needs justify it.
3. **Hugging Face:** implement `ModelProvider.generate(instructions, text)` using a local Transformers model or a hosted inference endpoint. Keep tokenizer/chat-template and hardware details in the new provider. Select it through `get_provider`; UI and API shapes remain the same.
4. **Hosted Qwen:** add a provider using the hosting service's HTTP API, translating its errors into `ProviderError`. Keep credentials in environment variables and update the model-readiness status/UI wording. No OpenAI dependency is needed.
5. **LoRA, later:** prepare and evaluate curated rewrite pairs, train Qwen adapters in a separate offline pipeline with Hugging Face/PEFT, then load the adapter in a local provider or serve the resulting model through an existing provider. Training belongs outside the API request path. The app's rewriting and HTTP layers do not need rebuilding.

Ollama transport follows its official [chat API](https://docs.ollama.com/api/chat) and [model-list API](https://docs.ollama.com/api/tags); local CORS uses [FastAPI's documented middleware](https://fastapi.tiangolo.com/tutorial/cors/).
