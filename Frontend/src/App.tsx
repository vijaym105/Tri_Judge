import { useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { invoke, type GraphResult } from "./api";

type PanelProps = {
  label: string;
  model: string;
  text: string;
  score: number;
  reasoning: string;
  winner: boolean;
};

function Panel({ label, model, text, score, reasoning, winner }: PanelProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-neutral-200 bg-white">
      <header className="flex items-baseline justify-between border-b border-neutral-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{label}</h2>
          <p className="text-xs text-neutral-500">{model}</p>
        </div>
        <p className="text-right">
          <span className="text-2xl font-semibold tabular-nums">{score}</span>
          <span className="text-sm text-neutral-500"> / 10</span>
          {winner && <span className="ml-2 text-xs font-medium text-emerald-700">Higher score</span>}
        </p>
      </header>

      <div className="prose prose-sm prose-neutral max-w-none flex-1 px-4 py-4 prose-pre:overflow-x-auto">
        <ReactMarkdown>{text}</ReactMarkdown>
      </div>

      <footer className="border-t border-neutral-200 bg-neutral-50 px-4 py-3">
        <h3 className="mb-1 text-xs font-medium uppercase tracking-wide text-neutral-500">
          Judge's reasoning
        </h3>
        <p className="text-sm leading-relaxed text-neutral-700">{reasoning}</p>
      </footer>
    </section>
  );
}

export default function App() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<GraphResult | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await invoke(input.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  const j = result?.judge;

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <main className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-xl font-semibold">Model Judge</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Send a problem to two models, then have Gemini score both answers.
        </p>

        <form onSubmit={onSubmit} className="mt-6">
          <label htmlFor="problem" className="sr-only">
            Problem
          </label>
          <textarea
            id="problem"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") onSubmit(e);
            }}
            rows={4}
            placeholder="e.g. Write a factorial function in JavaScript"
            className="w-full resize-y rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-xs text-neutral-500">Ctrl/⌘ + Enter to submit</span>
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Running…" : "Run"}
            </button>
          </div>
        </form>

        {loading && (
          <p className="mt-8 text-sm text-neutral-600" role="status">
            Waiting for both models and the judge. This can take a little while.
          </p>
        )}

        {error && (
          <p className="mt-8 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}. Check that the backend is running and reachable.
          </p>
        )}

        {result && j && (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Panel
              label="Solution 1"
              model="Groq · gpt-oss-120b"
              text={result.solution_1}
              score={j.solution_1_score}
              reasoning={j.solution_1_reasoning}
              winner={j.solution_1_score > j.solution_2_score}
            />
            <Panel
              label="Solution 2"
              model="Cohere · command-a"
              text={result.solution_2}
              score={j.solution_2_score}
              reasoning={j.solution_2_reasoning}
              winner={j.solution_2_score > j.solution_1_score}
            />
          </div>
        )}
      </main>
    </div>
  );
}
