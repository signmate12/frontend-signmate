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

export type ModelTestCandidate = {
  label: string;
  text: string;
  khmer_text: string;
  confidence: number;
};

export type ModelTestResult = {
  success: boolean;
  text: string;
  khmer_text: string;
  category: string;
  confidence: number;
  model: string;
  top_candidates: ModelTestCandidate[];
  latency_ms: number;
};

export async function testModelPrediction(
  baseUrl: string,
  landmarks: number[][][],
  token?: string,
  modelVersion?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelTestResult> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/test`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      landmarks,
      model_version: modelVersion || null,
    }),
  });

  const payload = (await response.json()) as ModelTestResult | { detail?: string };
  if (!response.ok) {
    throw new Error("detail" in payload && payload.detail ? payload.detail : "Model test prediction request failed");
  }

  return payload as ModelTestResult;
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

export type SentencePredictionResult = {
  phrase_id: string | null;
  text: string;
  khmer_text: string;
  sentence?: string;
  khmer_sentence?: string;
  supported: boolean;
  confidence: number;
  model: string;
  processed_frames: number;
};

export async function predictSentenceVideo(
  baseUrl: string,
  file: File,
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<SentencePredictionResult> {
  const formData = new FormData();
  formData.append("file", file);
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/sentence`, {
    method: "POST",
    headers,
    body: formData,
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: SentencePredictionResult;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Sentence video prediction failed");
  }
  if (!payload.data) throw new Error("Sentence prediction response is invalid");

  return payload.data;
}

export type SentenceSmoothResult = {
  english_sentence: string;
  khmer_sentence: string;
  token_count: number;
};

export async function smoothSentenceTokens(
  baseUrl: string,
  words: string[],
  khmerWords: string[] = [],
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<SentenceSmoothResult> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/sentence/smooth`, {
    method: "POST",
    headers,
    body: JSON.stringify({ words, khmer_words: khmerWords }),
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: SentenceSmoothResult;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Sentence smoothing failed");
  }
  if (!payload.data) throw new Error("Sentence smoothing response is invalid");

  return payload.data;
}

export type SignPhraseOption = {
  phrase_id: string;
  text_en: string;
  text_kh: string;
  clip_url: string;
};

export async function getSignPhrases(
  baseUrl: string,
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<SignPhraseOption[]> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/signs/phrases`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: SignPhraseOption[];
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Failed to retrieve sign phrases");
  }
  return payload.data || [];
}

export type SignPlaylistItem = {
  phrase_id: string;
  text_en: string;
  text_kh: string;
  clip_url: string;
  order: number;
};

export type SignRenderResult = {
  phrase_id: string | null;
  text: string;
  khmer_text: string;
  supported: boolean;
  clip_url: string | null;
  segments?: SignPlaylistItem[];
  playlist?: SignPlaylistItem[];
  unmatched_tokens?: string[];
  unsupported_text?: string | null;
  is_sentence?: boolean;
};

export async function renderSignPhrase(
  baseUrl: string,
  text: string,
  language: "en" | "kh",
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<SignRenderResult> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/signs/render`, {
    method: "POST",
    headers,
    body: JSON.stringify({ text, language }),
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: SignRenderResult;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Failed to render sign phrase");
  }
  if (!payload.data) throw new Error("Sign render response is invalid");

  return payload.data;
}

export function getSignClipUrl(baseUrl: string, phraseId: string): string {
  return `${baseUrl.replace(/\/$/, "")}/api/v1/signs/clips/${encodeURIComponent(phraseId)}`;
}

export async function uploadSignPhraseClip(
  baseUrl: string,
  data: {
    file: File | Blob;
    fileName?: string;
    phrase_id: string;
    text_en: string;
    text_kh: string;
  },
  fetcher: Fetcher = fetch,
  accessToken?: string,
): Promise<SignPhraseOption> {
  const formData = new FormData();
  formData.append(
    "file",
    data.file,
    data.fileName || (data.file instanceof File ? data.file.name : `${data.phrase_id}.mp4`),
  );
  formData.append("phrase_id", data.phrase_id.trim().toLowerCase());
  formData.append("text_en", data.text_en.trim());
  formData.append("text_kh", data.text_kh.trim());

  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/admin/signs/clips`, {
    method: "POST",
    headers,
    body: formData,
  });

  const payload = (await response.json()) as SignPhraseOption & { detail?: string };
  if (!response.ok) {
    throw new Error(payload.detail || "Failed to upload sign demonstration clip");
  }
  return payload;
}

export type HistoryEntry = {
  id: string;
  kind: "sign_result" | "sentence";
  text: string;
  khmer_text: string | null;
  category: string | null;
  confidence: number | null;
  model: string | null;
  created_at: string;
};

export type HistoryListResponse = {
  items: HistoryEntry[];
  total: number;
  limit: number;
  offset: number;
};

