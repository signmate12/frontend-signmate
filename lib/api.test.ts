import { describe, expect, it, vi } from "vitest";

import {
  checkHealth,
  getActiveModel,
  getPredictionHistory,
  getSignPhrases,
  predictLandmarks,
  predictMediaFile,
  predictSentenceVideo,
  smoothSentenceTokens,
  reloadActiveModel,
  renderSignPhrase,
  savePredictionHistory,
  deletePredictionHistory,
  getAdminUsers,
  toggleUserResearcherRole,
  toggleUserAccountStatus,
  sendUserEmailAction,
  uploadSignPhraseClip,
  listFavorites,
  addFavorite,
  removeFavorite,
  getUserPreferences,
  updateUserPreferences,
  submitPredictionFeedback,
  cancelTrainingJob,
  deleteModelVersion,
  rollbackModelVersion,
  getTrainingJobEvaluation,
  getTrainingJobEvents,
  getModelCandidates,
  getModelCandidate,
  approveModelCandidate,
  rejectModelCandidate,
  getCadt38PromotionReport,
  listModelReleases,
  getModelRelease,
  retireModelRelease,
  getModelReleaseEvents,
  createTrainingJob,
  getEligibleTrainingDatasets,
  submitResearcherTrainingJob,
  listResearcherTrainingJobs,
  getResearcherTrainingJob,
  getResearcherTrainingJobEvents,
  getAdminContactMessages,
  deleteAdminContactMessage,
  replyToAdminContactMessage,
  testModelPrediction,
  getCandidateBenchmark,
} from "./api";


