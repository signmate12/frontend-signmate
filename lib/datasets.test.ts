import { describe, expect, it, vi } from "vitest";
import { getPublicDatasets, listMyAccessRequests, requestDatasetAccess, resolveDatasetFinding } from "./datasets";

describe("dataset API helpers", () => {
  it("loads a searchable public page and preserves anonymous access", async () => {
    const data = { items: [], page: 2, limit: 12, total: 0 };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(data), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      getPublicDatasets("http://localhost:8000", { query: "cadt", page: 2, limit: 12 }, fetcher),
    ).resolves.toEqual(data);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/datasets/public?q=cadt&page=2&limit=12",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("surfaces backend validation messages", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Researcher role is required" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      getPublicDatasets("http://localhost:8000", {}, fetcher),
    ).rejects.toThrow("Researcher role is required");
  });

  it("submits access requests with the current researcher token", async () => {
    const responseBody = { id: "request-1", status: "pending", message: "The dataset owner will review your request." };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      requestDatasetAccess("http://localhost:8000", "version/1", "Academic research", "researcher-token", fetcher),
    ).resolves.toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/public/version%2F1/access-requests");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
    expect(new Headers(init?.headers).get("Content-Type")).toBe("application/json");
    expect(init?.body).toBe(JSON.stringify({ reason: "Academic research" }));
  });

  it("loads only the current researcher's access requests", async () => {
    const responseBody = { items: [{ id: "request-1", dataset_version_id: "version-1", status: "approved" }] };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(listMyAccessRequests("http://localhost:8000", "researcher-token", fetcher)).resolves.toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/researcher/access-requests");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
  });

  it("records the owner's resolution note for a validation finding", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ resolved: true }), { status: 200 }));
    await expect(resolveDatasetFinding("http://localhost:8000", "version-1", "finding-1", "Updated the invalid sample", "owner-token", fetcher)).resolves.toEqual({ resolved: true });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/versions/version-1/findings/finding-1/resolve");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer owner-token");
    expect(init?.body).toBe(JSON.stringify({ note: "Updated the invalid sample" }));
  });

  it("lists collection versions with the authorization token", async () => {
    const responseBody = { items: [{ id: "v-1", state: "draft", validation_status: "pending", review_status: "draft" }] };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const { listVersions } = await import("./datasets");
    await expect(listVersions("http://localhost:8000", "col-1", "researcher-token", fetcher)).resolves.toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/collections/col-1/versions");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
  });

  it("exports CADT20_LABELS and retrieves label set labels from api", async () => {
    const { CADT20_LABELS, getLabelSetLabels } = await import("./datasets");
    expect(CADT20_LABELS).toHaveLength(20);
    expect(CADT20_LABELS[0].name).toBe("where");
    expect(CADT20_LABELS[0].khmer_gloss).toBe("កន្លែងណា");

    const responseBody = { label_set: "cadt20-v1", labels: CADT20_LABELS };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(getLabelSetLabels("http://localhost:8000", "cadt20-v1", "token-xyz", fetcher)).resolves.toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/label-sets/cadt20-v1/labels");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer token-xyz");
  });

  it("fetches dataset version samples with split and label filters and auth token", async () => {
    const { getDatasetVersionSamples } = await import("./datasets");
    const responseBody = {
      items: [
        {
          id: "s-1",
          label_key: "book",
          signer_id: "signer_1",
          split: "train",
          content_type: "image/jpeg",
          byte_size: 10240,
          sha256: "hash123",
          preview_url: "http://minio/preview/s-1.jpg",
          created_at: "2026-09-23T10:00:00Z",
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      version_id: "ver-123",
      split_counts: { train: 1, validation: 0, test: 0 },
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    await expect(
      getDatasetVersionSamples(
        "http://localhost:8000",
        "ver-123",
        { split: "train", label: "book", page: 1, limit: 20 },
        "researcher-token",
        fetcher,
      ),
    ).resolves.toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/versions/ver-123/samples?split=train&label=book&page=1&limit=20");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
  });

  it("submits directUploadDataset with a ZIP file and sets authorization", async () => {
    const { directUploadDataset } = await import("./datasets");
    const responseBody = {
      id: "v-direct-1",
      collection_id: "c-direct-1",
      title: "Batch 1",
      sample_count: 50,
      label_count: 5,
      labels: ["book", "where"],
      state: "immutable",
      validation_status: "ready",
      review_status: "approved",
      published: true,
      message: "Direct upload succeeded",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    const fakeFile = new Blob(["fake zip content"], { type: "application/zip" });
    const result = await directUploadDataset(
      "http://localhost:8000",
      { title: "Batch 1", description: "First batch", file: fakeFile },
      "researcher-token",
      fetcher,
    );
    expect(result).toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/upload");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
    expect(init?.body).toBeInstanceOf(FormData);
  });

  it("submits directUploadDataset with a download URL", async () => {
    const { directUploadDataset } = await import("./datasets");
    const responseBody = {
      id: "v-direct-2",
      collection_id: "c-direct-2",
      title: "URL Batch",
      sample_count: 100,
      label_count: 20,
      labels: ["book"],
      state: "immutable",
      validation_status: "ready",
      review_status: "approved",
      published: true,
      message: "Direct upload succeeded",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    const result = await directUploadDataset(
      "http://localhost:8000",
      { title: "URL Batch", url: "https://example.com/dataset.zip" },
      "researcher-token",
      fetcher,
    );
    expect(result).toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/upload");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
  });

  it("lists researcher datasets", async () => {
    const { listResearcherDatasets } = await import("./datasets");
    const responseBody = {
      items: [
        {
          version_id: "v-1",
          collection_id: "c-1",
          title: "My Dataset",
          description: "Desc",
          label_set: "cadt20-v1",
          state: "immutable",
          validation_status: "ready",
          review_status: "approved",
          sample_count: 42,
          is_published: true,
          created_at: "2026-09-24T10:00:00Z",
        },
      ],
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const result = await listResearcherDatasets("http://localhost:8000", "researcher-token", fetcher);
    expect(result).toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/researcher/datasets");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer researcher-token");
  });

  it("fetches admin dataset alerts with authentication", async () => {
    const { getAdminDatasetAlerts } = await import("./datasets");
    const responseBody = {
      items: [
        {
          id: "alert-1",
          title: "New Khmer Signs",
          description: "Fresh dataset for model training",
          sample_count: 50,
          contributor: "Researcher Alpha",
          published_at: "2026-10-15T12:00:00Z",
        },
      ],
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    const result = await getAdminDatasetAlerts("http://localhost:8000", "admin-token", fetcher);
    expect(result).toEqual(responseBody);
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("http://localhost:8000/api/v1/datasets/admin/alerts");
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer admin-token");
  });

  it("fetches dataset version analytics with class distribution and health score", async () => {
    const { getDatasetVersionAnalytics } = await import("./datasets");
    const mockAnalytics = {
      version_id: "ver-123",
      total_samples: 120,
      total_classes: 20,
      expected_classes: 20,
      distinct_signers: 6,
      overall_health_score: 92,
      readiness_status: "HEALTHY_TRAINING_READY",
      imbalance_ratio: 0.75,
      min_samples_per_class: 22,
      max_samples_per_class: 30,
      splits_summary: {
        train: { count: 84, percentage: 70 },
        validation: { count: 18, percentage: 15 },
        test: { count: 18, percentage: 15 },
      },
      signer_diversity: {
        total_distinct_signers: 6,
        average_signers_per_class: 3.2,
        score: 90,
      },
      acquisition_summary: {
        classes_below_threshold_count: 0,
        total_additional_samples_recommended: 0,
        classes_below_threshold: [],
      },
      class_distribution: [
        {
          label: "where",
          english_name: "Where",
          khmer_name: "កន្លែងណា",
          category: "questions",
          train_count: 20,
          validation_count: 4,
          test_count: 4,
          total_count: 28,
          distinct_signers: 4,
          percentage: 23.3,
          balance_status: "healthy",
          suggested_acquisition: 0,
        },
      ],
    };

    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockAnalytics), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getDatasetVersionAnalytics("http://localhost:8000", "ver-123", "token", fetcher);
    expect(result).toEqual(mockAnalytics);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/datasets/versions/ver-123/analytics",
      expect.objectContaining({
        headers: expect.any(Headers),
      }),
    );
  });
});