export async function getPredictionHistory(
  baseUrl: string,
  limit: number = 20,
  offset: number = 0,
  accessToken?: string,
  fetcher: Fetcher = fetch,
): Promise<HistoryListResponse> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const query = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/history?${query.toString()}`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json()) as {
    data?: HistoryListResponse;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Failed to retrieve prediction history");
  }
  if (!payload.data) {
    throw new Error("Prediction history response is invalid");
  }

  return payload.data;
}

export async function savePredictionHistory(
  baseUrl: string,
  entry: {
    kind: "sign_result" | "sentence";
    text: string;
    khmer_text?: string | null;
    category?: string | null;
    confidence?: number | null;
    model?: string | null;
  },
  accessToken?: string,
  fetcher: Fetcher = fetch,
): Promise<HistoryEntry> {
  const headers: HeadersInit = { "Content-Type": "application/json" };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/history`, {
    method: "POST",
    headers,
    body: JSON.stringify(entry),
  });

  const payload = (await response.json()) as {
    data?: HistoryEntry;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Failed to save prediction history");
  }
  if (!payload.data) {
    throw new Error("Save history response is invalid");
  }

  return payload.data;
}

export async function deletePredictionHistory(
  baseUrl: string,
  historyId: string,
  accessToken?: string,
  fetcher: Fetcher = fetch,
): Promise<boolean> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/history/${encodeURIComponent(historyId)}`, {
    method: "DELETE",
    headers,
  });

  if (!response.ok) {
    let detail = "Failed to delete prediction history entry";
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  return true;
}

export async function reloadActiveModel(
  baseUrl: string,
  accessToken?: string,
  fetcher: Fetcher = fetch,
): Promise<ActiveModelInfo> {
  const headers: HeadersInit = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/reload`, {
    method: "POST",
    headers,
  });

  const payload = (await response.json()) as {
    success?: boolean;
    data?: ActiveModelInfo;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || "Failed to reload active model");
  }
  if (!payload.data) {
    throw new Error("Reload active model response is invalid");
  }

  return payload.data;
}

export type ResearcherApplicationInfo = {
  status: "PENDING" | "APPROVED" | "REVOKED";
  organization?: string;
  reason?: string;
  applied_at?: string;
  reviewed_at?: string;
};

export type AdminUser = {
  id: string;
  username: string | null;
  email: string | null;
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  roles: string[];
  enabled: boolean;
  emailVerified: boolean;
  accountStatus: "ACTIVE" | "DISABLED" | "SUSPENDED";
  createdAt: string | null;
  researcherApplication?: ResearcherApplicationInfo | null;
  publicUsername?: string | null;
  phoneNumber?: string | null;
  organization?: string | null;
  preferredLanguage?: string | null;
  profilePreferences?: Record<string, unknown> | null;
  imageUrl?: string | null;
  suspensionReason?: string | null;
};

export type AdminUserPage = {
  items: AdminUser[];
  page: number;
  limit: number;
  total: number;
};

export type AdminUserQueryOptions = {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
};

export async function getAdminUsers(
  baseUrl: string,
  options: AdminUserQueryOptions = {},
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<AdminUserPage> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  params.set("page", String(options.page ?? 1));
  params.set("limit", String(options.limit ?? 20));
  if (options.search?.trim()) params.set("search", options.search.trim());
  if (options.role?.trim()) params.set("role", options.role.trim());

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/users?${params.toString()}`,
    { method: "GET", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: AdminUserPage;
    detail?: string;
    message?: string;
  } & Partial<AdminUserPage>;

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || `Failed to fetch users (HTTP ${response.status})`);
  }

  const data = (payload.data ?? payload) as AdminUserPage;
  return {
    items: data.items ?? [],
    page: data.page ?? 1,
    limit: data.limit ?? 20,
    total: data.total ?? (data.items ?? []).length,
  };
}

export async function toggleUserResearcherRole(
  baseUrl: string,
  userId: string,
  enabled: boolean,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<{ user: AdminUser; action: string }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/users/${encodeURIComponent(userId)}/researcher`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ enabled }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { user: AdminUser; action: string };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to update researcher role");
  }

  return payload.data ?? { user: { id: userId } as AdminUser, action: enabled ? "researcher_granted" : "researcher_revoked" };
}

export async function toggleUserAccountStatus(
  baseUrl: string,
  userId: string,
  enabled: boolean,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<{ user: AdminUser; action: string }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ enabled }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { user: AdminUser; action: string };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to update account status");
  }

  return payload.data ?? { user: { id: userId, enabled } as AdminUser, action: enabled ? "account_enabled" : "account_disabled" };
}

export async function suspendUserAccount(
  baseUrl: string,
  userId: string,
  durationSeconds: number | null,
  token: string,
  reason?: string | null,
  fetcher: Fetcher = fetch,
): Promise<{ user: AdminUser; action: string }> {
  const bodyPayload: Record<string, unknown> = {
    status: "SUSPENDED",
  };
  if (durationSeconds) bodyPayload.duration_seconds = durationSeconds;
  if (reason && reason.trim()) bodyPayload.reason = reason.trim();

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/users/${encodeURIComponent(userId)}/status`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bodyPayload),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { user: AdminUser; action: string };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to suspend account");
  }

  return payload.data ?? { user: { id: userId, enabled: false } as AdminUser, action: "account_suspended" };
}

export async function sendUserEmailAction(
  baseUrl: string,
  userId: string,
  action: "VERIFY_EMAIL" | "UPDATE_PASSWORD",
  token: string,
  fetcher: Fetcher = fetch,
): Promise<{ userUuid: string; actions: string[] }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/users/${encodeURIComponent(userId)}/email-actions`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ actions: [action] }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { userUuid: string; actions: string[] };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to send email action");
  }

  return payload.data ?? { userUuid: userId, actions: [action] };
}