describe("api helpers", () => {
  it("predictLandmarks returns the prediction returned by the gateway", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ text: "hello", confidence: 0.8, model: "demo" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(predictLandmarks("http://localhost:8000", [[[0.1, 0.2, 0.3]]], fetcher)).resolves.toEqual({
      text: "hello",
      confidence: 0.8,
      model: "demo",
    });
  });

  it("checkHealth returns true when backend health is 200 ok", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ok" }), { status: 200 }));
    await expect(checkHealth("http://localhost:8000", fetcher)).resolves.toBe(true);
  });

  it("checkHealth returns false when backend throws or returns error", async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error("Network failure"));
    await expect(checkHealth("http://localhost:8000", fetcher)).resolves.toBe(false);
  });

  it("getActiveModel fetches and returns model data with bearer token", async () => {
    const mockModel = {
      model_version: "signmate-v1.0",
      labels: ["hello", "thank_you"],
      num_classes: 2,
      feature_dimension: 63,
      frame_window: 15,
      status: "ready",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockModel }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(getActiveModel("http://localhost:8000", fetcher, "mock-token")).resolves.toEqual(mockModel);
    expect(fetcher).toHaveBeenCalledWith("http://localhost:8000/api/v1/models/active", {
      method: "GET",
      headers: { Authorization: "Bearer mock-token" },
    });
  });

  it("predictMediaFile posts multipart form data and extracts prediction response", async () => {
    const fakeFile = new File(["dummy content"], "test.png", { type: "image/png" });
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            text: "thank_you",
            khmer_text: "អរគុណ",
            category: "greetings",
            confidence: 0.94,
            model: "signmate-cnn-v1",
            processed_frames: 1,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await predictMediaFile("http://localhost:8000", fakeFile, "image", fetcher, "token123");
    expect(result).toEqual({
      text: "thank_you",
      khmer_text: "អរគុណ",
      category: "greetings",
      confidence: 0.94,
      model: "signmate-cnn-v1",
      processed_frames: 1,
    });
  });

  it("predictSentenceVideo posts video file to sentence endpoint", async () => {
    const fakeVideo = new File(["dummy video"], "test.mp4", { type: "video/mp4" });
    const mockSentence = {
      phrase_id: "hello_how_are_you",
      text: "Hello, how are you?",
      khmer_text: "ជំរាបសួរ អ្នកសុខសប្បាយទេ?",
      supported: true,
      confidence: 0.96,
      model: "signmate-sentence-v1",
      processed_frames: 30,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockSentence,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await predictSentenceVideo("http://localhost:8000", fakeVideo, fetcher, "token123");
    expect(result).toEqual(mockSentence);
  });

  it("smoothSentenceTokens sends words and retrieves smoothed sentences", async () => {
    const mockSmooth = {
      english_sentence: "I want water.",
      khmer_sentence: "ខ្ញុំ ចង់ ទឹក។",
      token_count: 3,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockSmooth,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await smoothSentenceTokens("http://localhost:8000", ["i", "want", "water"], ["ខ្ញុំ", "ចង់", "ទឹក"], fetcher, "token123");
    expect(result).toEqual(mockSmooth);
  });

  it("predictSentenceVideo sends video and returns sentence prediction with aliases", async () => {
    const mockSentence = {
      phrase_id: "water_request",
      text: "I need water",
      khmer_text: "ខ្ញុំត្រូវការទឹក",
      sentence: "I need water",
      khmer_sentence: "ខ្ញុំត្រូវការទឹក",
      supported: true,
      confidence: 0.95,
      model: "sentence-v1",
      processed_frames: 30,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockSentence,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const file = new File(["video-bytes"], "sign.mp4", { type: "video/mp4" });
    const result = await predictSentenceVideo("http://localhost:8000", file, fetcher, "token123");
    expect(result).toEqual(mockSentence);
    expect(result.sentence).toBe("I need water");
    expect(result.khmer_sentence).toBe("ខ្ញុំត្រូវការទឹក");
  });

  it("getSignPhrases retrieves available phrase list", async () => {
    const mockPhrases = [
      {
        phrase_id: "hello",
        text_en: "Hello",
        text_kh: "ជំរាបសួរ",
        clip_url: "/api/v1/signs/clips/hello",
      },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockPhrases,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await getSignPhrases("http://localhost:8000", fetcher, "token123");
    expect(result).toEqual(mockPhrases);
  });

  it("renderSignPhrase queries phrase rendering for text", async () => {
    const mockRender = {
      phrase_id: "hello",
      text: "Hello",
      khmer_text: "ជំរាបសួរ",
      supported: true,
      clip_url: "/api/v1/signs/clips/hello",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockRender,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await renderSignPhrase("http://localhost:8000", "Hello", "en", fetcher, "token123");
    expect(result).toEqual(mockRender);
  });

  it("renderSignPhrase queries sentence playlist rendering", async () => {
    const mockPlaylistRender = {
      phrase_id: "hello",
      text: "Hello Thank You",
      khmer_text: "សួស្តី អរគុណ",
      supported: true,
      clip_url: "/api/v1/signs/clips/hello",
      segments: [
        {
          phrase_id: "hello",
          text_en: "Hello",
          text_kh: "សួស្តី",
          clip_url: "/api/v1/signs/clips/hello",
          order: 0,
        },
        {
          phrase_id: "thank_you",
          text_en: "Thank You",
          text_kh: "អរគុណ",
          clip_url: "/api/v1/signs/clips/thank_you",
          order: 1,
        },
      ],
      playlist: [
        {
          phrase_id: "hello",
          text_en: "Hello",
          text_kh: "សួស្តី",
          clip_url: "/api/v1/signs/clips/hello",
          order: 0,
        },
        {
          phrase_id: "thank_you",
          text_en: "Thank You",
          text_kh: "អរគុណ",
          clip_url: "/api/v1/signs/clips/thank_you",
          order: 1,
        },
      ],
      unmatched_tokens: [],
      unsupported_text: null,
      is_sentence: true,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: mockPlaylistRender,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await renderSignPhrase("http://localhost:8000", "Hello thank you", "en", fetcher, "token123");
    expect(result).toEqual(mockPlaylistRender);
    expect(result.segments).toHaveLength(2);
    expect(result.playlist).toHaveLength(2);
  });

  it("getPredictionHistory retrieves history items with query parameters and bearer token", async () => {
    const mockHistory = {
      items: [
        {
          id: "123e4567-e89b-12d3-a456-426614174000",
          kind: "sign_result" as const,
          text: "hello",
          khmer_text: "ជំរាបសួរ",
          category: "greetings",
          confidence: 0.98,
          model: "signmate-v1",
          created_at: "2026-09-30T10:00:00Z",
        },
      ],
      total: 1,
      limit: 20,
      offset: 0,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: mockHistory }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getPredictionHistory("http://localhost:8000", 20, 0, "mock-token", fetcher);
    expect(result).toEqual(mockHistory);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history?limit=20&offset=0",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer mock-token" },
      }),
    );
  });

  it("savePredictionHistory sends entry payload to backend", async () => {
    const entryInput = {
      kind: "sign_result" as const,
      text: "hello",
      khmer_text: "ជំរាបសួរ",
      category: "greetings",
      confidence: 0.95,
      model: "signmate-v1",
    };
    const entryOutput = {
      id: "abc-123",
      ...entryInput,
      created_at: "2026-09-30T10:05:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: entryOutput }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await savePredictionHistory("http://localhost:8000", entryInput, "token-xyz", fetcher);
    expect(result).toEqual(entryOutput);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer token-xyz" },
        body: JSON.stringify(entryInput),
      }),
    );
  });

  it("deletePredictionHistory sends DELETE request for entry id", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(null, { status: 204 }),
    );

    const result = await deletePredictionHistory("http://localhost:8000", "entry-uuid", "token-xyz", fetcher);
    expect(result).toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/history/entry-uuid",
      expect.objectContaining({
        method: "DELETE",
        headers: { Authorization: "Bearer token-xyz" },
      }),
    );
  });

  it("reloadActiveModel calls admin reload endpoint", async () => {
    const mockModel = {
      model_version: "signmate-v2.0",
      labels: ["hello", "thank_you"],
      num_classes: 2,
      feature_dimension: 63,
      frame_window: 15,
      status: "reloaded",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockModel }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await reloadActiveModel("http://localhost:8000", "admin-token", fetcher);
    expect(result).toEqual(mockModel);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/reload",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("getAdminUsers queries users with pagination and search parameters", async () => {
    const mockUser = {
      id: "u-1",
      username: "researcher1",
      email: "res@signmate.org",
      displayName: "Researcher One",
      firstName: "Researcher",
      lastName: "One",
      roles: ["researcher"],
      enabled: true,
      emailVerified: true,
      accountStatus: "ACTIVE" as const,
      createdAt: "2026-09-01T00:00:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            items: [mockUser],
            page: 2,
            limit: 10,
            total: 25,
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await getAdminUsers(
      "http://localhost:8000",
      { page: 2, limit: 10, search: "researcher", role: "researcher" },
      "admin-token",
      fetcher,
    );

    expect(result).toEqual({
      items: [mockUser],
      page: 2,
      limit: 10,
      total: 25,
    });
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/users?page=2&limit=10&search=researcher&role=researcher",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("toggleUserResearcherRole patches researcher endpoint with boolean flag", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            user: { id: "u-1", roles: ["researcher"] },
            action: "researcher_granted",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await toggleUserResearcherRole("http://localhost:8000", "u-1", true, "admin-token", fetcher);
    expect(result.action).toBe("researcher_granted");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/users/u-1/researcher",
      expect.objectContaining({
        method: "PATCH",
        headers: {
          Authorization: "Bearer admin-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enabled: true }),
      }),
    );
  });

  it("toggleUserAccountStatus patches status endpoint with boolean flag", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            user: { id: "u-1", enabled: false, accountStatus: "DISABLED" },
            action: "account_disabled",
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await toggleUserAccountStatus("http://localhost:8000", "u-1", false, "admin-token", fetcher);
    expect(result.action).toBe("account_disabled");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/users/u-1/status",
      expect.objectContaining({
        method: "PATCH",
        headers: {
          Authorization: "Bearer admin-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enabled: false }),
      }),
    );
  });

  it("sendUserEmailAction posts email action trigger", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          data: {
            userUuid: "u-1",
            actions: ["VERIFY_EMAIL"],
          },
        }),
        { status: 202, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await sendUserEmailAction("http://localhost:8000", "u-1", "VERIFY_EMAIL", "admin-token", fetcher);
    expect(result).toEqual({ userUuid: "u-1", actions: ["VERIFY_EMAIL"] });
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/users/u-1/email-actions",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer admin-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ actions: ["VERIFY_EMAIL"] }),
      }),
    );
  });

  it("uploadSignPhraseClip posts multipart form data to admin signs endpoint", async () => {
    const fakeVideo = new Blob([new Uint8Array([1, 2, 3])], { type: "video/mp4" });
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          phrase_id: "good_morning",
          text_en: "Good morning",
          text_kh: "អរុណសួស្តី",
          clip_url: "/api/v1/signs/clips/good_morning",
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await uploadSignPhraseClip(
      "http://localhost:8000",
      {
        file: fakeVideo,
        fileName: "good_morning.mp4",
        phrase_id: "good_morning",
        text_en: "Good morning",
        text_kh: "អរុណសួស្តី",
      },
      fetcher,
      "admin-token",
    );

    expect(result).toEqual({
      phrase_id: "good_morning",
      text_en: "Good morning",
      text_kh: "អរុណសួស្តី",
      clip_url: "/api/v1/signs/clips/good_morning",
    });

    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/signs/clips",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
        body: expect.any(FormData),
      }),
    );
  });

  it("listFavorites returns user favorite sign items", async () => {
    const mockFavs = [
      { id: "fav-1", label: "hello", text_en: "Hello", text_kh: "សួស្តី", notes: "Greeting", created_at: "2026-10-08T00:00:00Z" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockFavs }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await listFavorites("http://localhost:8000", "user-token", fetcher);
    expect(result).toEqual(mockFavs);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/me/favorites",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer user-token" },
      }),
    );
  });

  it("addFavorite and removeFavorite manage user favorites", async () => {
    const savedItem = { id: "fav-2", label: "thanks", text_en: "Thank you", text_kh: "អរគុណ", notes: null, created_at: "2026-10-08T00:00:00Z" };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, status: 1, data: savedItem }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { removed: true, label: "thanks" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const added = await addFavorite(
      "http://localhost:8000",
      "user-token",
      "thanks",
      { text_en: "Thank you", text_kh: "អរគុណ" },
      fetcher,
    );
    expect(added).toEqual(savedItem);

    const removed = await removeFavorite("http://localhost:8000", "user-token", "thanks", fetcher);
    expect(removed).toBe(true);
  });

  it("getUserPreferences and updateUserPreferences fetch and merge account settings", async () => {
    const prefs = { theme: "dark", display_language: "km", voice_speed: 1.25 };
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: prefs }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true, data: { ...prefs, audio_chime: true } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const getResult = await getUserPreferences("http://localhost:8000", "user-token", fetcher);
    expect(getResult).toEqual(prefs);

    const updated = await updateUserPreferences(
      "http://localhost:8000",
      "user-token",
      { audio_chime: true },
      fetcher,
    );
    expect(updated).toEqual({ ...prefs, audio_chime: true });
  });

  it("submitPredictionFeedback submits user error report and correction", async () => {
    const feedbackResult = {
      id: "fb-1",
      predicted_label: "hello",
      suggested_label: "goodbye",
      model_version: "v1.0.0",
      confidence: 0.8,
      reason: "Hand wave moved horizontally",
      rating: 3,
      input_mode: "camera",
      created_at: "2026-10-08T00:00:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: feedbackResult }), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await submitPredictionFeedback(
      "http://localhost:8000",
      {
        predicted_label: "hello",
        suggested_label: "goodbye",
        model_version: "v1.0.0",
        confidence: 0.8,
        reason: "Hand wave moved horizontally",
        rating: 3,
        input_mode: "camera",
      },
      "user-token",
      fetcher,
    );

    expect(result).toEqual(feedbackResult);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/feedback",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer user-token",
        },
      }),
    );
  });

  it("cancelTrainingJob posts cancel trigger to training jobs endpoint", async () => {
    const cancelledJob = {
      id: "job-1",
      state: "cancelled",
      model_version: "v2",
      dataset_title: "Dataset 1",
      created_at: "2026-10-08T00:00:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: cancelledJob, message: "Job cancelled" }), {
        status: 202,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await cancelTrainingJob("http://localhost:8000", "admin-token", "job-1", fetcher);
    expect(result).toEqual(cancelledJob);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/jobs/job-1/cancel",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer admin-token",
        },
      }),
    );
  });

  it("deleteModelVersion sends DELETE request to admin models endpoint", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { version: "signmate_v2", deleted: true } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await deleteModelVersion("http://localhost:8000", "admin-token", "signmate_v2", fetcher);
    expect(result).toEqual({ version: "signmate_v2", deleted: true });
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/signmate_v2",
      expect.objectContaining({
        method: "DELETE",
        headers: {
          Authorization: "Bearer admin-token",
        },
      }),
    );
  });

  it("deleteModelVersion throws error on failed response", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Cannot delete the currently active model" }), {
        status: 409,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      deleteModelVersion("http://localhost:8000", "admin-token", "signmate_v1", fetcher),
    ).rejects.toThrow("Cannot delete the currently active model");
  });

  it("getTrainingJobEvaluation fetches evaluation report for a training job", async () => {
    const mockEval = {
      job_id: "job-123",
      model_version: "signmate_v3",
      dataset_title: "Core Dataset",
      metrics: { test_accuracy: 0.91, num_classes: 15 },
      quality_gate: {
        passed: true,
        status: "passed",
        checks: [
          { name: "test_accuracy", passed: true, threshold: 0.7, observed: 0.91 },
        ],
      },
      completed_at: "2026-10-08T18:00:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: mockEval }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getTrainingJobEvaluation("http://localhost:8000", "admin-token", "job-123", fetcher);
    expect(result).toEqual(mockEval);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/jobs/job-123/evaluation",
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer admin-token",
        },
      }),
    );
  });

  it("getTrainingJobEvaluation throws error on non-ok response", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Training job not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      getTrainingJobEvaluation("http://localhost:8000", "admin-token", "missing-job", fetcher),
    ).rejects.toThrow("Training job not found");
  });

  it("rollbackModelVersion posts to admin rollback endpoint and returns restored model", async () => {
    const mockRolledBackModel = {
      version: "signmate_v1",
      status: "active" as const,
      is_previous: false,
      source: "upload",
      num_classes: 2,
      test_accuracy: 0.92,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: mockRolledBackModel,
          message: "Successfully rolled back to model signmate_v1",
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const result = await rollbackModelVersion("http://localhost:8000", "admin-token", fetcher);
    expect(result.data).toEqual(mockRolledBackModel);
    expect(result.message).toBe("Successfully rolled back to model signmate_v1");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/rollback",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer admin-token",
        },
      }),
    );
  });

  it("rollbackModelVersion throws descriptive error when no previous version exists", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "No previous model version available for rollback" }), {
        status: 409,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      rollbackModelVersion("http://localhost:8000", "admin-token", fetcher),
    ).rejects.toThrow("No previous model version available for rollback");
  });

  it("getTrainingJobEvents fetches chronological events for a training job", async () => {
    const mockEvents = [
      {
        id: "ev-1",
        job_id: "job-100",
        sequence: 1,
        stage: "queued",
        message: "Job queued for processing",
        details: null,
        created_at: "2026-10-09T01:00:00Z",
      },
      {
        id: "ev-2",
        job_id: "job-100",
        sequence: 2,
        stage: "started",
        message: "Worker claimed job",
        details: null,
        created_at: "2026-10-09T01:00:05Z",
      },
      {
        id: "ev-3",
        job_id: "job-100",
        sequence: 3,
        stage: "succeeded",
        message: "Model training completed successfully",
        details: { metrics: { test_accuracy: 0.94 } },
        created_at: "2026-10-09T01:02:10Z",
      },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: mockEvents }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getTrainingJobEvents("http://localhost:8000", "admin-token", "job-100", fetcher);
    expect(result).toEqual(mockEvents);
    expect(result).toHaveLength(3);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/jobs/job-100/events",
      expect.objectContaining({
        method: "GET",
        headers: {
          Authorization: "Bearer admin-token",
        },
      }),
    );
  });

  it("getTrainingJobEvents throws error on non-ok response", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Training job not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      getTrainingJobEvents("http://localhost:8000", "admin-token", "missing-job", fetcher),
    ).rejects.toThrow("Training job not found");
  });

  it("submitResearcherTrainingJob posts to researcher training endpoint with 202 accepted", async () => {
    const queuedJob = {
      id: "job-research-1",
      state: "queued",
      dataset_version_id: "ver-123",
      model_version: "cadt20-exp-v1",
      created_at: "2026-10-11T20:00:00Z",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: queuedJob }), {
        status: 202,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await submitResearcherTrainingJob(
      "http://localhost:8000",
      "researcher-token",
      { dataset_version_id: "ver-123", model_version: "cadt20-exp-v1" },
      fetcher,
    );

    expect(result).toEqual(queuedJob);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/jobs",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer researcher-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dataset_version_id: "ver-123", model_version: "cadt20-exp-v1" }),
      }),
    );
  });

  it("submitResearcherTrainingJob throws on error response", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Dataset is not eligible for training" }), {
        status: 422,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      submitResearcherTrainingJob(
        "http://localhost:8000",
        "researcher-token",
        { dataset_version_id: "ver-draft", model_version: "cadt20-exp-v1" },
        fetcher,
      ),
    ).rejects.toThrow("Dataset is not eligible for training");
  });

  it("submitResearcherTrainingJob supports train_all multi-dataset mode", async () => {
    const multiJob = {
      id: "job-all-datasets-1",
      state: "queued",
      model_version: "all-cadt20-v1",
      dataset: {
        title: "All Eligible Datasets (3 collections)",
        sample_count: 850,
        train_all: true,
      },
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: multiJob }), {
        status: 202,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await submitResearcherTrainingJob(
      "http://localhost:8000",
      "researcher-token",
      { train_all: true, model_version: "all-cadt20-v1" },
      fetcher,
    );

    expect(result).toEqual(multiJob);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/jobs",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ train_all: true, model_version: "all-cadt20-v1" }),
      }),
    );
  });

  it("createTrainingJob supports admin train_all with multiple dataset IDs", async () => {
    const adminJob = {
      id: "job-admin-all-1",
      state: "queued",
      model_version: "admin-all-v1",
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: adminJob }), {
        status: 202,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await createTrainingJob(
      "http://localhost:8000",
      "admin-token",
      { train_all: true, dataset_version_ids: ["ds-1", "ds-2"], model_version: "admin-all-v1" },
      fetcher,
    );

    expect(result).toEqual(adminJob);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/jobs",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ train_all: true, dataset_version_ids: ["ds-1", "ds-2"], model_version: "admin-all-v1" }),
      }),
    );
  });

  it("getEligibleTrainingDatasets fetches eligible datasets list", async () => {
    const eligibleData = {
      items: [
        { id: "ds-1", title: "PoliceAI", sample_count: 588 },
        { id: "ds-2", title: "Medical", sample_count: 120 },
      ],
      total_datasets: 2,
      total_samples: 708,
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: eligibleData }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getEligibleTrainingDatasets("http://localhost:8000", "admin-token", fetcher);
    expect(result).toEqual(eligibleData);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/eligible-datasets",
      expect.objectContaining({
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("listResearcherTrainingJobs fetches jobs from researcher endpoint", async () => {
    const jobs = [
      { id: "job-1", state: "queued", model_version: "cadt20-v1" },
      { id: "job-2", state: "succeeded", model_version: "cadt20-v2" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: jobs }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await listResearcherTrainingJobs("http://localhost:8000", "researcher-token", 25, fetcher);
    expect(result).toEqual(jobs);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/jobs?limit=25",
      expect.objectContaining({
        headers: { Authorization: "Bearer researcher-token" },
      }),
    );
  });

  it("getResearcherTrainingJob fetches single job by id", async () => {
    const job = { id: "job-10", state: "running", model_version: "cadt20-v1" };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: job }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getResearcherTrainingJob("http://localhost:8000", "researcher-token", "job-10", fetcher);
    expect(result).toEqual(job);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/jobs/job-10",
      expect.objectContaining({
        headers: { Authorization: "Bearer researcher-token" },
      }),
    );
  });

  it("getResearcherTrainingJobEvents fetches events for researcher job", async () => {
    const events = [
      { id: "ev-1", job_id: "job-10", sequence: 1, stage: "dataset_validation", message: "Dataset loaded", created_at: "2026-10-11T20:00:00Z" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: events }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getResearcherTrainingJobEvents("http://localhost:8000", "researcher-token", "job-10", fetcher);
    expect(result).toEqual(events);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/jobs/job-10/events",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer researcher-token" },
      }),
    );
  });

  it("getModelCandidates fetches candidates with optional status filter", async () => {
    const candidates = [
      { id: "cand-1", model_version: "v2", candidate_status: "pending_approval", created_at: "2026-10-09T00:00:00Z" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: candidates }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getModelCandidates("http://localhost:8000", "admin-token", "pending_approval", fetcher);
    expect(result).toEqual(candidates);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/candidates?status=pending_approval",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("getModelCandidate fetches single candidate by ID", async () => {
    const candidate = { id: "cand-1", model_version: "v2", candidate_status: "pending_approval", created_at: "2026-10-09T00:00:00Z" };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: candidate }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getModelCandidate("http://localhost:8000", "admin-token", "cand-1", fetcher);
    expect(result).toEqual(candidate);
  });

  it("approveModelCandidate posts approval", async () => {
    const approved = { id: "cand-1", candidate_status: "approved" };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: approved }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await approveModelCandidate("http://localhost:8000", "admin-token", "cand-1", fetcher);
    expect(result).toEqual(approved);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/candidates/cand-1/approve",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("rejectModelCandidate posts rejection with reason", async () => {
    const rejected = { id: "cand-1", candidate_status: "rejected", rejection_reason: "Low accuracy" };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: rejected }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await rejectModelCandidate("http://localhost:8000", "admin-token", "cand-1", "Low accuracy", fetcher);
    expect(result).toEqual(rejected);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/candidates/cand-1/reject",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token", "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Low accuracy" }),
      }),
    );
  });

  it("getCadt38PromotionReport fetches CADT38 report", async () => {
    const report = {
      ready: false,
      minimums: { verified_videos: 30, signers: 5, approved_unique_frames: 100 },
      candidates: [],
      blocked_candidates: [],
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: report }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getCadt38PromotionReport("http://localhost:8000", "admin-token", fetcher);
    expect(result).toEqual(report);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/candidates/cadt38-promotion",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("listModelReleases fetches list with optional state and pagination params", async () => {
    const releases = [
      { id: "rel-1", model_version: "v1", state: "active", events_count: 1, created_at: "2026-09-24T00:00:00Z" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: releases }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await listModelReleases("http://localhost:8000", "admin-token", "active", 50, 0, fetcher);
    expect(result).toEqual(releases);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/releases?state=active&limit=50&offset=0",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("getModelRelease fetches release detail by identifier", async () => {
    const release = { id: "rel-1", model_version: "v1", state: "active", events: [] };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: release }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getModelRelease("http://localhost:8000", "rel-1", "admin-token", fetcher);
    expect(result).toEqual(release);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/releases/rel-1",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("retireModelRelease posts retirement reason to the retire endpoint", async () => {
    const retired = { id: "rel-2", model_version: "v2", state: "retired", retirement_reason: "Deprecated architecture" };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: retired, message: "Model release retired" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await retireModelRelease(
      "http://localhost:8000",
      "admin-token",
      "rel-2",
      { reason: "Deprecated architecture" },
      fetcher,
    );
    expect(result).toEqual({ data: retired, message: "Model release retired" });
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/releases/rel-2/retire",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token", "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Deprecated architecture" }),
      }),
    );
  });

  it("getModelReleaseEvents fetches chronological audit events", async () => {
    const events = [
      { id: "evt-1", release_id: "rel-1", event_type: "activated", created_at: "2026-09-24T00:00:00Z" },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: events }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await getModelReleaseEvents("http://localhost:8000", "rel-1", "admin-token", fetcher);
    expect(result).toEqual(events);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/models/releases/rel-1/events",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("getAdminContactMessages fetches contact inquiries with pagination", async () => {
    const mockMessages = [
      {
        id: "msg-1",
        user_id: "anonymous",
        sender_name: "Test Visitor",
        sender_email: "visitor@example.com",
        subject: "Question about SignMate",
        message: "Hello team!",
        created_at: "2026-10-14T00:00:00Z",
      },
    ];
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            items: mockMessages,
            total: 1,
            page: 1,
            limit: 50,
          },
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const result = await getAdminContactMessages(
      "http://localhost:8000",
      { page: 1, limit: 50 },
      "admin-token",
      fetcher,
    );

    expect(result.items).toHaveLength(1);
    expect(result.items[0].sender_name).toBe("Test Visitor");
    expect(result.total).toBe(1);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/contact-messages?page=1&limit=50",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("deleteAdminContactMessage deletes message by id", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Contact message deleted",
          data: { id: "msg-1" },
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      ),
    );

    const result = await deleteAdminContactMessage(
      "http://localhost:8000",
      "msg-1",
      "admin-token",
      fetcher,
    );

    expect(result).toBe(true);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/contact-messages/msg-1",
      expect.objectContaining({
        method: "DELETE",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("replyToAdminContactMessage posts the reply and returns the saved result", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          message: "Reply sent",
          data: { id: "msg-1", reply_message: "Thanks!", replied_at: "2026-10-15T00:00:00Z" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const result = await replyToAdminContactMessage(
      "http://localhost:8000",
      "msg-1",
      "Thanks!",
      "admin-token",
      fetcher,
    );

    expect(result.reply_message).toBe("Thanks!");
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/contact-messages/msg-1/reply",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer admin-token" },
        body: JSON.stringify({ message: "Thanks!" }),
      }),
    );
  });

  it("replyToAdminContactMessage surfaces the server error when the email fails", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Reply email could not be sent" }), {
        status: 502,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(
      replyToAdminContactMessage("http://localhost:8000", "msg-1", "Thanks!", "admin-token", fetcher),
    ).rejects.toThrow("Reply email could not be sent");
  });

  it("testModelPrediction posts landmarks and optional modelVersion returning candidates and latency", async () => {
    const mockResult = {
      success: true,
      text: "hello",
      khmer_text: "ជំរាបសួរ",
      category: "greeting",
      confidence: 0.95,
      model: "candidate-v3",
      top_candidates: [
        { label: "hello", text: "Hello", khmer_text: "ជំរាបសួរ", confidence: 0.95 },
        { label: "thank_you", text: "Thank You", khmer_text: "អរគុណ", confidence: 0.04 },
      ],
      latency_ms: 12.4,
    };

    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockResult), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    const landmarks = [[[0.1, 0.2, 0.3]]];
    const result = await testModelPrediction(
      "http://localhost:8000",
      landmarks,
      "test-token",
      "candidate-v3",
      fetcher
    );

    expect(result).toEqual(mockResult);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/predictions/test",
      expect.objectContaining({
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer test-token",
        },
        body: JSON.stringify({
          landmarks,
          model_version: "candidate-v3",
        }),
      })
    );
  });

  it("testModelPrediction throws detail message on failure", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Model artifact not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      })
    );

    await expect(
      testModelPrediction("http://localhost:8000", [[[0.1, 0.2, 0.3]]], undefined, "invalid-ver", fetcher)
    ).rejects.toThrow("Model artifact not found");
  });

  it("getCandidateBenchmark fetches benchmark comparison data", async () => {
    const mockBenchmark = {
      candidate_id: "cand-123",
      candidate_model_version: "cadt38-v2-candidate",
      active_model_version: "cadt38-v1",
      candidate_accuracy: 0.89,
      active_accuracy: 0.83,
      accuracy_delta: 0.06,
      candidate_samples: 1450,
      active_samples: 1200,
      samples_delta: 250,
      verdict: "promotable",
      recommendation: "PROMOTE_RECOMMENDED",
      quality_gates: [
        { key: "accuracy_threshold", title: "Min Accuracy", passed: true, detail: "89.0%" },
        { key: "regression_check", title: "Regression Check", passed: true, detail: "+6.0%" },
        { key: "class_coverage", title: "Coverage", passed: true, detail: "20 classes" },
        { key: "artifact_integrity", title: "Artifact Hash", passed: true, detail: "SHA-256 verified" },
      ],
      class_matrix: [
        { label: "hello", english_name: "Hello", khmer_name: "ជំរាបសួរ", active_samples: 50, candidate_samples: 65, sample_delta: 15, status: "improved" },
      ],
    };

    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: mockBenchmark }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    const result = await getCandidateBenchmark("http://localhost:8000", "admin-token", "cand-123", fetcher);
    expect(result).toEqual(mockBenchmark);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/candidates/cand-123/benchmark",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      })
    );
  });

  it("getCandidateBenchmark throws error on failure", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "Candidate not found" }), {
        status: 404,
        headers: { "content-type": "application/json" },
      })
    );

    await expect(
      getCandidateBenchmark("http://localhost:8000", "admin-token", "cand-999", fetcher)
    ).rejects.toThrow("Candidate not found");
  });

  it("sendTestNotification dispatches dataset and training test emails", async () => {
    const { sendTestNotification } = await import("./api");
    const mockResponse = {
      smtp_configured: true,
      delivered: true,
      recipient: "admin@signmate.app",
      message: "Test training notification email dispatched successfully.",
    };

    const fetcher = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify(mockResponse), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const result = await sendTestNotification("http://localhost:8000", "admin-token", "training", "admin@signmate.app", fetcher);
    expect(result).toEqual(mockResponse);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/training/admin/notifications/test?recipient=admin%40signmate.app",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );

    const datasetResult = await sendTestNotification("http://localhost:8000", "admin-token", "dataset", undefined, fetcher);
    expect(datasetResult).toEqual(mockResponse);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/datasets/admin/notifications/test",
      expect.objectContaining({
        method: "POST",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });

  it("getAdminPredictionFeedback fetches user feedback triage summary", async () => {
    const { getAdminPredictionFeedback } = await import("./api");
    const mockSummary = {
      items: [],
      total_reports: 3,
      average_rating: 3.5,
      top_misclassifications: [{ predicted_label: "pen", suggested_label: "blue_pen", count: 2 }],
    };

    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: mockSummary }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    const res = await getAdminPredictionFeedback("http://localhost:8000", "admin-token", 25, fetcher);
    expect(res).toEqual(mockSummary);
    expect(fetcher).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/admin/predictions/feedback?limit=25",
      expect.objectContaining({
        method: "GET",
        headers: { Authorization: "Bearer admin-token" },
      }),
    );
  });
});






