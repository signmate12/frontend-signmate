"use client";

import { useMemo, useState } from "react";
import { Activity, Grid3x3, TrendingUp } from "lucide-react";
import type { FineTuningSummary } from "@/lib/api";

export type ConfusionMatrixData = {
  labels: string[];
  matrix: number[][];
};

type Props = {
  confusionMatrix?: ConfusionMatrixData | null;
  fineTuning?: FineTuningSummary | null;
  language?: string;
  theme?: "light-dark" | "dark";
};

export function EvaluationMatrixVisuals({
  confusionMatrix,
  fineTuning,
  language = "en",
  theme = "light-dark",
}: Props) {
  const [showAllClasses, setShowAllClasses] = useState(false);

  const history = useMemo(
    () => (fineTuning?.enabled && Array.isArray(fineTuning.history) ? fineTuning.history : []),
    [fineTuning],
  );

  // Filter confusion matrix to classes with non-zero test support or predictions, sorted by support desc
  const filteredMatrix = useMemo(() => {
    if (!confusionMatrix?.labels?.length || !confusionMatrix?.matrix?.length) return null;
    const { labels, matrix } = confusionMatrix;
    const activeIndices = labels
      .map((_, i) => {
        const rowSum = (matrix[i] || []).reduce((acc, v) => acc + (Number(v) || 0), 0);
        const colSum = matrix.reduce((acc, r) => acc + (Number(r?.[i]) || 0), 0);
        return { index: i, support: rowSum, total: rowSum + colSum };
      })
      .filter((item) => item.total > 0)
      .sort((a, b) => b.support - a.support || b.total - a.total);

    if (activeIndices.length === 0) return null;
    const limit = showAllClasses ? activeIndices.length : Math.min(12, activeIndices.length);
    const chosen = activeIndices.slice(0, limit);
    const subLabels = chosen.map((c) => labels[c.index]);
    const subRows = chosen.map((r) => chosen.map((c) => Number(matrix[r.index]?.[c.index] || 0)));
    const maxVal = Math.max(1, ...subRows.flat());
    return {
      labels: subLabels,
      rows: subRows,
      maxVal,
      totalActive: activeIndices.length,
    };
  }, [confusionMatrix, showAllClasses]);

  if (history.length === 0 && !filteredMatrix) {
    return null;
  }

  const cardClass =
    theme === "dark"
      ? "p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3"
      : "p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-3";

  const headingClass =
    theme === "dark"
      ? "text-xs font-bold uppercase tracking-wider text-slate-300 font-mono flex items-center gap-1.5"
      : "text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 font-mono flex items-center gap-1.5";

  const mutedClass = theme === "dark" ? "text-slate-400" : "text-slate-500 dark:text-slate-400";

  // SVG chart coordinates for Fine-Tuning Epoch Curve
  const chartWidth = 460;
  const chartHeight = 148;
  const padL = 36;
  const padR = 36;
  const padT = 14;
  const padB = 24;
  const innerW = chartWidth - padL - padR;
  const innerH = chartHeight - padT - padB;

  const maxLoss = Math.max(0.01, ...history.map((p) => p.train_loss));
  const minLoss = Math.min(...history.map((p) => p.train_loss), 0);
  const lossSpan = Math.max(1e-4, maxLoss - minLoss);

  const accPoints = history
    .map((pt, i) => {
      const x = padL + (history.length === 1 ? innerW / 2 : (i / (history.length - 1)) * innerW);
      const y = padT + (1 - Math.max(0, Math.min(1, pt.val_accuracy))) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const lossPoints = history
    .map((pt, i) => {
      const x = padL + (history.length === 1 ? innerW / 2 : (i / (history.length - 1)) * innerW);
      const normLoss = (pt.train_loss - minLoss) / lossSpan;
      const y = padT + (1 - Math.max(0, Math.min(1, normLoss))) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <div className="space-y-3.5">
      {/* 1. Fine-Tuning Epoch Progress Chart */}
      {history.length > 0 && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className={headingClass}>
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {language === "kh"
                  ? "ក្រាហ្វការបង្វឹក Fine-Tuning តាម Epoch"
                  : "Fine-Tuning Epoch Progress (Val Accuracy vs Loss)"}
              </span>
            </h5>
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              {fineTuning?.epochs != null && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                  {fineTuning.epochs} epochs
                </span>
              )}
              {fineTuning?.learning_rate != null && (
                <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300/60 dark:border-slate-700">
                  LR {fineTuning.learning_rate}
                </span>
              )}
              {fineTuning?.best_epoch != null && fineTuning.best_epoch > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/20">
                  Best ep {fineTuning.best_epoch}
                </span>
              )}
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-36 select-none"
              role="img"
              aria-label="Fine-tuning epoch accuracy and loss curve"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = padT + (1 - t) * innerH;
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartWidth - padR}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={0.12}
                      strokeDasharray="3 3"
                    />
                    <text
                      x={padL - 5}
                      y={y + 3}
                      textAnchor="end"
                      fontSize="9"
                      fill="currentColor"
                      fillOpacity={0.55}
                      fontFamily="monospace"
                    >
                      {Math.round(t * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* Loss curve (slate dashed) */}
              {history.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#64748b"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                  points={lossPoints}
                />
              )}

              {/* Validation Accuracy curve (emerald solid) */}
              {history.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  points={accPoints}
                />
              )}

              {/* Points + X labels */}
              {history.map((pt, i) => {
                const x = padL + (history.length === 1 ? innerW / 2 : (i / (history.length - 1)) * innerW);
                const yAcc = padT + (1 - Math.max(0, Math.min(1, pt.val_accuracy))) * innerH;
                return (
                  <g key={pt.epoch}>
                    <circle cx={x} cy={yAcc} r="3" fill="#10b981">
                      <title>{`Epoch ${pt.epoch}: Val Acc ${(pt.val_accuracy * 100).toFixed(1)}%, Loss ${pt.train_loss.toFixed(4)}, MAE ${pt.val_mae.toFixed(4)}`}</title>
                    </circle>
                    <text
                      x={x}
                      y={chartHeight - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      fillOpacity={0.6}
                      fontFamily="monospace"
                    >
                      e{pt.epoch}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${mutedClass}`}>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-emerald-500 inline-block" />
                Val Accuracy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-slate-400 inline-block border-t border-dashed border-slate-400" />
                Train Loss
              </span>
            </div>
            {fineTuning?.baseline_val_accuracy != null && fineTuning?.tuned_val_accuracy != null && (
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                Val Acc: {(fineTuning.baseline_val_accuracy * 100).toFixed(1)}% →{" "}
                {(fineTuning.tuned_val_accuracy * 100).toFixed(1)}%
              </span>
            )}
          </div>
        </div>
      )}

      {/* 2. Confusion Matrix Heatmap */}
      {filteredMatrix && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h5 className={headingClass}>
              <Grid3x3 className="w-3.5 h-3.5 text-emerald-500" />
              <span>
                {language === "kh"
                  ? "ម៉ាទ្រីសភ័ន្តច្រឡំ (Confusion Matrix Heatmap)"
                  : "Confusion Matrix Heatmap (True vs Predicted)"}
              </span>
            </h5>
            <div className="flex items-center gap-2 text-[10px] font-mono">
              <span className={mutedClass}>
                Showing {filteredMatrix.labels.length}/{filteredMatrix.totalActive} tested classes
              </span>
              {filteredMatrix.totalActive > 12 && (
                <button
                  type="button"
                  onClick={() => setShowAllClasses((prev) => !prev)}
                  className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 cursor-pointer"
                >
                  {showAllClasses ? "Top 12" : "Show All"}
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto max-h-64">
            <table className="border-collapse text-[10px] font-mono">
              <thead>
                <tr>
                  <th className={`p-1.5 text-left sticky left-0 ${mutedClass}`}>True \ Pred</th>
                  {filteredMatrix.labels.map((lbl) => (
                    <th
                      key={`col-${lbl}`}
                      className={`p-1 text-center max-w-[54px] truncate font-semibold ${mutedClass}`}
                      title={`Predicted: ${lbl}`}
                    >
                      {lbl.replace(/^letter_/, "").slice(0, 7)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredMatrix.labels.map((rowLbl, rIdx) => (
                  <tr key={`row-${rowLbl}`}>
                    <td
                      className="p-1.5 pr-2 font-semibold whitespace-nowrap text-slate-700 dark:text-slate-200"
                      title={`True: ${rowLbl}`}
                    >
                      {rowLbl.replace(/^letter_/, "").slice(0, 11)}
                    </td>
                    {filteredMatrix.rows[rIdx].map((count, cIdx) => {
                      const isDiag = rIdx === cIdx;
                      const intensity = count > 0 ? Math.max(0.18, Math.min(0.85, count / filteredMatrix.maxVal)) : 0;
                      const bgStyle =
                        count === 0
                          ? undefined
                          : isDiag
                          ? { backgroundColor: `rgba(16, 185, 129, ${intensity})` }
                          : { backgroundColor: `rgba(244, 63, 94, ${Math.min(0.8, intensity + 0.15)})` };
                      return (
                        <td
                          key={`cell-${rIdx}-${cIdx}`}
                          style={bgStyle}
                          title={`True: ${rowLbl} | Pred: ${filteredMatrix.labels[cIdx]} | Count: ${count}`}
                          className={`p-1 text-center min-w-[28px] rounded-[3px] border border-slate-200/40 dark:border-slate-800/60 ${
                            count > 0
                              ? "text-white font-bold"
                              : "text-slate-400/50 dark:text-slate-600"
                          }`}
                        >
                          {count > 0 ? count : "·"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`flex items-center gap-3 text-[10px] font-mono ${mutedClass}`}>
            <span className="inline-flex items-center gap-1">
              <Activity className="w-3 h-3 text-emerald-500" />
              Green diagonal = Correct predictions
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-xs bg-rose-500/70 inline-block" />
              Red off-diagonal = Confusions
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