export type ModelVersionItem = {
  version: string;
  status: "active" | "inactive";
  is_previous?: boolean;
  source: string;
  num_classes: number;
  test_accuracy: number | null;
};

export async function listModelVersions(
  baseUrl: string,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelVersionItem[]> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/admin/models`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelVersionItem[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to list model versions");
  }

  return payload.data ?? [];
}

export async function uploadModelVersion(
  baseUrl: string,
  token: string,
  version: string,
  modelFile: File,
  metrics?: Record<string, unknown>,
  fetcher: Fetcher = fetch,
): Promise<ModelVersionItem> {
  const body = new FormData();
  body.set("version", version);
  body.set("model_file", modelFile);
  if (metrics) {
    body.set("metrics", JSON.stringify(metrics));
  }

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelVersionItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to upload model version");
  }

  if (!payload.data) {
    throw new Error("Invalid model upload response");
  }

  return payload.data;
}

export async function setActiveModelVersion(
  baseUrl: string,
  token: string,
  version: string,
  active: boolean = true,
  fetcher: Fetcher = fetch,
): Promise<ModelVersionItem> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/${encodeURIComponent(version)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ active }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelVersionItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to update model version status");
  }

  if (!payload.data) {
    throw new Error("Invalid model version status response");
  }

  return payload.data;
}

export async function deleteModelVersion(
  baseUrl: string,
  token: string,
  version: string,
  fetcher: Fetcher = fetch,
): Promise<{ version: string; deleted: boolean }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/${encodeURIComponent(version)}`,
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { version: string; deleted: boolean };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to delete model version");
  }

  if (!payload.data) {
    throw new Error("Invalid model delete response");
  }

  return payload.data;
}

export async function rollbackModelVersion(
  baseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<{ data: ModelVersionItem; message: string }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/rollback`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelVersionItem;
    message?: string;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to rollback model version");
  }

  if (!payload.data) {
    throw new Error("Invalid model rollback response");
  }

  return {
    data: payload.data,
    message: payload.message || `Successfully rolled back to model ${payload.data.version}`,
  };
}

export type ModelReleaseEvent = {
  id: string;
  release_id: string;
  event_type: "activated" | "superseded" | "rolled_back" | "retired";
  actor_id?: string | null;
  reason?: string | null;
  details?: Record<string, unknown> | null;
  created_at: string;
};

export type ModelReleaseItem = {
  id: string;
  model_version: string;
  state: "active" | "superseded" | "rolled_back" | "retired";
  source: string;
  artifact_path?: string | null;
  artifact_sha256?: string | null;
  metrics?: Record<string, unknown> | null;
  num_classes?: number | null;
  test_accuracy?: number | null;
  events_count: number;
  activated_at?: string | null;
  retired_at?: string | null;
  retirement_reason?: string | null;
  created_at: string;
  events?: ModelReleaseEvent[];
};

export type ModelRetireRequest = {
  reason: string;
};

export async function listModelReleases(
  baseUrl: string,
  token?: string,
  state?: string,
  limit: number = 100,
  offset: number = 0,
  fetcher: Fetcher = fetch,
): Promise<ModelReleaseItem[]> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  if (state) params.set("state", state);
  params.set("limit", String(limit));
  params.set("offset", String(offset));

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/releases?${params.toString()}`,
    { method: "GET", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelReleaseItem[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to list model releases");
  }

  return payload.data ?? [];
}

export async function getModelRelease(
  baseUrl: string,
  releaseId: string,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelReleaseItem> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/releases/${encodeURIComponent(releaseId)}`,
    { method: "GET", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelReleaseItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to get model release");
  }

  if (!payload.data) {
    throw new Error("Invalid model release response");
  }

  return payload.data;
}

export async function retireModelRelease(
  baseUrl: string,
  token: string,
  releaseId: string,
  request: ModelRetireRequest,
  fetcher: Fetcher = fetch,
): Promise<{ data: ModelReleaseItem; message: string }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/releases/${encodeURIComponent(releaseId)}/retire`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(request),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelReleaseItem;
    message?: string;
    detail?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to retire model release");
  }

  if (!payload.data) {
    throw new Error("Invalid model retirement response");
  }

  return {
    data: payload.data,
    message: payload.message || `Model release '${payload.data.model_version}' successfully retired`,
  };
}

