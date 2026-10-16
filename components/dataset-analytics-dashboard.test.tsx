import { describe, expect, it } from "vitest";
import { DatasetAnalyticsDashboard } from "./dataset-analytics-dashboard";

describe("DatasetAnalyticsDashboard", () => {
  it("is exported as a React component function", () => {
    expect(typeof DatasetAnalyticsDashboard).toBe("function");
  });
});
