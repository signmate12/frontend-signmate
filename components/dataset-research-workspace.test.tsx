import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DatasetResearchWorkspace } from "./dataset-research-workspace";
import { LanguageProvider } from "./language-provider";
import { datasetCopy } from "@/lib/dataset-copy";

describe("DatasetResearchWorkspace", () => {
  it("exports DatasetResearchWorkspace component function", () => {
    expect(typeof DatasetResearchWorkspace).toBe("function");
  });

  it("renders streamlined researcher dataset pipeline with 3 clean steps (model training restricted to admin)", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <DatasetResearchWorkspace token="mock-test-token" />
      </LanguageProvider>
    );

    const copy = datasetCopy.en;

    // Verify the 3 clean steps are present in the researcher workflow
    expect(html).toContain(copy.newDataset);
    expect(html).toContain(copy.samplesExplorer);
    // & is HTML-encoded as &amp;
    expect(html).toContain(copy.datasetHealthAnalytics.replace("&", "&amp;"));

    // Verify "Train Model" and "Validation" are NOT in the researcher stepper
    expect(html).toContain("Step 1 of 3");
    expect(html).not.toContain("Step 1 of 4");
    expect(html).not.toContain("Step 3 of 3");

    // Verify clean single-step direct upload inputs exist without multi-step clutter
    expect(html).toContain(copy.uploadModeZip);
    expect(html).toContain(copy.uploadModeUrl);
    expect(html).toContain(copy.dragAndDropZip);
    expect(html).toContain(copy.downloadStarterZip);
    expect(html).toContain("signmate-dataset-template.zip");
    expect(html).not.toContain("Multi-Step");
  });
});