export async function getModelReleaseEvents(
  baseUrl: string,
  releaseId: string,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelReleaseEvent[]> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/releases/${encodeURIComponent(releaseId)}/events`,
    { method: "GET", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelReleaseEvent[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to get model release events");
  }

  return payload.data ?? [];
}

export type ResearcherApplicationParams = {
  organization?: string;
  reason: string;
};

export async function submitResearcherApplication(
  baseUrl: string,
  token: string,
  params: ResearcherApplicationParams,
  fetcher: Fetcher = fetch,
): Promise<ResearcherApplicationInfo> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/me/apply-researcher`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(params),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ResearcherApplicationInfo;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to submit researcher application");
  }

  return payload.data ?? { status: "PENDING", ...params };
}

export type TrainingJobItem = {
  id: string;
  state: "queued" | "running" | "succeeded" | "failed" | "cancelled";
  current_stage?: string | null;
  current_message?: string | null;
  progress_percent?: number | null;
  dataset_version_id?: string | null;
  model_version?: string | null;
  dataset_title?: string | null;
  metrics?: Record<string, unknown> | null;
  error?: string | null;
  error_summary?: string | null;
  created_at?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  parameters?: Record<string, unknown>;
};

export async function listTrainingJobs(
  baseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem[]> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to list training jobs");
  }

  return payload.data ?? [];
}

export type TrainingJobCreatePayload = {
  dataset_version_id?: string;
  dataset_version_ids?: string[];
  train_all?: boolean;
  model_version: string;
};

export type EligibleTrainingDatasetItem = {
  id: string;
  title: string;
  sample_count: number;
  label_set?: string;
  state?: string;
  validation_status?: string;
  review_status?: string;
};

export type EligibleTrainingDatasetsResponse = {
  items: EligibleTrainingDatasetItem[];
  total_datasets: number;
  total_samples: number;
};

export async function createTrainingJob(
  baseUrl: string,
  token: string,
  body: TrainingJobCreatePayload,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to create training job");
  }

  if (!payload.data) {
    throw new Error("Invalid training job creation response");
  }

  return payload.data;
}

export async function getTrainingJob(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs/${encodeURIComponent(jobId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch training job details");
  }

  if (!payload.data) {
    throw new Error("Invalid training job response");
  }

  return payload.data;
}

export async function cancelTrainingJob(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs/${encodeURIComponent(jobId)}/cancel`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to cancel training job");
  }

  if (!payload.data) {
    throw new Error("Invalid training job cancellation response");
  }

  return payload.data;
}

export type QualityGateCheck = {
  name: string;
  passed: boolean;
  threshold?: number;
  observed?: number | string | boolean | null;
};

export type EvaluationMatrixPerClass = {
  precision: number;
  recall: number;
  f1: number;
  support: number;
};

export type FineTuningEpochPoint = {
  epoch: number;
  train_loss: number;
  val_accuracy: number;
  val_macro_f1: number;
  val_mae: number;
  lr: number;
};

export type FineTuningSummary = {
  enabled: boolean;
  optimizer?: string;
  epochs?: number;
  best_epoch?: number;
  learning_rate?: number;
  temperature?: number;
  l2_anchor?: number;
  baseline_val_accuracy?: number | null;
  tuned_val_accuracy?: number | null;
  baseline_val_macro_f1?: number | null;
  tuned_val_macro_f1?: number | null;
  baseline_val_mae?: number | null;
  tuned_val_mae?: number | null;
  history?: FineTuningEpochPoint[];
};

export type EvaluationMatrix = {
  accuracy?: number | null;
  top_3_accuracy?: number | null;
  mae?: number | null;
  mse?: number | null;
  rmse?: number | null;
  macro_precision?: number | null;
  macro_recall?: number | null;
  macro_f1?: number | null;
  mean_true_class_distance?: number | null;
  mean_margin?: number | null;
  evaluated_samples?: number | null;
  per_class?: Record<string, EvaluationMatrixPerClass>;
  confusion_matrix?: {
    labels: string[];
    matrix: number[][];
  } | null;
  split_summary?: {
    train: number;
    test: number;
    validation: number;
    target_ratios?: { train: number; test: number; validation: number };
  } | null;
  fine_tuning?: FineTuningSummary | null;
};

export type TrainingJobEvaluation = {
  job_id: string;
  model_version: string;
  dataset_title?: string;
  metrics: Record<string, unknown>;
  evaluation_matrix?: EvaluationMatrix | null;
  quality_gate: {
    passed: boolean;
    status: "passed" | "failed";
    checks: QualityGateCheck[];
  };
  completed_at?: string;
};

export async function getTrainingJobEvaluation(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobEvaluation> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs/${encodeURIComponent(jobId)}/evaluation`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobEvaluation;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch training evaluation");
  }

  if (!payload.data) {
    throw new Error("Invalid training evaluation response");
  }

  return payload.data;
}

export type TrainingJobEvent = {
  id: string;
  job_id: string;
  sequence: number;
  stage: string;
  message: string;
  details?: Record<string, unknown> | null;
  created_at: string;
};

export async function getTrainingJobEvents(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobEvent[]> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/jobs/${encodeURIComponent(jobId)}/events`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobEvent[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch training job events");
  }

  return payload.data ?? [];
}

export async function submitResearcherTrainingJob(
  baseUrl: string,
  token: string,
  body: TrainingJobCreatePayload,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/jobs`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to submit training job");
  }

  if (!payload.data) {
    throw new Error("Invalid training job submission response");
  }

  return payload.data;
}

