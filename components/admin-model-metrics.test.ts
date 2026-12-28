import { describe, expect, it } from "vitest";
import { hasActiveUploadedModel } from "./admin-portal-suite";
import type { ActiveModelInfo } from "@/lib/api";

describe("hasActiveUploadedModel", () => {
  it("returns false when modelInfo is null", () => {
    expect(hasActiveUploadedModel(null)).toBe(false);
  });

  it("returns false when status is unloaded with 0 classes even if a default version is set", () => {
    const unloaded: ActiveModelInfo = {
      model_version: "test_v2",
      labels: [],
      num_classes: 0,
      feature_dimension: 3780,
      frame_window: 30,
      status: "unloaded",
      test_accuracy: null,
    };
    expect(hasActiveUploadedModel(unloaded)).toBe(false);
  });

  it("returns false when status is active but num_classes is 0", () => {
    const emptyActive: ActiveModelInfo = {
      model_version: "signmate-v1",
      labels: [],
      num_classes: 0,
      feature_dimension: 63,
      frame_window: 30,
      status: "active",
      test_accuracy: 0.91,
    };
    expect(hasActiveUploadedModel(emptyActive)).toBe(false);
  });

  it("returns true when an active model with classes is loaded, with or without test_accuracy", () => {
    const activeWithoutAcc: ActiveModelInfo = {
      model_version: "signmate-kh-v1",
      labels: ["hello", "thank_you"],
      num_classes: 2,
      feature_dimension: 3780,
      frame_window: 30,
      status: "active",
      test_accuracy: null,
    };
    const activeWithAcc: ActiveModelInfo = {
      ...activeWithoutAcc,
      test_accuracy: 0.942,
    };
    expect(hasActiveUploadedModel(activeWithoutAcc)).toBe(true);
    expect(hasActiveUploadedModel(activeWithAcc)).toBe(true);
  });
});
