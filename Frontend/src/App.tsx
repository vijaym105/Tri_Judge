import { useEffect, useRef, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { invoke, REQUEST_TIMEOUT_MS, type GraphResult } from "./api";

const EXAMPLES = [
  "Write a factorial function in JavaScript",
  "Explain the difference between a process and a thread",
  "Reverse a linked list in Python",
];

const MODELS = {
  one: { label: "Solution 1", model: "Groq · gpt-oss-120b" },
  two: { label: "Solution 2", model: "Cohere · command-a" },
};

function ScoreBar({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(10, score)) * 10;
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-sand"
      role="meter"
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={score}
      aria-label="Score out of 10"
    >
      <div className="h-full rounded-full bg-bark" style={{ width: `${pct}%` }} />
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard can be blocked; nothing useful to do */
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="rounded-md px-2 py-1 text-xs font-medium text-bark hover:bg-sand focus-visible:outline-2 focus-visible:outline-bark"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

type PanelProps = {
  label: string;
  model: string;
  text: string;
  score: number;
  reasoning: string;
  picked: boolean;
};

function Panel({ label, model, text, score, reasoning, picked }: PanelProps) {
  return (
    <section
      className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-tan bg-paper ${
        picked ? "ring-2 ring-bark" : ""
      }`}
    >
      <header className="border-b border-sand px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">{label}</h2>
            <p className="text-sm text-bark">{model}</p>
          </div>
          <p className="shrink-0 text-right leading-none">
            <span className="text-3xl font-semibold tabular-nums">{score}</span>
            <span className="text-sm text-bark"> / 10</span>
          </p>
        </div>
        <div className="mt-3">
          <ScoreBar score={score} />
        </div>
        <p className={`mt-2 text-xs font-semibold uppercase tracking-wide text-bark ${picked ? "" : "invisible"}`}>
          Judge's pick
        </p>
      </header>

      <div className="flex items-center justify-between px-5 pt-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-bark">Answer</h3>
        <CopyButton text={text} />
      </div>
      <div className="prose prose-sm prose-bark max-h-[34rem] max-w-none flex-1 overflow-y-auto px-5 pb-4 prose-code:before:content-none prose-code:after:content-none prose-pre:overflow-x-auto">
        <ReactMarkdown>{text}</ReactMarkdown>
      </div>

      <footer className="border-t border-sand bg-cream/60 px-5 py-4">
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-bark">Judge's reasoning</h3>
        <p className="text-sm leading-relaxed">{reasoning}</p>
      </footer>
    </section>
  );
}

function LoadingPanels({ elapsed }: { elapsed: number }) {
  return (
    <div className="mt-8" role="status" aria-live="polite">
      <p className="text-sm text-bark">
        Both models are answering, then Gemini scores them. <span className="tabular-nums">{elapsed}s</span> elapsed.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2" aria-hidden="true">
        {[0, 1].map((i) => (
          <div key={i} className="animate-pulse rounded-xl border border-tan bg-paper p-5">
            <div className="h-4 w-24 rounded bg-sand" />
            <div className="mt-2 h-3 w-36 rounded bg-sand" />
            <div className="mt-6 space-y-2">
              <div className="h-3 w-full rounded bg-sand" />
              <div className="h-3 w-5/6 rounded bg-sand" />
              <div className="h-3 w-2/3 rounded bg-sand" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GraphResult | null>(null);
  const controller = useRef<AbortController | null>(null);

  // Elapsed-seconds counter while a request is running.
  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  async function run(problem: string) {
    const text = problem.trim();
    if (!text || loading) return;

    controller.current = new AbortController();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      setResult(await invoke(text, controller.current.signal));
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        // cancelled by the user: no error to show
      } else if (err instanceof DOMException && err.name === "TimeoutError") {
        setError(`No response after ${REQUEST_TIMEOUT_MS / 1000} seconds. A model may be overloaded; try again.`);
      } else {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    run(input);
  }

  const j = result?.judge;
  const verdict = !j
    ? ""
    : j.solution_1_score === j.solution_2_score
      ? `Tie at ${j.solution_1_score} / 10`
      : j.solution_1_score > j.solution_2_score
        ? `Solution 1 wins, ${j.solution_1_score} to ${j.solution_2_score}`
        : `Solution 2 wins, ${j.solution_2_score} to ${j.solution_1_score}`;

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Tri Judge</h1>
          <p className="mt-1 text-bark">
            Ask a question. Two models answer it, and a third model scores both answers.
          </p>
        </header>

        <form onSubmit={onSubmit} className="mt-8 rounded-xl border border-tan bg-paper p-4">
          <label htmlFor="problem" className="mb-2 block text-sm font-medium">
            Your problem
          </label>
          <textarea
            id="problem"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") run(input);
            }}
            rows={4}
            disabled={loading}
            placeholder="Describe a coding problem or ask a question…"
            className="w-full resize-y rounded-lg border border-tan bg-cream/50 px-3 py-2 placeholder:text-tan focus:border-bark focus:outline-2 focus:outline-bark disabled:opacity-60"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                disabled={loading}
                onClick={() => setInput(ex)}
                className="rounded-full border border-tan px-3 py-1 text-xs text-bark hover:bg-sand disabled:opacity-50"
              >
                {ex}
              </button>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-end gap-3">
            <span className="hidden text-xs text-bark sm:inline">Ctrl/⌘ + Enter to run</span>
            {loading ? (
              <button
                key="cancel" /* distinct keys: otherwise React reuses this element as the submit button and the click re-submits the form */
                type="button"
                onClick={() => controller.current?.abort()}
                className="rounded-lg border border-bark px-4 py-2 text-sm font-medium text-bark hover:bg-sand"
              >
                Cancel
              </button>
            ) : (
              <button
                key="run"
                type="submit"
                disabled={!input.trim()}
                className="rounded-lg bg-bark px-5 py-2 text-sm font-medium text-cream hover:bg-ink disabled:cursor-not-allowed disabled:opacity-40"
              >
                Run
              </button>
            )}
          </div>
        </form>

        {loading && <LoadingPanels elapsed={elapsed} />}

        {error && (
          <div
            role="alert"
            className="mt-8 flex items-start justify-between gap-4 rounded-xl border border-bark bg-paper px-5 py-4"
          >
            <div>
              <p className="font-semibold">Something went wrong</p>
              <p className="mt-1 text-sm break-words">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => run(input)}
              className="shrink-0 rounded-lg bg-bark px-3 py-1.5 text-sm font-medium text-cream hover:bg-ink"
            >
              Try again
            </button>
          </div>
        )}

        {result && j && (
          <div className="mt-8">
            <div className="mb-4 rounded-xl bg-bark px-5 py-3 text-cream">
              <p className="text-xs font-semibold uppercase tracking-wide text-sand">Verdict</p>
              <p className="mt-0.5 font-semibold">{verdict}</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Panel
                {...MODELS.one}
                text={result.solution_1}
                score={j.solution_1_score}
                reasoning={j.solution_1_reasoning}
                picked={j.solution_1_score > j.solution_2_score}
              />
              <Panel
                {...MODELS.two}
                text={result.solution_2}
                score={j.solution_2_score}
                reasoning={j.solution_2_reasoning}
                picked={j.solution_2_score > j.solution_1_score}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
