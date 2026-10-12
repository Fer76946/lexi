import { useEffect, useState, type FormEvent } from "react";
import { getHealth, rewrite, type Health } from "./api";

const sample = "The patients at the hospital are numerous.";

export default function App() {
  const [text, setText] = useState("");
  const [language, setLanguage] = useState("english");
  const [intensity, setIntensity] = useState(50);
  const [output, setOutput] = useState("");
  const [resultIntensity, setResultIntensity] = useState(50);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [health, setHealth] = useState<Health | null>(null);
  const [healthError, setHealthError] = useState("");
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);

  async function checkHealth() {
    setChecking(true);
    try {
      setHealth(await getHealth());
      setHealthError("");
    } catch (error) {
      setHealth(null);
      setHealthError((error as Error).message);
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    void checkHealth();
  }, []);

  function clearResult() {
    setOutput("");
    setError("");
    setCopied(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    clearResult();
    try {
      const result = await rewrite(text, language, intensity);
      setOutput(result.rewritten_text);
      setResultIntensity(intensity);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
    } catch {
      setError(
        "Copy was unavailable. You can select and copy the result manually.",
      );
    }
  }

  const strength =
    intensity === 0
      ? "Unchanged"
      : intensity <= 30
        ? "Gentle"
        : intensity <= 70
          ? "Balanced"
          : "Strong";
  const setupMessage =
    healthError ||
    (health && !health.inference.ready ? health.inference.message : "");

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Lexi home">
          <span className="brand-mark">
            l<span>·</span>
          </span>
          lexi<span className="version">LAB / 001</span>
        </a>
        <div
          className={`connection ${health?.inference.ready && !healthError ? "ready" : ""}`}
        >
          <span className="status-dot" />
          {checking
            ? "Checking local model"
            : health?.inference.ready && !healthError
              ? "Local model ready"
              : "Local setup needed"}
        </div>
      </header>

      <main>
        <section className="intro">
          <div className="eyebrow">
            <span /> LANGUAGE, REIMAGINED
          </div>
          <h1>
            Fresh words.
            <br />
            <span>Older roots.</span>
          </h1>
          <p>
            Bring your English closer to its Germanic roots.
            <br className="desktop-break" /> Rewrite with local AI, keeping your
            meaning at the heart.
          </p>
          <div className="intro-tags">
            <span>English → Germanic-root English</span>
            <span>Runs on your machine</span>
          </div>
        </section>

        {setupMessage && (
          <aside className="setup" aria-live="polite">
            <div>
              <strong>Get your local workspace ready</strong>
              <p>{setupMessage}</p>
              <small>
                Intensity 0 still works when the backend is running.
              </small>
            </div>
            <button
              type="button"
              onClick={() => void checkHealth()}
              disabled={checking}
            >
              {checking ? "Checking…" : "Check again ↻"}
            </button>
          </aside>
        )}

        <form onSubmit={submit}>
          <div className="workspace">
            <section className="text-panel input-panel">
              <div className="panel-heading">
                <label htmlFor="source">
                  <span className="step">01</span> Your words
                </label>
                <button
                  className="text-button"
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setText(sample);
                    clearResult();
                  }}
                >
                  Try an example ↗
                </button>
              </div>
              <textarea
                id="source"
                placeholder="Write or paste something here…"
                value={text}
                maxLength={5000}
                required
                disabled={loading}
                onChange={(event) => {
                  setText(event.target.value);
                  clearResult();
                }}
              />
              <div className="panel-footer">
                <span>Modern English</span>
                <span>{text.length.toLocaleString()} / 5,000 characters</span>
              </div>
            </section>
            <section className="text-panel output-panel" aria-busy={loading}>
              <div className="panel-heading">
                <h2>
                  <span className="step">02</span> Rooted anew
                </h2>
                <span className="output-badge">GERMANIC</span>
              </div>
              <div className="output" aria-live="polite">
                {loading ? (
                  <div className="empty-state">
                    <span className="spinner" />
                    <strong>Finding a new way to say it…</strong>
                    <p>
                      The first rewrite may take longer while the model loads.
                    </p>
                  </div>
                ) : output ? (
                  <p className="result">{output}</p>
                ) : (
                  <div className="empty-state">
                    <span className="root-symbol" aria-hidden="true">
                      ✳
                    </span>
                    <strong>A new take on your words</strong>
                    <p>
                      Your rewritten text will appear here.
                      <br />
                      Same thought. A different set of roots.
                    </p>
                  </div>
                )}
              </div>
              <div className="panel-footer">
                <span>
                  {output
                    ? resultIntensity === 0
                      ? "Original text · unchanged"
                      : `Rewritten at strength ${resultIntensity}`
                    : "Your meaning comes first"}
                </span>
                {output && (
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => void copyOutput()}
                  >
                    {copied ? "Copied ✓" : "Copy text ⧉"}
                  </button>
                )}
              </div>
            </section>
          </div>

          <div className="controls">
            <div className="language-control">
              <label htmlFor="language">Language</label>
              <select
                id="language"
                value={language}
                disabled={loading}
                onChange={(event) => {
                  setLanguage(event.target.value);
                  clearResult();
                }}
              >
                <option value="english">English</option>
              </select>
              <small>More languages, down the road.</small>
            </div>
            <div className="intensity-control">
              <div className="slider-heading">
                <label htmlFor="intensity">Rewriting strength</label>
                <span>
                  {strength} <b>{intensity}</b>
                  <span className="out-of"> / 100</span>
                </span>
              </div>
              <input
                id="intensity"
                type="range"
                min="0"
                max="100"
                value={intensity}
                disabled={loading}
                onChange={(event) => {
                  setIntensity(Number(event.target.value));
                  clearResult();
                }}
              />
              <div className="range-labels">
                <span>Keep it familiar</span>
                <span>Go back to the roots</span>
              </div>
            </div>
            <button
              className="generate"
              disabled={loading || !text.trim()}
              type="submit"
            >
              {loading
                ? "Rewriting…"
                : intensity === 0
                  ? "Keep original"
                  : "Rewrite text"}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <p className="strength-note">
            Strength guides how boldly vocabulary changes. It isn’t a percentage
            of Germanic words. At 0, your text stays exactly as written.
          </p>
        </form>

        <section className="about-strip" aria-label="How Lexi works">
          <div>
            <span>01 / THE IDEA</span>
            <h3>A little closer to the roots.</h3>
            <p>
              Favor words such as “help” over “assistance” and “begin” over
              “commence.”
            </p>
          </div>
          <div>
            <span>02 / THE APPROACH</span>
            <h3>Context over word swapping.</h3>
            <p>
              Local Qwen finds new wording, guided by meaning, grammar, and your
              chosen strength.
            </p>
          </div>
          <div>
            <span>03 / THE FINE PRINT</span>
            <h3>Explore, then read it through.</h3>
            <p>
              AI can shift meaning or choose the wrong roots. Etymologies are
              not independently verified.
            </p>
          </div>
        </section>
      </main>
      <footer>
        <span className="footer-brand">
          lexi <span>Small words. Deep roots.</span>
        </span>
        <span>
          LOCAL FIRST <span className="footer-dot">·</span> ENGLISH MVP
        </span>
      </footer>
    </div>
  );
}
