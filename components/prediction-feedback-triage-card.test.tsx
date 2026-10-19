import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PredictionFeedbackTriageCard } from "./prediction-feedback-triage-card";

vi.mock("@/components/language-provider", () => ({
  useLanguage: () => ({ language: "en" }),
}));

describe("PredictionFeedbackTriageCard", () => {
  it("renders the prediction feedback and misclassification triage card header and mode filters", () => {
    const html = renderToStaticMarkup(
      <PredictionFeedbackTriageCard
        apiUrl="http://localhost:8000"
        token="test-admin-token"
      />,
    );

    expect(html).toContain("User Prediction Feedback &amp; Misclassification Triage");
    expect(html).toContain("Total User Reports");
    expect(html).toContain("Avg User Rating");
    expect(html).toContain("Top Confused Sign Pair");
    expect(html).toContain("All Modes");
  });
});
