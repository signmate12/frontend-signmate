export type DatasetFetch = typeof fetch;

export type PublicDataset = {
  id: string;
  title: string;
  description: string | null;
  published_at: string;
  contributor: string;
  sample_count: number;
  label_count?: number;
  total_bytes?: number;
  version_number?: number;
  doi?: string;
  license?: string | null;
  licenses: string | null;
  allowed_uses: string | null;
  download_access: "request_required" | "direct";
};

export type PublicDatasetPage = {
  items: PublicDataset[];
  page: number;
  limit: number;
  total: number;
};

export type DatasetCollection = {
  id: string;
  title: string;
  description?: string | null;
  label_set?: string;
  created_at?: string;
};

export type DatasetVersion = {
  id: string;
  collection_id: string;
  state: string;
  validation_status: string;
  review_status: string;
  peer_review_status: "not_requested" | "pending" | "completed";
  publication_opt_in: boolean;
  publication_status: "not_published" | "published" | "withdrawn";
  next_step: string;
  sample_count: number;
  source_count: number;
  findings: Array<{ id: string; severity: string; finding_code: string; description: string }>;
  peer_review_feedback?: { recommendation: string; feedback: string; created_at: string; reviewer_identity: "anonymous" } | null;
};

type RequestOptions = {
  token?: string;
  method?: string;
  body?: BodyInit;
  json?: unknown;
  headers?: HeadersInit;
};

async function datasetRequest<T>(
  baseUrl: string,
  path: string,
  options: RequestOptions = {},
  fetcher: DatasetFetch = fetch,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  let body = options.body;
  if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }
  const response = await fetcher(`${baseUrl.replace(/\/$/, "")}/api/v1/datasets${path}`, {
    method: options.method ?? "GET",
    headers,
    body,
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }
  if (!response.ok) {
    const detail = payload && typeof payload === "object" && "detail" in payload
      ? String((payload as { detail: unknown }).detail)
      : `Dataset request failed (${response.status})`;
    throw new Error(detail);
  }
  return payload as T;
}

export function getPublicDatasets(
  baseUrl: string,
  options: { query?: string; page?: number; limit?: number } = {},
  fetcher: DatasetFetch = fetch,
): Promise<PublicDatasetPage> {
  const query = new URLSearchParams();
  if (options.query?.trim()) query.set("q", options.query.trim());
  query.set("page", String(options.page ?? 1));
  query.set("limit", String(options.limit ?? 20));
  return datasetRequest(baseUrl, `/public?${query}`, {}, fetcher);
}

export function requestDatasetAccess(baseUrl: string, versionId: string, reason: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; status: string; message?: string }>(
    baseUrl, `/public/${encodeURIComponent(versionId)}/access-requests`,
    { token, method: "POST", json: { reason } }, fetcher,
  );
}

export function listCollections(baseUrl: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: DatasetCollection[] }>(baseUrl, "/collections", { token }, fetcher);
}

export function createCollection(baseUrl: string, input: { title: string; description: string; label_set: string }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<DatasetCollection>(baseUrl, "/collections", { token, method: "POST", json: input }, fetcher);
}

export function createVersion(baseUrl: string, collectionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; collection_id: string; state: string }>(
    baseUrl, `/collections/${encodeURIComponent(collectionId)}/versions`,
    { token, method: "POST", json: { parent_version_id: null } }, fetcher,
  );
}

export function listVersions(baseUrl: string, collectionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; parent_version_id: string | null; state: string; validation_status: string; review_status: string; created_at: string; frozen_at: string | null }> }>(
    baseUrl, `/collections/${encodeURIComponent(collectionId)}/versions`, { token }, fetcher,
  );
}

export function listVersionSources(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; title: string; license: string; allowed_use: string }> }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/sources`, { token }, fetcher,
  );
}

export type SourceInput = {
  title: string;
  license: string;
  allowed_use: string;
  consent_scope: string;
  consent_status: "granted" | "not_applicable";
  permission_file: File;
  consent_file: File;
};

export function addVersionSource(baseUrl: string, versionId: string, source: SourceInput, token: string, fetcher: DatasetFetch = fetch) {
  const form = new FormData();
  for (const [key, value] of Object.entries(source)) form.append(key, value);
  return datasetRequest<{ id: string; consent_record_id: string }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/sources`,
    { token, method: "POST", body: form }, fetcher,
  );
}

