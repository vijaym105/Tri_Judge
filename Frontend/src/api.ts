const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const REQUEST_TIMEOUT_MS = 180_000;

export type Judge = {
  solution_1_score: number;
  solution_2_score: number;
  solution_1_reasoning: string;
  solution_2_reasoning: string;
};

export type GraphResult = {
  problem: string;
  solution_1: string;
  solution_2: string; 
  judge: Judge;
};

function isGraphResult(value: unknown): value is GraphResult {
  const r = value as GraphResult | null;
  return (
    !!r &&
    typeof r.solution_1 === "string" &&
    typeof r.solution_2 === "string" &&
    !!r.judge &&
    typeof r.judge.solution_1_score === "number" &&
    typeof r.judge.solution_2_score === "number"
  );
}

export async function invoke(input: string, signal?: AbortSignal): Promise<GraphResult> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let res: Response;
  try {
    res = await fetch(`${API_URL}/invoke`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input }),
      signal: combined,
    });
  } catch (err) {
    if (err instanceof DOMException && (err.name === "AbortError" || err.name === "TimeoutError")) {
      throw err;
    }
    throw new Error(`Can't reach the backend at ${API_URL}. Is it running?`);
  }

  const body = await res.json().catch(() => null);

  if (!res.ok || !body?.success) {
    throw new Error(body?.message ?? `The backend returned an error (${res.status}).`);
  }
  if (!isGraphResult(body.result)) {
    throw new Error("The backend replied, but the result was missing the solutions or scores.");
  }
  return body.result;
}
