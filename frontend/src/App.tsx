import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { getHealth, rewrite, type Health } from "./api";

const sample = "The patients at the hospital are numerous.";

type IconName = "spark" | "arrow" | "copy" | "check" | "book" | "refresh";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, string> = {
    spark: "M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    copy: "M9 9h11v11H9V9Zm6-4H4v11",
    check: "m5 12 4 4L19 6",
    book: "M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1m0-14c3-2 6-2 9-1v14c-3-1-6-1-9 1V6Z",
    refresh:
      "M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5",
  };
  return (
    <svg
      className="icon"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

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
      <a className="skip-link" href="#studio">
        Skip to rewriting studio
      </a>
      <header className="topbar">
        <a className="brand" href="/" aria-label="Lexi home">
          <span className="brand-mark">
            <Icon name="book" />
          </span>
          lexi<span className="version">LANGUAGE STUDIO</span>
        </a>
        <nav aria-label="Main navigation">
          <a className="nav-active" href="#studio">
            Studio
          </a>
          <a href="#about">The idea</a>
        </nav>
        <div
          className={`connection ${health?.inference.ready && !healthError ? "ready" : ""}`}
          role="status"
        >
          <span className="status-dot" />
          {checking
            ? "Checking connection"
            : health?.inference.ready && !healthError
              ? "Local AI connected"
              : "Local AI offline"}
        </div>
      </header>

      <main>
        <section className="intro" aria-labelledby="hero-title">
          <div className="intro-copy">
            <div className="eyebrow">
              <span /> A LINGUISTIC EXPLORATION STUDIO
            </div>
            <h1 id="hero-title">
              Every word
              <br />
              <span>has a history.</span>
            </h1>
            <p>
              Explore how word origins shape expression. Experiment with
              vocabulary preferences and discover the traces of language contact
              in everyday English.
            </p>
            <div className="intro-tags">
              <span>
                <Icon name="spark" /> Etymology-aware rewriting
              </span>
              <span>
                <span className="tag-dot" /> Powered by local AI
              </span>
            </div>
          </div>
          <aside
            className="history-card"
            aria-label="Language and cultural exchange"
          >
            <div className="history-visual" aria-hidden="true">
              <svg
                className="connection-lines"
                viewBox="0 0 360 160"
                fill="none"
              >
                <path d="M30 80C100 80 95 34 180 34S250 80 330 80M30 80C100 80 95 126 180 126S250 80 330 80" />
                <path d="M30 80h300" />
              </svg>
              <span className="history-node node-contact">contact</span>
              <span className="history-node node-borrowing">borrowing</span>
              <span className="history-node node-change">change</span>
              <span className="history-node node-expression">expression</span>
            </div>
            <span className="micro-label">LANGUAGES IN CONVERSATION</span>
            <h2>Shaped by exchange.</h2>
            <p>
              Words travel with people and ideas. Borrowing is part of what
              makes language rich.
            </p>
          </aside>
        </section>

        <form
          id="studio"
          className="studio"
          onSubmit={submit}
          aria-labelledby="studio-title"
        >
          <div className="studio-heading">
            <div>
              <span className="micro-label">THE WORKSPACE</span>
              <h2 id="studio-title">A different way to say it.</h2>
            </div>
            <span className="studio-version">
              ENGLISH EXPERIMENT <span>01</span>
            </span>
          </div>

          {setupMessage && (
            <aside className="setup" aria-live="polite">
              <div className="setup-content">
                <span className="setup-indicator" />
                <div>
                  <strong>
                    {healthError
                      ? "Your studio is waiting for the backend."
                      : "Connect your local model to start exploring."}
                  </strong>
                  <details>
                    <summary>View setup instructions</summary>
                    <p>{setupMessage}</p>
                    <small>
                      With the backend running, strength 0 works without a
                      model.
                    </small>
                  </details>
                </div>
              </div>
              <button
                className="secondary-button"
                type="button"
                onClick={() => void checkHealth()}
                disabled={checking}
              >
                <Icon name="refresh" />
                {checking ? "Checking…" : "Check connection"}
              </button>
            </aside>
          )}

          <div className="controls">
            <div className="language-control">
              <label htmlFor="language">Input language</label>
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
            </div>
            <div className="preference-control">
              <span className="control-label">Vocabulary preference</span>
              <span className="preference-value">
                <span className="preference-dot" /> Germanic-origin words
              </span>
            </div>
            <div className="intensity-control">
              <div className="slider-heading">
                <label htmlFor="intensity">Rewriting strength</label>
                <span>
                  {strength}{" "}
                  <b>
                    {intensity}
                    <span className="out-of"> / 100</span>
                  </b>
                </span>
              </div>
              <input
                id="intensity"
                type="range"
                min="0"
                max="100"
                value={intensity}
                disabled={loading}
                aria-describedby="strength-note"
                aria-valuetext={`${intensity} out of 100, ${strength.toLowerCase()}`}
                style={{ "--range-progress": `${intensity}%` } as CSSProperties}
                onChange={(event) => {
                  setIntensity(Number(event.target.value));
                  clearResult();
                }}
              />
              <div className="range-labels">
                <span>Fewer changes</span>
                <span>More changes</span>
              </div>
            </div>
          </div>

          <div className="workspace">
            <section className="text-panel input-panel">
              <div className="panel-heading">
                <label htmlFor="source">
                  <span className="step">01</span> Original text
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
                  Try an example
                  <Icon name="arrow" />
                </button>
              </div>
              <textarea
                id="source"
                placeholder="A sentence. A thought. Something to explore…"
                value={text}
                maxLength={5000}
                required
                disabled={loading}
                aria-describedby="input-hint"
                onChange={(event) => {
                  setText(event.target.value);
                  clearResult();
                }}
              />
              <div className="panel-footer">
                <span id="input-hint">Write or paste your English text</span>
                <span>{text.length.toLocaleString()} / 5,000</span>
              </div>
            </section>
            <section
              className="text-panel output-panel"
              aria-busy={loading}
              aria-labelledby="output-title"
            >
              <div className="panel-heading">
                <h3 id="output-title">
                  <span className="step">02</span> Rewritten text
                </h3>
                <span className="output-badge">
                  <Icon name="spark" />
                  {output && resultIntensity === 0 ? "UNCHANGED" : "AI REWRITE"}
                </span>
              </div>
              <div className="output" aria-live="polite" aria-atomic="true">
                {loading ? (
                  <div className="empty-state">
                    <span className="spinner" />
                    <strong>Exploring new wording…</strong>
                    <p>
                      The first rewrite can take a little longer
                      <br />
                      while your local model loads.
                    </p>
                  </div>
                ) : output ? (
                  <p className="result">{output}</p>
                ) : (
                  <div className="empty-state">
                    <span className="empty-icon">
                      <Icon name="spark" />
                    </span>
                    <strong>Another expression. A new perspective.</strong>
                    <p>
                      Your rewrite will appear here.
                      <br />
                      Compare the wording and see what changes.
                    </p>
                  </div>
                )}
              </div>
              <div className="panel-footer">
                <span>
                  {output
                    ? resultIntensity === 0
                      ? "Original text · unchanged"
                      : `Generated at strength ${resultIntensity}`
                    : "Ready for your first experiment"}
                </span>
                {output && (
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => void copyOutput()}
                  >
                    <Icon name={copied ? "check" : "copy"} />
                    {copied ? "Copied" : "Copy text"}
                  </button>
                )}
              </div>
            </section>
          </div>

          <div className="action-row">
            <p id="strength-note" className="strength-note">
              Strength guides how much wording changes, not a percentage of word
              origins.
              <br />
              <span>At 0, your text stays exactly as written.</span>
            </p>
            <button
              className="generate"
              disabled={loading || !text.trim()}
              type="submit"
            >
              <Icon name="spark" />
              {loading
                ? "Rewriting…"
                : intensity === 0
                  ? "Keep original text"
                  : "Explore a rewrite"}
              <Icon name="arrow" />
            </button>
          </div>
          {error && (
            <div className="error" role="alert">
              {error}
            </div>
          )}
          <div className="studio-footnote">
            <span className="footnote-mark">i</span>
            <p>
              This experiment favors Germanic-origin vocabulary. It explores one
              influence on English; borrowed words are equally part of the
              language.
            </p>
          </div>
        </form>

        <section
          id="about"
          className="about-strip"
          aria-label="About the exploration"
        >
          <article>
            <span className="micro-label">01 / DISCOVER</span>
            <h3>Language carries connections.</h3>
            <p>
              Contact between cultures and civilizations shapes the words we
              share. Explore vocabulary as a record of that exchange.
            </p>
          </article>
          <article>
            <span className="micro-label">02 / EXPERIMENT</span>
            <h3>Change the lens, keep the thought.</h3>
            <p>
              Adjust rewriting strength to see how expression shifts. Lexi asks
              local AI to preserve your meaning and grammar.
            </p>
          </article>
          <article>
            <span className="micro-label">03 / REFLECT</span>
            <h3>Stay curious. Read critically.</h3>
            <p>
              AI can misread meaning or word origins. Review each rewrite;
              etymologies are not independently verified.
            </p>
          </article>
        </section>
      </main>
      <footer>
        <span className="footer-brand">
          lexi<span>A space for linguistic curiosity.</span>
        </span>
        <span className="footer-meta">
          LOCAL AI<span className="footer-dot">/</span>ENGLISH MVP
        </span>
      </footer>
    </div>
  );
}
