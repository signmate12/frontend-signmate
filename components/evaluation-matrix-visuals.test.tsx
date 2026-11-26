import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EvaluationMatrixVisuals } from "./evaluation-matrix-visuals";

describe("EvaluationMatrixVisuals", () => {
  it("renders fine-tuning epoch curve and confusion matrix heatmap", () => {
    const html = renderToStaticMarkup(
      <EvaluationMatrixVisuals
        fineTuning={{
          enabled: true,
          optimizer: "adam_cosine",
          epochs: 60,
          best_epoch: 50,
          learning_rate: 0.008,
          baseline_val_accuracy: 0.85,
          tuned_val_accuracy: 0.93,
          history: [
            { epoch: 1, train_loss: 1.2, val_accuracy: 0.86, val_macro_f1: 0.56, val_mae: 0.09, lr: 0.008 },
            { epoch: 50, train_loss: 0.35, val_accuracy: 0.93, val_macro_f1: 0.71, val_mae: 0.094, lr: 0.001 },
          ],
        }}
        confusionMatrix={{
          labels: ["hello", "yes"],
          matrix: [
            [18, 2],
            [1, 19],
          ],
        }}
      />,
    );

    expect(html).toContain("Fine-Tuning Epoch Progress");
    expect(html).toContain("60 epochs");
    expect(html).toContain("Confusion Matrix Heatmap");
    expect(html).toContain("hello");
    expect(html).toContain("yes");
  });
});