export async function listResearcherTrainingJobs(
  baseUrl: string,
  token: string,
  limit?: number,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem[]> {
  const query = limit ? `?limit=${encodeURIComponent(String(limit))}` : "";
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/jobs${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to list training jobs");
  }

  return payload.data ?? [];
}

export async function getEligibleTrainingDatasets(
  baseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<EligibleTrainingDatasetsResponse> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/eligible-datasets`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: EligibleTrainingDatasetsResponse;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch eligible training datasets");
  }

  return payload.data ?? { items: [], total_datasets: 0, total_samples: 0 };
}

export async function getResearcherTrainingJob(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobItem> {
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/jobs/${encodeURIComponent(jobId)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch training job details");
  }

  if (!payload.data) {
    throw new Error("Invalid training job response");
  }

  return payload.data;
}

export async function getResearcherTrainingJobEvents(
  baseUrl: string,
  token: string,
  jobId: string,
  fetcher: Fetcher = fetch,
): Promise<TrainingJobEvent[]> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/jobs/${encodeURIComponent(jobId)}/events`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: TrainingJobEvent[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch training job events");
  }

  return payload.data ?? [];
}

export type ModelCandidate = {
  id: string;
  model_version?: string | null;
  candidate_status: "pending_approval" | "approved" | "rejected";
  artifact_path?: string | null;
  artifact_sha256?: string | null;
  metrics?: Record<string, unknown>;
  parameters?: Record<string, unknown>;
  dataset_version_id?: string | null;
  dataset_title?: string | null;
  actor_user_id?: string | null;
  approved_by?: string | null;
  approved_at?: string | null;
  rejection_reason?: string | null;
  created_at: string;
  completed_at?: string | null;
};

export type Cadt38CandidateItem = {
  category: string;
  label: string;
  ready: boolean;
  blocked_by: string[];
  metadata_approved: boolean;
  verified_video_samples: number;
  verified_video_signers: number;
  approved_unique_frames: number;
};

export type Cadt38PromotionReport = {
  ready: boolean;
  minimums: {
    verified_videos: number;
    signers: number;
    approved_unique_frames: number;
  };
  candidates: Cadt38CandidateItem[];
  blocked_candidates: Cadt38CandidateItem[];
};

export async function getModelCandidates(
  baseUrl: string,
  token: string,
  status?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelCandidate[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates${query}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelCandidate[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch model candidates");
  }

  return payload.data ?? [];
}

export async function getModelCandidate(
  baseUrl: string,
  token: string,
  candidateId: string,
  fetcher: Fetcher = fetch,
): Promise<ModelCandidate> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates/${encodeURIComponent(candidateId)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelCandidate;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch model candidate");
  }

  if (!payload.data) throw new Error("Model candidate response is invalid");
  return payload.data;
}

export type CandidateBenchmarkClass = {
  label: string;
  english_name: string;
  khmer_name: string;
  active_samples: number;
  candidate_samples: number;
  sample_delta: number;
  status: "improved" | "maintained" | "new";
};

export type CandidateQualityGateCheck = {
  key: string;
  title: string;
  passed: boolean;
  detail: string;
};

export type CandidateBenchmarkData = {
  candidate_id: string;
  candidate_model_version: string;
  active_model_version: string;
  candidate_accuracy: number | null;
  active_accuracy: number | null;
  accuracy_delta: number | null;
  candidate_mae?: number | null;
  active_mae?: number | null;
  mae_delta?: number | null;
  candidate_mse?: number | null;
  candidate_rmse?: number | null;
  active_rmse?: number | null;
  candidate_macro_f1?: number | null;
  active_macro_f1?: number | null;
  macro_f1_delta?: number | null;
  candidate_architecture?: string | null;
  active_architecture?: string | null;
  candidate_p95_latency_ms?: number | null;
  candidate_wer?: number | null;
  active_wer?: number | null;
  wer_delta?: number | null;
  candidate_macro_precision?: number | null;
  candidate_macro_recall?: number | null;
  evaluation_matrix?: EvaluationMatrix | null;
  candidate_samples: number;
  active_samples: number;
  samples_delta: number;
  verdict: "promotable" | "neutral" | "degraded";
  recommendation: "PROMOTE_RECOMMENDED" | "REVIEW_CAUTION" | "REJECT_RECOMMENDED";
  quality_gates: CandidateQualityGateCheck[];
  class_matrix: CandidateBenchmarkClass[];
  confusable_pairs?: {
    label_a: string;
    label_b: string;
    english_a: string;
    english_b: string;
    khmer_a: string;
    khmer_b: string;
    similarity: number;
    risk_level: "high" | "moderate" | "low";
    mitigation_tip: string;
  }[];
};

export async function getCandidateBenchmark(
  baseUrl: string,
  token: string,
  candidateId: string,
  fetcher: Fetcher = fetch,
): Promise<CandidateBenchmarkData> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates/${encodeURIComponent(candidateId)}/benchmark`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: CandidateBenchmarkData;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch candidate benchmark");
  }

  if (!payload.data) throw new Error("Candidate benchmark response is invalid");
  return payload.data;
}


export async function approveModelCandidate(
  baseUrl: string,
  token: string,
  candidateId: string,
  fetcher: Fetcher = fetch,
): Promise<ModelCandidate> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates/${encodeURIComponent(candidateId)}/approve`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelCandidate;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to approve model candidate");
  }

  if (!payload.data) throw new Error("Approval response is invalid");
  return payload.data;
}

