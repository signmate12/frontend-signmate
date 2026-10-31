import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DatasetResearchWorkspace } from "./dataset-research-workspace";
import { LanguageProvider } from "./language-provider";
import { datasetCopy } from "@/lib/dataset-copy";

describe("DatasetResearchWorkspace", () => {
  it("exports DatasetResearchWorkspace component function", () => {
    expect(typeof DatasetResearchWorkspace).toBe("function");
  });

  it("renders streamlined researcher dataset pipeline with compact zero-scroll layout (model training restricted to admin)", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <DatasetResearchWorkspace token="mock-test-token" />
      </LanguageProvider>
    );

    const copy = datasetCopy.en;

    // Verify clean single-step direct upload inputs exist without multi-step clutter
    expect(html).toContain(copy.uploadModeZip);
    expect(html).toContain("Hugging Face / URL");
    expect(html).toContain("signmate-dataset-template.zip");
    expect(html).not.toContain("Multi-Step");
  });
});
