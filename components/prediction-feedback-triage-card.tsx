"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Flag,
  RefreshCw,
  Download,
  ArrowRight,
  Star,
  AlertTriangle,
  CheckCircle2,
  Camera,
  Image as ImageIcon,
  Video,
  Loader2,
  Check,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  getAdminPredictionFeedback,
  promoteAdminPredictionFeedback,
  updateAdminPredictionFeedbackStatus,
  type PredictionFeedbackSummary,
} from "@/lib/api";

interface PredictionFeedbackTriageCardProps {
  apiUrl: string;
  token?: string;
}

export function PredictionFeedbackTriageCard({
  apiUrl,
  token,
}: PredictionFeedbackTriageCardProps) {
  const { language } = useLanguage();
  const [summary, setSummary] = useState<PredictionFeedbackSummary>({
    items: [],
    total_reports: 0,
    average_rating: null,
    top_misclassifications: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [promotingId, setPromotingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modeFilter, setModeFilter] = useState<"all" | "camera" | "image" | "video">("all");

  const loadFeedback = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await getAdminPredictionFeedback(apiUrl, token, 50);
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load prediction feedback");
    } finally {
      setIsLoading(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    void loadFeedback();
  }, [loadFeedback]);

  const handleStatusUpdate = async (
    feedbackId: string,
    newStatus: "resolved" | "dismissed" | "pending",
  ) => {
    if (!token) return;
    setUpdatingId(feedbackId);
    try {
      await updateAdminPredictionFeedbackStatus(apiUrl, token, feedbackId, newStatus);
      setSummary((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === feedbackId ? { ...item, status: newStatus } : item,
        ),
      }));
      toast.success(
        newStatus === "resolved"
          ? language === "kh"
            ? "បានកត់ត្រាថាបានដោះស្រាយ និងដាក់ចូលការបណ្តុះបណ្តាលឡើងវិញ"
            : "Marked as resolved for active-learning retraining"
          : language === "kh"
          ? "បានច្រានចោលរបាយការណ៍"
          : "Feedback report dismissed",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update feedback status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePromote = async (feedbackId: string) => {
    if (!token) return;
    setPromotingId(feedbackId);
    try {
      const res = await promoteAdminPredictionFeedback(apiUrl, token, feedbackId);
      setSummary((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === feedbackId
            ? { ...item, status: "resolved", promoted_sample_id: res.promoted_sample_id }
            : item,
        ),
      }));
      toast.success(
        language === "kh"
          ? `បានបញ្ចូល "${res.label}" ទៅក្នុងសំណុំទិន្នន័យ community-feedback ដោយជោគជ័យ`
          : `Promoted "${res.label}" into community-feedback staging dataset`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to promote feedback sample");
    } finally {
      setPromotingId(null);
    }
  };

  const filteredItems = useMemo(() => {
    if (modeFilter === "all") return summary.items;
    return summary.items.filter(
      (item) => (item.input_mode || "camera").toLowerCase() === modeFilter,
    );
  }, [summary.items, modeFilter]);

  const handleExportCsv = () => {
    if (filteredItems.length === 0) return;
    const headers = [
      "id",
      "created_at",
      "input_mode",
      "predicted_label",
      "suggested_label",
      "confidence_pct",
      "rating",
      "status",
      "model_version",
      "reason",
    ];
    const rows = filteredItems.map((item) => [
      `"${(item.id || "").replace(/"/g, '""')}"`,
      `"${(item.created_at || "").replace(/"/g, '""')}"`,
      `"${(item.input_mode || "camera").replace(/"/g, '""')}"`,
      `"${(item.predicted_label || "").replace(/"/g, '""')}"`,
      `"${(item.suggested_label || "").replace(/"/g, '""')}"`,
      item.confidence != null ? Math.round(item.confidence * 100) : "",
      item.rating ?? "",
      `"${(item.status || "pending").replace(/"/g, '""')}"`,
      `"${(item.model_version || "").replace(/"/g, '""')}"`,
      `"${(item.reason || "").replace(/"/g, '""')}"`,
    ]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "signmate-prediction-feedback-triage.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      language === "kh"
        ? "បានទាញយករបាយការណ៍មតិកែលម្អ CSV"
        : "Prediction feedback triage CSV exported",
    );
  };

  return (
    <Card
      data-testid="prediction-feedback-triage-card"
      className="rounded-3xl border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#080c18] shadow-xs overflow-hidden"
    >
      <CardHeader className="pb-4 border-b border-slate-100 dark:border-slate-800/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flag className="w-4 h-4 text-rose-500" />
              <span>
                {language === "kh"
                  ? "ការវិភាគកំហុសការទស្សន៍ទាយ និងមតិកែលម្អអ្នកប្រើប្រាស់"
                  : "User Prediction Feedback & Misclassification Triage"}
              </span>
            </CardTitle>
            <CardDescription className="text-xs text-slate-500 dark:text-slate-400">
              {language === "kh"
                ? "តាមដានកាយវិការដែលអ្នកប្រើប្រាស់បានរាយការណ៍ថាច្រឡំ ដើម្បីកែលម្អទិន្នន័យបណ្តុះបណ្តាល AI"
                : "Active-learning triage queue aggregating end-user sign corrections and confused class pairs"}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {filteredItems.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                className="h-8 text-xs rounded-xl border-slate-200 dark:border-slate-800 gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ទាញយក CSV" : "Export CSV"}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadFeedback()}
              disabled={isLoading}
              className="h-8 text-xs rounded-xl border-slate-200 dark:border-slate-800 gap-1.5 cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              <span>{language === "kh" ? "ផ្ទុកឡើងវិញ" : "Refresh"}</span>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-5">
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Top Summary KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {language === "kh" ? "របាយការណ៍សរុប" : "Total User Reports"}
            </p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {summary.total_reports}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {language === "kh" ? "ពិន្ទុវាយតម្លៃមធ្យម" : "Avg User Rating"}
            </p>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-2xl font-black text-amber-500">
                {summary.average_rating != null ? summary.average_rating.toFixed(1) : "—"}
              </span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="text-xs text-slate-400">/ 5.0</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {language === "kh" ? "គូកាយវិការដែលច្រឡំញឹកញាប់បំផុត" : "Top Confused Sign Pair"}
            </p>
            {summary.top_misclassifications.length > 0 ? (
              <div className="flex items-center gap-1.5 mt-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 flex-wrap">
                <span>{summary.top_misclassifications[0].predicted_label}</span>
                <ArrowRight className="w-3.5 h-3.5" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  {summary.top_misclassifications[0].suggested_label}
                </span>
                <Badge
                  variant="outline"
                  className="text-[10px] border-rose-500/30 text-rose-500 bg-rose-500/10 ml-1"
                >
                  {summary.top_misclassifications[0].count}x
                </Badge>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-1.5">
                {language === "kh" ? "មិនទាន់មានទិន្នន័យ" : "No misclassifications reported"}
              </p>
            )}
          </div>
        </div>

        {/* Top Misclassified Sign Pairs Chips */}
        {summary.top_misclassifications.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {language === "kh"
                ? "គូកាយវិការដែលត្រូវបន្ថែមទិន្នន័យបណ្តុះបណ្តាល (Top Misclassifications):"
                : "Priority Misclassification Pairs for Active-Learning Retraining:"}
            </p>
            <div className="flex flex-wrap gap-2">
              {summary.top_misclassifications.map((pair, idx) => (
                <div
                  key={`${pair.predicted_label}-${pair.suggested_label}-${idx}`}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/5 border border-rose-500/20 flex items-center gap-1.5 text-xs"
                >
                  <span className="font-semibold text-rose-600 dark:text-rose-400">
                    {pair.predicted_label}
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400" />
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {pair.suggested_label}
                  </span>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-mono px-1.5 py-0 border-rose-500/30 text-rose-500"
                  >
                    {pair.count}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mode Filter Pills */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {(["all", "camera", "image", "video"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  modeFilter === m
                    ? "bg-emerald-500 text-slate-950 font-bold"
                    : "bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {m === "all"
                  ? language === "kh"
                    ? "ទាំងអស់"
                    : "All Modes"
                  : m}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-400">
            {filteredItems.length} {language === "kh" ? "កំណត់ត្រា" : "entries"}
          </span>
        </div>

        {/* Feedback Items Table / List */}
        {filteredItems.length === 0 ? (
          <div className="py-8 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-500 space-y-1">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-1 opacity-75" />
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              {language === "kh"
                ? "មិនទាន់មានរបាយការណ៍កំហុសការទស្សន៍ទាយទេ"
                : "No prediction misclassification reports in this view"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">
                    {language === "kh" ? "ប្រភព" : "Mode"}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {language === "kh" ? "បានទស្សន៍ទាយ → កែតម្រូវ" : "Predicted → Corrected"}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {language === "kh" ? "ភាពជឿជាក់" : "Confidence"}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {language === "kh" ? "ពិន្ទុ" : "Rating"}
                  </th>
                  <th className="py-2.5 px-3 font-semibold">
                    {language === "kh" ? "ស្ថានភាព" : "Status"}
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-right">
                    {language === "kh" ? "សកម្មភាព" : "Triage Action"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredItems.slice(0, 12).map((item) => {
                  const mode = (item.input_mode || "camera").toLowerCase();
                  const statusVal = item.status || "pending";
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40 transition-colors"
                    >
                      <td className="py-2.5 px-3">
                        <Badge
                          variant="outline"
                          className="text-[10px] capitalize gap-1 border-slate-200 dark:border-slate-700"
                        >
                          {mode === "video" ? (
                            <Video className="w-3 h-3 text-indigo-500" />
                          ) : mode === "image" ? (
                            <ImageIcon className="w-3 h-3 text-cyan-500" />
                          ) : (
                            <Camera className="w-3 h-3 text-emerald-500" />
                          )}
                          <span>{mode}</span>
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <span className="text-rose-600 dark:text-rose-400">
                            {item.predicted_label}
                          </span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            {item.suggested_label}
                          </span>
                        </div>
                        {item.reason && (
                          <p className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                            {item.reason}
                          </p>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        {item.confidence != null
                          ? `${Math.round(item.confidence * 100)}%`
                          : "—"}
                      </td>
                      <td className="py-2.5 px-3">
                        {item.rating != null ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                            {item.rating}
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge
                          variant="outline"
                          className={`text-[10px] capitalize ${
                            statusVal === "resolved"
                              ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                              : statusVal === "dismissed"
                              ? "border-slate-400/30 text-slate-500 bg-slate-500/10"
                              : "border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                          }`}
                        >
                          {statusVal}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {item.has_landmarks && !item.promoted_sample_id && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={promotingId === item.id}
                              onClick={() => void handlePromote(item.id)}
                              className="h-7 px-2 text-[11px] rounded-lg border-cyan-500/40 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer gap-1"
                              title="Promote verified landmarks into community-feedback dataset"
                            >
                              {promotingId === item.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3 h-3" />
                              )}
                              <span>{language === "kh" ? "បញ្ចូលទិន្នន័យ" : "Promote"}</span>
                            </Button>
                          )}
                          {item.promoted_sample_id && (
                            <Badge
                              variant="outline"
                              className="text-[10px] border-cyan-500/30 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300"
                            >
                              {language === "kh" ? "បានបញ្ចូល" : "Promoted"}
                            </Badge>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={updatingId === item.id || statusVal === "resolved"}
                            onClick={() => void handleStatusUpdate(item.id, "resolved")}
                            className="h-7 px-2 text-[11px] rounded-lg border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer gap-1"
                          >
                            <Check className="w-3 h-3" />
                            <span>{language === "kh" ? "ដោះស្រាយ" : "Resolve"}</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={updatingId === item.id || statusVal === "dismissed"}
                            onClick={() => void handleStatusUpdate(item.id, "dismissed")}
                            className="h-7 px-2 text-[11px] rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            title={language === "kh" ? "ច្រានចោល" : "Dismiss"}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