export async function rejectModelCandidate(
  baseUrl: string,
  token: string,
  candidateId: string,
  reason: string,
  fetcher: Fetcher = fetch,
): Promise<ModelCandidate> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates/${encodeURIComponent(candidateId)}/reject`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelCandidate;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to reject model candidate");
  }

  if (!payload.data) throw new Error("Rejection response is invalid");
  return payload.data;
}

export async function getCadt38PromotionReport(
  baseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<Cadt38PromotionReport> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/training/admin/candidates/cadt38-promotion`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: Cadt38PromotionReport;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch CADT38 promotion report");
  }

  if (!payload.data) throw new Error("CADT38 promotion report response is invalid");
  return payload.data;
}


export type FavoriteSignItem = {
  id: string;
  label: string;
  text_en?: string | null;
  text_kh?: string | null;
  notes?: string | null;
  created_at: string;
};

export type UserPreferences = {
  display_language?: string;
  theme?: string;
  audio_chime?: boolean;
  voice_speed?: number;
  voice_gender?: string;
  phone_number?: string;
  organization?: string;
  [key: string]: unknown;
};

export async function listFavorites(
  baseUrl: string,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<FavoriteSignItem[]> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/me/favorites`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: FavoriteSignItem[];
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to retrieve favorites");
  }

  return payload.data ?? [];
}

export async function addFavorite(
  baseUrl: string,
  token: string,
  label: string,
  body?: { text_en?: string; text_kh?: string; notes?: string },
  fetcher: Fetcher = fetch,
): Promise<FavoriteSignItem> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/me/favorites/${encodeURIComponent(label)}`,
    {
      method: "PUT",
      headers,
      body: body ? JSON.stringify(body) : undefined,
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: FavoriteSignItem;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to save favorite");
  }

  if (!payload.data) throw new Error("Invalid response saving favorite");
  return payload.data;
}

export async function removeFavorite(
  baseUrl: string,
  token: string,
  label: string,
  fetcher: Fetcher = fetch,
): Promise<boolean> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
  };

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/me/favorites/${encodeURIComponent(label)}`,
    {
      method: "DELETE",
      headers,
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { removed: boolean; label: string };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to remove favorite");
  }

  return payload.data?.removed ?? true;
}

export async function getUserPreferences(
  baseUrl: string,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<UserPreferences> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/me/preferences`, {
    method: "GET",
    headers,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: UserPreferences;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to retrieve user preferences");
  }

  return payload.data ?? {};
}

export async function updateUserPreferences(
  baseUrl: string,
  token: string,
  preferences: Partial<UserPreferences>,
  fetcher: Fetcher = fetch,
): Promise<UserPreferences> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/me/preferences`, {
    method: "PATCH",
    headers,
    body: JSON.stringify(preferences),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    data?: UserPreferences;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to update preferences");
  }

  return payload.data ?? {};
}

export type PredictionFeedbackPayload = {
  predicted_label: string;
  suggested_label: string;
  model_version?: string | null;
  confidence?: number | null;
  reason?: string | null;
  rating?: number | null;
  input_mode?: string | null;
  landmark_payload?: number[][][] | number[][] | null;
  feature_schema?: "hands_126_v1" | "hands_pose_135_v2" | null;
};

export type PredictionFeedbackResult = {
  id: string;
  user_id?: string | null;
  predicted_label: string;
  suggested_label: string;
  model_version?: string | null;
  confidence?: number | null;
  reason?: string | null;
  rating?: number | null;
  input_mode?: string | null;
  status?: "pending" | "resolved" | "dismissed";
  has_landmarks?: boolean;
  feature_schema?: string | null;
  promoted_sample_id?: string | null;
  skeleton_preview?: number[][][] | null;
  created_at: string;
};

export async function submitPredictionFeedback(
  baseUrl: string,
  payload: PredictionFeedbackPayload,
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<PredictionFeedbackResult> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/predictions/feedback`, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const resData = (await response.json().catch(() => ({}))) as {
    data?: PredictionFeedbackResult;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(resData.message || resData.detail || "Failed to submit prediction feedback");
  }

  if (!resData.data) {
    throw new Error("Invalid response submitting feedback");
  }

  return resData.data;
}

export type AdminContactMessage = {
  id: string;
  user_id: string;
  sender_name: string | null;
  sender_email: string | null;
  subject: string | null;
  message: string;
  created_at: string;
  reply_message?: string | null;
  replied_at?: string | null;
};