export function createImport(baseUrl: string, versionId: string, input: { source_id: string; archive_filename: string; archive_size: number }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; status: string; chunk_size: number; next_part_number: number }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/imports`, { token, method: "POST", json: input }, fetcher,
  );
}

export function uploadImportChunk(baseUrl: string, importId: string, partNumber: number, chunk: Blob, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ uploaded_part_number: number; next_part_number: number }>(
    baseUrl, `/imports/${encodeURIComponent(importId)}/chunks/${partNumber}`,
    { token, method: "PUT", body: chunk, headers: { "Content-Type": "application/octet-stream" } }, fetcher,
  );
}

export function getImport(baseUrl: string, importId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; status: string; next_part_number: number; archive_size: number }>(
    baseUrl, `/imports/${encodeURIComponent(importId)}`, { token }, fetcher,
  );
}

export function completeImport(baseUrl: string, importId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ status: string; message?: string }>(
    baseUrl, `/imports/${encodeURIComponent(importId)}/complete`, { token, method: "POST" }, fetcher,
  );
}

export function getDatasetVersion(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<DatasetVersion>(baseUrl, `/versions/${encodeURIComponent(versionId)}`, { token }, fetcher);
}

export function validateDatasetVersion(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ ready: boolean; sample_count: number; findings: unknown[] }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/validate`, { token, method: "POST" }, fetcher,
  );
}

export function resolveDatasetFinding(baseUrl: string, versionId: string, findingId: string, note: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ resolved: boolean }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/findings/${encodeURIComponent(findingId)}/resolve`,
    { token, method: "POST", json: { note } }, fetcher,
  );
}

export function submitDatasetForReview(baseUrl: string, versionId: string, input: { publish_publicly: boolean; confirm_rights: boolean }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ status: string; publication_opt_in: boolean; next_step: string }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/submit-for-review`,
    { token, method: "POST", json: input }, fetcher,
  );
}

export function getPeerReviewQueue(baseUrl: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; title: string; sample_count: number; label_count: number }> }>(
    baseUrl, "/researcher/reviews", { token }, fetcher,
  );
}

export function claimPeerReview(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ assignment_status: string; next_step: string }>(
    baseUrl, `/researcher/reviews/${encodeURIComponent(versionId)}/claim`, { token, method: "POST" }, fetcher,
  );
}

export function getPeerReviewMaterials(baseUrl: string, versionId: string, token: string, page = 1, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ samples: Array<{ label: string; content_type: string; size_bytes: number; preview_url: string; expires_in_seconds: number }>; sources: Array<{ license: string; allowed_use: string }>; page: number; limit: number; total: number; message: string }>(
    baseUrl, `/researcher/reviews/${encodeURIComponent(versionId)}?page=${page}&limit=12`, { token }, fetcher,
  );
}

