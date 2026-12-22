import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ModelDriftHealthCard } from "./model-drift-health-card";

describe("ModelDriftHealthCard", () => {
  it("renders the Admin Model Health & Drift observability header and controls", () => {
    const html = renderToStaticMarkup(
      <ModelDriftHealthCard apiUrl="http://localhost:8000" token="test-token" />,
    );
    expect(html).toContain("Model Health &amp; Drift Observability");
    expect(html).toContain("7d");
    expect(html).toContain("30d");
    expect(html).toContain("Refresh");
  });
});
