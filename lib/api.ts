export type Prediction = {
  text: string;
  khmer_text?: string;
  category?: string;
  confidence: number;
  model: string;
};

type Fetcher = typeof fetch;

export async function predictLandmarks(
  baseUrl: string,
  landmarks: number[][][],
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<Prediction> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predict`, {
    method: "POST",
    headers,
    body: JSON.stringify({ landmarks }),
  });

  const payload = (await response.json()) as Prediction | { detail?: string };
  if (!response.ok) {
    throw new Error("detail" in payload && payload.detail ? payload.detail : "Prediction request failed");
  }

  return payload as Prediction;
}