export function submitPeerReview(baseUrl: string, versionId: string, input: { recommendation: "approve" | "request_changes" | "reject"; feedback: string }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ status: string; message: string }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}/peer-review`, { token, method: "POST", json: input }, fetcher,
  );
}

export function listAccessRequests(baseUrl: string, collectionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; dataset_version_id: string; status: string; request_reason: string; requested_at: string }> }>(
    baseUrl, `/collections/${encodeURIComponent(collectionId)}/access-requests`, { token }, fetcher,
  );
}

export function listMyAccessRequests(baseUrl: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; dataset_version_id: string; dataset_title: string; status: string; request_reason: string; decision_reason: string | null; requested_at: string; decided_at: string | null }> }>(
    baseUrl, "/researcher/access-requests", { token }, fetcher,
  );
}

export function decideAccessRequest(baseUrl: string, requestId: string, input: { action: "approve" | "reject"; reason?: string }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ status: string }>(
    baseUrl, `/access-requests/${encodeURIComponent(requestId)}/decision`, { token, method: "POST", json: input }, fetcher,
  );
}

export function publishDataset(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; publication_status: string; message: string }>(
    baseUrl, `/public/${encodeURIComponent(versionId)}/publication`, { token, method: "POST" }, fetcher,
  );
}

export function withdrawDataset(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ publication_status: string; message: string }>(
    baseUrl, `/public/${encodeURIComponent(versionId)}/publication`, { token, method: "DELETE" }, fetcher,
  );
}

export function deleteDatasetVersion(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ id: string; collection_id: string | null; deleted: boolean; message: string }>(
    baseUrl, `/versions/${encodeURIComponent(versionId)}`, { token, method: "DELETE" }, fetcher,
  );
}

export type AdminDatasetItem = {
  id: string;
  collection_id: string;
  title: string;
  description: string | null;
  owner_user_id: string;
  owner_name: string;
  state: string;
  validation_status: string;
  review_status: string;
  is_published: boolean;
  sample_count: number;
  label_count: number;
  created_at: string;
};

export function getAdminDatasets(baseUrl: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: AdminDatasetItem[] }>(
    baseUrl, "/admin/datasets", { token }, fetcher,
  );
}

export function getDatasetDownloads(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ filename: string; size_bytes: number; download_url: string; expires_in_seconds: number }>; message: string }>(
    baseUrl, `/public/${encodeURIComponent(versionId)}/downloads`, { token }, fetcher,
  );
}

export type PublicDatasetPreview = {
  id: string;
  collection_id?: string;
  title: string;
  description?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  is_published?: boolean;
  contributor?: string;
  license?: string;
  allowed_uses?: string;
  doi?: string;
  version_number?: number;
  total_samples?: number;
  filtered_total?: number;
  total_bytes?: number;
  page?: number;
  limit?: number;
  classes: Array<{ label: string; count: number }>;
  splits: Record<string, number>;
  archives?: Array<{ filename: string; size_bytes: number; download_url: string; expires_in_seconds: number }>;
  samples: Array<{
    id: string;
    filename: string;
    raw_filename?: string;
    content_type?: string | null;
    byte_size?: number | null;
    sha256?: string | null;
    label: string;
    signer_id?: string;
    split: string;
    preview_url?: string | null;
    download_url?: string | null;
    created_at?: string;
  }>;
};

export function getPublicDatasetPreview(
  baseUrl: string,
  versionId: string,
  token: string,
  optionsOrFetcher:
    | { page?: number; limit?: number; split?: string; label?: string; search?: string; fetcher?: DatasetFetch }
    | DatasetFetch = fetch,
  fetcherArg: DatasetFetch = fetch,
) {
  const isFn = typeof optionsOrFetcher === "function";
  const opts = isFn ? {} : optionsOrFetcher;
  const fetcher = isFn ? optionsOrFetcher : (opts.fetcher ?? fetcherArg);
  const query = new URLSearchParams();
  if (opts.page) query.set("page", String(opts.page));
  if (opts.limit) query.set("limit", String(opts.limit));
  if (opts.split && opts.split !== "all") query.set("split", opts.split);
  if (opts.label && opts.label !== "all") query.set("label", opts.label);
  if (opts.search?.trim()) query.set("search", opts.search.trim());
  const qs = query.toString() ? `?${query.toString()}` : "";
  return datasetRequest<PublicDatasetPreview>(
    baseUrl,
    `/public/${encodeURIComponent(versionId)}/preview${qs}`,
    { token },
    fetcher,
  );
}

export function getAdminDatasetReviews(baseUrl: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ items: Array<{ id: string; title: string; sample_count: number; owner_user_id: string }> }>(
    baseUrl, "/admin/reviews", { token }, fetcher,
  );
}

export function decideAdminDatasetReview(baseUrl: string, versionId: string, input: { action: "approve" | "request_changes" | "reject"; reason?: string }, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ state: string }>(
    baseUrl, `/admin/versions/${encodeURIComponent(versionId)}/review`, { token, method: "POST", json: input }, fetcher,
  );
}

export function getPeerReviewAudit(baseUrl: string, versionId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ reviewer_name: string | null; recommendation: string; feedback: string }>(
    baseUrl, `/admin/versions/${encodeURIComponent(versionId)}/peer-review`, { token }, fetcher,
  );
}

export interface CADT20Label {
  id: number;
  name: string;
  category: string;
  khmer_gloss: string;
  aliases: string[];
}

export const CADT20_LABELS: CADT20Label[] = [
  { id: 0, name: "where", category: "questions", khmer_gloss: "កន្លែងណា", aliases: ["where?"] },
  { id: 1, name: "when", category: "questions", khmer_gloss: "ពេលណា", aliases: ["when?"] },
  { id: 2, name: "market", category: "places", khmer_gloss: "ផ្សារ", aliases: [] },
  { id: 3, name: "buy", category: "common_actions", khmer_gloss: "ទិញ", aliases: ["purchase"] },
  { id: 4, name: "location", category: "places", khmer_gloss: "ទីតាំង", aliases: ["place"] },
  { id: 5, name: "left", category: "transportation", khmer_gloss: "ឆ្វេង", aliases: [] },
  { id: 6, name: "right", category: "transportation", khmer_gloss: "ស្តាំ", aliases: [] },
  { id: 7, name: "north", category: "transportation", khmer_gloss: "ខាងជើង", aliases: [] },
  { id: 8, name: "south", category: "transportation", khmer_gloss: "ខាងត្បូង", aliases: [] },
  { id: 9, name: "pen", category: "school_work", khmer_gloss: "ប៊ិច", aliases: [] },
  { id: 10, name: "blue_pen", category: "school_work", khmer_gloss: "ប៊ិចពណ៌ខៀវ", aliases: ["blue pen"] },
  { id: 11, name: "red_pen", category: "school_work", khmer_gloss: "ប៊ិចពណ៌ក្រហម", aliases: ["red pen"] },
  { id: 12, name: "pencil", category: "school_work", khmer_gloss: "ខ្មៅដៃ", aliases: [] },
  { id: 13, name: "book", category: "school_work", khmer_gloss: "សៀវភៅ", aliases: [] },
  { id: 14, name: "line", category: "school_work", khmer_gloss: "បន្ទាត់", aliases: [] },
  { id: 15, name: "eraser", category: "school_work", khmer_gloss: "ជ័រលុប", aliases: [] },
  { id: 16, name: "teacher", category: "school_work", khmer_gloss: "គ្រូ", aliases: [] },
  { id: 17, name: "director", category: "school_work", khmer_gloss: "នាយក", aliases: [] },
  { id: 18, name: "female_director", category: "school_work", khmer_gloss: "នាយិកា", aliases: ["female director"] },
  { id: 19, name: "deputy_director", category: "school_work", khmer_gloss: "នាយករង", aliases: ["deputy director"] },
];

export function getLabelSetLabels(baseUrl: string, labelSetId: string, token: string, fetcher: DatasetFetch = fetch) {
  return datasetRequest<{ label_set: string; labels: CADT20Label[] }>(
    baseUrl, `/label-sets/${encodeURIComponent(labelSetId)}/labels`, { token }, fetcher,
  );
}

export interface DatasetSampleItem {
  id: string;
  filename?: string;
  raw_filename?: string;
  label_key: string;
  signer_id: string;
  split: "train" | "validation" | "test" | string;
  content_type: string;
  byte_size: number;
  sha256: string;
  preview_url: string | null;
  download_url?: string | null;
  created_at: string;
}

export interface DatasetSamplesPage {
  items: DatasetSampleItem[];
  total: number;
  page: number;
  limit: number;
  version_id: string;
  split_counts?: Record<string, number>;
}

export function getDatasetVersionSamples(
  baseUrl: string,
  versionId: string,
  options: { split?: string; label?: string; page?: number; limit?: number } = {},
  token: string,
  fetcher: DatasetFetch = fetch,
): Promise<DatasetSamplesPage> {
  const query = new URLSearchParams();
  if (options.split && options.split !== "all") query.set("split", options.split);
  if (options.label && options.label !== "all") query.set("label", options.label);
  if (options.page) query.set("page", String(options.page));
  if (options.limit) query.set("limit", String(options.limit));
  const queryString = query.toString() ? `?${query.toString()}` : "";
  return datasetRequest<DatasetSamplesPage>(
    baseUrl,
    `/versions/${encodeURIComponent(versionId)}/samples${queryString}`,
    { token },
    fetcher,
  );
}




export type DirectUploadDatasetInput = {
  title: string;
  description?: string;
  label_set?: string;
  file?: File | Blob;
  url?: string;
  is_public?: boolean;
};

export type DirectUploadResult = {
  id: string;
  collection_id: string;
  title: string;
  sample_count: number;
  label_count: number;
  labels: string[];
  state: string;
  validation_status: string;
  review_status: string;
  published: boolean;
  message: string;
};

export type ResearcherDatasetItem = {
  version_id: string;
  collection_id: string;
  title: string;
  description: string | null;
  label_set: string;
  state: string;
  validation_status: string;
  review_status: string;
  sample_count: number;
  is_published: boolean;
  created_at: string;
};

export async function directUploadDataset(
  baseUrl: string,
  input: DirectUploadDatasetInput,
  token: string,
  fetcher: DatasetFetch = fetch,
): Promise<DirectUploadResult> {
  const form = new FormData();
  form.set("title", input.title.trim());
  if (input.description) form.set("description", input.description.trim());
  form.set("label_set", input.label_set || "cadt20-v1");
  if (input.file) {
    form.set("file", input.file);
  }
  if (input.url) {
    form.set("url", input.url.trim());
  }
  if (input.is_public !== undefined) {
    form.set("is_public", String(input.is_public));
  }
  return datasetRequest<DirectUploadResult>(
    baseUrl,
    "/upload",
    { token, method: "POST", body: form },
    fetcher,
  );
}

export function listResearcherDatasets(
  baseUrl: string,
  token: string,
  fetcher: DatasetFetch = fetch,
): Promise<{ items: ResearcherDatasetItem[] }> {
  return datasetRequest<{ items: ResearcherDatasetItem[] }>(
    baseUrl,
    "/researcher/datasets",
    { token },
    fetcher,
  );
}

export type DatasetAlertItem = {
  id: string;
  title: string;
  description: string | null;
  sample_count: number;
  contributor: string;
  published_at: string;
};

export function getAdminDatasetAlerts(
  baseUrl: string,
  token: string,
  fetcher: DatasetFetch = fetch,
): Promise<{ items: DatasetAlertItem[] }> {
  return datasetRequest<{ items: DatasetAlertItem[] }>(
    baseUrl,
    "/admin/alerts",
    { token },
    fetcher,
  );
}


export type DatasetClassDistributionItem = {
  label: string;
  english_name: string;
  khmer_name: string;
  category: string;
  train_count: number;
  validation_count: number;
  test_count: number;
  total_count: number;
  distinct_signers: number;
  percentage: number;
  balance_status: "healthy" | "low" | "critical" | "missing";
  suggested_acquisition: number;
};

export type DatasetVersionAnalytics = {
  version_id: string;
  total_samples: number;
  total_classes: number;
  expected_classes: number;
  distinct_signers: number;
  overall_health_score: number;
  readiness_status: "HEALTHY_TRAINING_READY" | "IMBALANCED_TRAIN_WITH_CAVEATS" | "NEEDS_MORE_DATA";
  imbalance_ratio: number;
  min_samples_per_class: number;
  max_samples_per_class: number;
  splits_summary: {
    train: { count: number; percentage: number };
    validation: { count: number; percentage: number };
    test: { count: number; percentage: number };
  };
  signer_diversity: {
    total_distinct_signers: number;
    average_signers_per_class: number;
    score: number;
  };
  acquisition_summary: {
    classes_below_threshold_count: number;
    total_additional_samples_recommended: number;
    classes_below_threshold: string[];
  };
  class_distribution: DatasetClassDistributionItem[];
};

export function getDatasetVersionAnalytics(
  baseUrl: string,
  versionId: string,
  token: string,
  fetcher: DatasetFetch = fetch,
): Promise<DatasetVersionAnalytics> {
  return datasetRequest<DatasetVersionAnalytics>(
    baseUrl,
    `/versions/${encodeURIComponent(versionId)}/analytics`,
    { token },
    fetcher,
  );
}
