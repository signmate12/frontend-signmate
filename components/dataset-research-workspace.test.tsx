import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DatasetResearchWorkspace } from "./dataset-research-workspace";
import { LanguageProvider } from "./language-provider";
import { datasetCopy } from "@/lib/dataset-copy";

describe("DatasetResearchWorkspace", () => {
  it("exports DatasetResearchWorkspace component function", () => {
    expect(typeof DatasetResearchWorkspace).toBe("function");
  });

  it("renders streamlined pipeline with 4 clean steps without validation blocker", () => {
    const html = renderToStaticMarkup(
      <LanguageProvider>
        <DatasetResearchWorkspace token="mock-test-token" />
      </LanguageProvider>
    );

    const copy = datasetCopy.en;

    // Verify the 4 clean steps are present in the workflow
    expect(html).toContain(copy.newDataset);
    expect(html).toContain(copy.samplesExplorer);
    expect(html).toContain(copy.trainModel);
    // & is HTML-encoded as &amp;
    expect(html).toContain(copy.datasetHealthAnalytics.replace("&", "&amp;"));

    // Verify "Validation" is NOT in the stepper as a step
    expect(html).toContain("Step 1 of 4");
    expect(html).not.toContain("Step 4 of 4");

    // Verify clean single-step direct upload inputs exist without multi-step clutter
    expect(html).toContain(copy.uploadModeZip);
    expect(html).toContain(copy.uploadModeUrl);
    expect(html).toContain(copy.dragAndDropZip);
    expect(html).toContain(copy.downloadStarterZip);
    expect(html).toContain("signmate-dataset-template.zip");
    expect(html).not.toContain("Multi-Step");
  });
});