export type AdminContactMessagesPage = {
  items: AdminContactMessage[];
  total: number;
  page: number;
  limit: number;
};

export async function getAdminContactMessages(
  baseUrl: string,
  options: { page?: number; limit?: number } = {},
  token?: string,
  fetcher: Fetcher = fetch,
): Promise<AdminContactMessagesPage> {
  const headers: HeadersInit = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  const params = new URLSearchParams();
  params.set("page", String(options.page ?? 1));
  params.set("limit", String(options.limit ?? 50));

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/contact-messages?${params.toString()}`,
    { method: "GET", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: AdminContactMessagesPage;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || `Failed to fetch contact messages (HTTP ${response.status})`);
  }

  const data = payload.data ?? (payload as unknown as AdminContactMessagesPage);
  return {
    items: data.items ?? [],
    page: data.page ?? 1,
    limit: data.limit ?? 50,
    total: data.total ?? (data.items ?? []).length,
  };
}

export async function deleteAdminContactMessage(
  baseUrl: string,
  messageId: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<boolean> {
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
  };

  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/contact-messages/${encodeURIComponent(messageId)}`,
    { method: "DELETE", headers },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || `Failed to delete contact message (HTTP ${response.status})`);
  }

  return true;
}



export type AdminContactReplyResult = {
  id: string;
  reply_message: string;
  replied_at: string;
};

export async function replyToAdminContactMessage(
  baseUrl: string,
  messageId: string,
  message: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<AdminContactReplyResult> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/contact-messages/${encodeURIComponent(messageId)}/reply`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ message }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: AdminContactReplyResult;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.detail || payload.message || `Failed to send reply (HTTP ${response.status})`);
  }
  if (!payload.data) {
    throw new Error("Invalid reply response");
  }
  return payload.data;
}

export type NotificationTestResponse = {
  smtp_configured: boolean;
  delivered: boolean;
  recipient: string;
  message: string;
};

export async function sendTestNotification(
  baseUrl: string,
  token: string,
  type: "dataset" | "training" = "training",
  recipient?: string,
  fetcher: Fetcher = fetch,
): Promise<NotificationTestResponse> {
  const path =
    type === "dataset"
      ? "/api/v1/datasets/admin/notifications/test"
      : "/api/v1/training/admin/notifications/test";
  const query = recipient ? `?recipient=${encodeURIComponent(recipient)}` : "";
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}${path}${query}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const payload = (await response.json().catch(() => ({}))) as NotificationTestResponse & { detail?: string };
  if (!response.ok) {
    throw new Error(payload.detail || `Failed to send test ${type} notification`);
  }
  return payload;
}

export type MisclassificationPair = {
  predicted_label: string;
  suggested_label: string;
  count: number;
};

export type PredictionFeedbackSummary = {
  items: PredictionFeedbackResult[];
  total_reports: number;
  average_rating: number | null;
  top_misclassifications: MisclassificationPair[];
};

export async function getAdminPredictionFeedback(
  baseUrl: string,
  token: string,
  limit = 50,
  fetcher: Fetcher = fetch,
): Promise<PredictionFeedbackSummary> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/predictions/feedback?limit=${encodeURIComponent(String(limit))}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: PredictionFeedbackSummary;
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to fetch prediction feedback triage");
  }

  return (
    payload.data ?? {
      items: [],
      total_reports: 0,
      average_rating: null,
      top_misclassifications: [],
    }
  );
}

export async function updateAdminPredictionFeedbackStatus(
  baseUrl: string,
  token: string,
  feedbackId: string,
  status: "pending" | "resolved" | "dismissed",
  fetcher: Fetcher = fetch,
): Promise<{ id: string; status: string }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/predictions/feedback/${encodeURIComponent(feedbackId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: { id: string; status: string };
    detail?: string;
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || payload.detail || "Failed to update feedback status");
  }

  return payload.data ?? { id: feedbackId, status };
}

export type FeedbackPromotionResult = {
  feedback_id: string;
  promoted_sample_id: string;
  label: string;
  status: string;
  target_collection: string;
  already_promoted?: boolean;
};

export async function promoteAdminPredictionFeedback(
  baseUrl: string,
  token: string,
  feedbackId: string,
  overrideLabel?: string,
  fetcher: Fetcher = fetch,
): Promise<FeedbackPromotionResult> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/predictions/feedback/${encodeURIComponent(feedbackId)}/promote`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(overrideLabel ? { override_label: overrideLabel } : {}),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    data?: FeedbackPromotionResult;
    detail?: string;
    message?: string;
  };

  if (!response.ok || !payload.data) {
    throw new Error(payload.message || payload.detail || "Failed to promote prediction feedback");
  }

  return payload.data;
}

export type DialectTag = "phnom_penh" | "siem_reap" | "nise" | "krousar_thmey" | "other";

export type NeededContributionLabel = {
  label: string;
  en: string;
  kh: string;
  category: string;
  current_samples: number;
  target_samples: number;
  remaining_samples: number;
  priority: "critical" | "high" | "normal";
  drift_flagged?: boolean;
  drift_low_confidence_count?: number;
  reference_clip_url?: string | null;
};

