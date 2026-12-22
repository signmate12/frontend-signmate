"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getAdminModelDrift, type ModelDriftReport } from "@/lib/api";

export interface ModelDriftHealthCardProps {
  apiUrl: string;
  token?: string;
}

const HISTOGRAM_BUCKETS = [
  { key: "0.00-0.50", label: "0–50%", barClass: "bg-rose-500" },
  { key: "0.50-0.70", label: "50–70%", barClass: "bg-amber-500" },
  { key: "0.70-0.85", label: "70–85%", barClass: "bg-cyan-500" },
  { key: "0.85-1.00", label: "85–100%", barClass: "bg-emerald-500" },
] as const;

export function ModelDriftHealthCard({ apiUrl, token }: ModelDriftHealthCardProps) {
  const [days, setDays] = useState<number>(7);
  const [report, setReport] = useState<ModelDriftReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDrift = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminModelDrift(apiUrl, token, days);
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load model drift telemetry");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token, days]);

  useEffect(() => {
    void loadDrift();
  }, [loadDrift]);

  const maxBucket = report
    ? Math.max(1, ...HISTOGRAM_BUCKETS.map((b) => report.confidence_histogram[b.key] || 0))
    : 1;

  return (
    <div
      data-testid="model-drift-health-card"
      className="rounded-2xl bg-white dark:bg-[#161619] border border-[#E7E5E4] dark:border-zinc-800 shadow-2xs p-5 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Model Health &amp; Drift Observability
          </h3>
          {report && (
            <Badge variant="outline" className="text-[10px]">
              {report.total_inferences} inferences ({report.window_days}d)
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {[7, 30].map((windowDays) => (
            <button
              key={windowDays}
              type="button"
              onClick={() => setDays(windowDays)}
              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                days === windowDays
                  ? "border-[#115E59] bg-[#115E59] text-white"
                  : "border-[#E7E5E4] dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 bg-[#FAF9F6] dark:bg-zinc-900"
              }`}
            >
              {windowDays}d
            </button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading || !token}
            onClick={() => void loadDrift()}
            className="h-7 px-2 text-xs gap-1 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="text-xs text-rose-500 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
          {error}
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Avg Confidence</div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {Math.round(report.avg_confidence * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">non_signing Rate</div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {Math.round(report.non_signing_rate * 100)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Avg Latency</div>
              <div className="text-base font-bold text-slate-900 dark:text-white">
                {report.avg_latency_ms.toFixed(1)} ms
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Active Drift Alerts</div>
              <div className="text-base font-bold text-amber-500">
                {report.drift_alerts.length}
              </div>
            </div>
          </div>

          {report.drift_alerts.length > 0 && (
            <div className="space-y-1.5">
              {report.drift_alerts.map((alert, idx) => (
                <div
                  key={`${alert.code}-${alert.label || idx}`}
                  className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300"
                >
                  {alert.severity === "high" ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 text-rose-500" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
                  )}
                  <span>{alert.message}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Confidence Score Histogram
              </div>
              <div className="space-y-1.5">
                {HISTOGRAM_BUCKETS.map((bucket) => {
                  const count = report.confidence_histogram[bucket.key] || 0;
                  const pct = Math.round((count / maxBucket) * 100);
                  return (
                    <div key={bucket.key} className="flex items-center gap-2 text-[11px]">
                      <span className="w-16 font-mono text-slate-500">{bucket.label}</span>
                      <div className="flex-1 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${bucket.barClass}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-10 text-right font-mono text-slate-600 dark:text-slate-300">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Top Low-Confidence Signs (Auto-Prioritized)
              </div>
              {report.top_low_confidence_labels.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No recurring low-confidence signs recorded in the selected window.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {report.top_low_confidence_labels.slice(0, 6).map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between text-xs rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1.5"
                    >
                      <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-rose-500 font-semibold">
                        {item.low_confidence_count}/{item.total_count} low (
                        {Math.round(item.low_confidence_rate * 100)}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
