const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export type Judge = {
  solution_1_score: number;
  solution_2_score: number;
  solution_1_reasoning: string;
  solution_2_reasoning: string;
};

export type GraphResult = {
  problem: string;
  solution_1: string; // Groq — openai/gpt-oss-120b
  solution_2: string; // Cohere — command-a-03-2025
  judge: Judge;
};

export async function invoke(input: string): Promise<GraphResult> {
  const res = await fetch(`${API_URL}/invoke`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input }),
  });
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const data = await res.json();
  return data.result as GraphResult;
}