export type LandmarkContributionItem = {
  id: string;
  label: string;
  signer_hash: string;
  feature_schema: "hands_126_v1" | "hands_pose_135_v2";
  dominant_hand?: string | null;
  dialect_tag?: DialectTag | null;
  active_frame_count: number;
  sha256?: string | null;
  status: "pending_triage" | "approved" | "rejected";
  source?: string;
  review_note?: string | null;
  skeleton_preview?: number[][][] | null;
  created_at: string;
};

export async function getNeededContributionLabels(
  baseUrl: string,
  token: string,
  limit = 50,
  fetcher: Fetcher = fetch,
): Promise<NeededContributionLabel[]> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/datasets/contributions/needed-labels?limit=${encodeURIComponent(String(limit))}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    items?: NeededContributionLabel[];
    detail?: string;
  };
  if (!response.ok) {
    throw new Error(payload.detail || "Failed to load needed labels");
  }
  return payload.items ?? [];
}

export async function submitLandmarkContribution(
  baseUrl: string,
  token: string,
  body: {
    label: string;
    landmarks: number[][][] | number[][];
    consent_accepted: boolean;
    dominant_hand?: "right" | "left" | "both";
    dialect_tag?: DialectTag | null;
    feature_schema?: "hands_126_v1" | "hands_pose_135_v2";
    device_meta?: Record<string, unknown>;
  },
  fetcher: Fetcher = fetch,
): Promise<LandmarkContributionItem> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/datasets/contributions/landmarks`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    data?: LandmarkContributionItem;
    detail?: string;
    message?: string;
  };
  if (!response.ok || !payload.data) {
    throw new Error(payload.detail || payload.message || "Failed to submit landmark contribution");
  }
  return payload.data;
}

export async function getContributionReviewQueue(
  baseUrl: string,
  token: string,
  statusFilter = "pending_triage",
  fetcher: Fetcher = fetch,
): Promise<LandmarkContributionItem[]> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/datasets/contributions/queue?status_filter=${encodeURIComponent(statusFilter)}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    items?: LandmarkContributionItem[];
    detail?: string;
  };
  if (!response.ok) {
    throw new Error(payload.detail || "Failed to load contribution review queue");
  }
  return payload.items ?? [];
}

export async function batchReviewLandmarkContributions(
  baseUrl: string,
  token: string,
  contributionIds: string[],
  action: "approve" | "reject",
  note?: string,
  fetcher: Fetcher = fetch,
): Promise<{ updated: number; items: LandmarkContributionItem[] }> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/datasets/contributions/batch-review`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ contribution_ids: contributionIds, action, note }),
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    updated?: number;
    items?: LandmarkContributionItem[];
    detail?: string;
  };
  if (!response.ok) {
    throw new Error(payload.detail || "Failed to review contributions");
  }
  return { updated: payload.updated ?? 0, items: payload.items ?? [] };
}

export type DriftLowConfidenceLabel = {
  label: string;
  total_count: number;
  low_confidence_count: number;
  low_confidence_rate: number;
  avg_confidence: number;
};

export type DriftAlert = {
  severity: "warning" | "high";
  code: string;
  label: string | null;
  message: string;
};

export type ModelDriftReport = {
  window_days: number;
  model_version: string;
  total_inferences: number;
  non_signing_count: number;
  non_signing_rate: number;
  avg_confidence: number;
  avg_latency_ms: number;
  confidence_histogram: Record<string, number>;
  by_source: Record<string, number>;
  top_low_confidence_labels: DriftLowConfidenceLabel[];
  drift_alerts: DriftAlert[];
};

export async function getAdminModelDrift(
  baseUrl: string,
  token: string,
  days = 7,
  modelVersion?: string,
  fetcher: Fetcher = fetch,
): Promise<ModelDriftReport> {
  const params = new URLSearchParams({ days: String(days) });
  if (modelVersion) params.set("model_version", modelVersion);
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/admin/models/drift?${params.toString()}`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    data?: ModelDriftReport;
    detail?: string;
  };
  if (!response.ok || !payload.data) {
    throw new Error(payload.detail || "Failed to load model drift metrics");
  }
  return payload.data;
}

export type FingerspellingRegistry = {
  registry_version: string;
  khmer_count: number;
  english_count: number;
  total_static_labels: number;
  khmer: Array<{ label: string; en: string; kh: string; category: string }>;
  english: Array<{ label: string; en: string; kh: string; category: string }>;
};

export async function getFingerspellingRegistry(
  baseUrl: string,
  token: string,
  fetcher: Fetcher = fetch,
): Promise<FingerspellingRegistry> {
  const response = await fetcher(
    `${baseUrl.replace(/\/$/, "")}/api/v1/signs/fingerspelling-registry`,
    {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const payload = (await response.json().catch(() => ({}))) as {
    data?: FingerspellingRegistry;
    detail?: string;
  };
  if (!response.ok || !payload.data) {
    throw new Error(payload.detail || "Failed to load fingerspelling registry");
  }
  return payload.data;
}


