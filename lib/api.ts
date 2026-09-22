import type { RecognitionRules } from "./recognition";

export type Prediction = {
  text: string;
  khmer_text?: string;
  category?: string;
  confidence: number;
  model: string;
};

type Fetcher = typeof fetch;
export async function getRecognitionRules(
  baseUrl: string,
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<RecognitionRules> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/rules`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json()) as { data?: RecognitionRules; detail?: string };
  if (!response.ok) {
    throw new Error(payload.detail || "Recognition rules request failed");
  }
  if (!payload.data) throw new Error("Recognition rules response is invalid");
  return payload.data;
}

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

export type ActiveModelInfo = {
  model_version: string;
  labels: string[];
  num_classes: number;
  feature_dimension: number;
  frame_window: number;
  status: string;
  test_accuracy?: number | null;
  counts?: Record<string, { train: number; validation: number; test: number }>;
  calibration?: Record<string, unknown>;
};

export type MediaPredictionResult = Prediction & {
  processed_frames?: number;
};

export async function checkHealth(baseUrl: string, fetcher: Fetcher = fetch): Promise<boolean> {
  try {
    const res = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}

export async function getActiveModel(
  baseUrl: string,
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<ActiveModelInfo> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/models/active`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json()) as { success?: boolean; data?: ActiveModelInfo; detail?: string };
  if (!response.ok) {
    throw new Error(payload.detail || "Active model request failed");
  }
  if (!payload.data) throw new Error("Active model response is invalid");
  return payload.data;
}

export async function predictMediaFile(
  baseUrl: string,
  file: File,
  type: "image" | "video",
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<MediaPredictionResult> {
  const formData = new FormData();
  formData.append("file", file);
  const endpoint = type === "image" ? "/api/v1/predictions/image" : "/api/v1/predictions/video";
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}${endpoint}`, {
    method: "POST",
    headers,
    body: formData,
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: {
      text: string;
      khmer_text?: string;
      category?: string;
      confidence: number;
      model: string;
      processed_frames?: number;
    };
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || `${type} prediction failed`);
  }
  if (!payload.data) throw new Error(`${type} prediction response is invalid`);

  return {
    text: payload.data.text,
    khmer_text: payload.data.khmer_text || "",
    category: payload.data.category || "",
    confidence: payload.data.confidence,
    model: payload.data.model || "signmate-v1",
    processed_frames: payload.data.processed_frames,
  };
}
