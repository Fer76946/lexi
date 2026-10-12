export interface Health {
  status: string;
  model: string;
  inference: { ready: boolean; message: string };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`/api${path}`, options);
    const data = await response.json();
    if (!response.ok) {
      const detail = data.detail;
      const message =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map((item: { msg: string }) => item.msg).join(" ")
            : "Something went wrong. Please try again.";
      throw new Error(message);
    }
    return data as T;
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error(
        "Cannot reach the Lexi backend. Start it with: python -m uvicorn lexi.api:app --host 127.0.0.1 --port 8000",
      );
    }
    throw error;
  }
}

export const getHealth = () => request<Health>("/health");
export const rewrite = (text: string, language: string, intensity: number) =>
  request<{ rewritten_text: string }>("/rewrite", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, language, intensity }),
  });
