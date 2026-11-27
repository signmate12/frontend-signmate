"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Award,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Layers,
  Database,
  Camera,
  Check,
  X,
  Search,
  Loader2,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Download,
  Activity,
} from "lucide-react";
import { toast } from "sonner";

import {
  getCandidateBenchmark,
  type CandidateBenchmarkData,
  type CandidateBenchmarkClass,
} from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/components/language-provider";
import { EvaluationMatrixVisuals } from "./evaluation-matrix-visuals";

export type ModelBenchmarkModalProps = {
  isOpen: boolean;
  onClose: () => void;
  candidateId: string | null;
  candidateModelVersion?: string;
  apiUrl: string;
  accessToken?: string;
  onApprove?: (candidateId: string) => void;
  onReject?: (candidateId: string) => void;
  onTestLive?: (version: string) => void;
};

export function ModelBenchmarkModal({
  isOpen,
  onClose,
  candidateId,
  candidateModelVersion,
  apiUrl,
  accessToken,
  onApprove,
  onReject,
  onTestLive,
}: ModelBenchmarkModalProps) {
  const { language } = useLanguage();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CandidateBenchmarkData | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | "improved" | "new" | "maintained">("all");

  useEffect(() => {
    if (!isOpen || !candidateId) {
      setData(null);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    getCandidateBenchmark(apiUrl, accessToken || "", candidateId)
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load candidate benchmark";
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [isOpen, candidateId, apiUrl, accessToken]);

  const filteredClasses = useMemo(() => {
    if (!data?.class_matrix) return [];
    let list = data.class_matrix;

    if (filterType !== "all") {
      list = list.filter((c) => c.status === filterType);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;

    return list.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.english_name.toLowerCase().includes(q) ||
        c.khmer_name.toLowerCase().includes(q)
    );
  }, [data?.class_matrix, filterType, searchQuery]);

  const handleExportBenchmarkCsv = () => {
    if (!data) return;
    const headers = [
      "label",
      "english_name",
      "khmer_name",
      "active_samples",
      "candidate_samples",
      "sample_delta",
      "status",
    ];
    const rows = data.class_matrix.map((item) => [
      item.label,
      `"${(item.english_name || "").replace(/"/g, '""')}"`,
      `"${(item.khmer_name || "").replace(/"/g, '""')}"`,
      item.active_samples,
      item.candidate_samples,
      item.sample_delta,
      item.status,
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `signmate-benchmark-${data.candidate_model_version}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(language === "kh" ? "បានទាញយករបាយការណ៍ប្រៀបធៀប CSV ជោគជ័យ" : "Benchmark CSV report exported");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl w-full p-0 overflow-hidden bg-slate-950 text-slate-100 border-slate-800 rounded-3xl shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-800/80 bg-slate-900/60 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-teal-600 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-teal-900/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base sm:text-lg font-bold tracking-tight text-white">
                  {language === "kh" ? "ការប្រៀបធៀប និងវាយតម្លៃម៉ូដែលបេក្ខជន" : "Model Candidate Benchmark Matrix"}
                </DialogTitle>
                <Badge variant="outline" className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 text-[10px] uppercase font-mono px-2">
                  Side-by-Side
                </Badge>
              </div>
              <DialogDescription className="text-xs text-slate-400">
                {language === "kh"
                  ? "ប្រៀបធៀបម៉ូដែលបេក្ខជនជាមួយម៉ូដែលសកម្មបច្ចុប្បន្ន ដើម្បីផ្ទៀងផ្ទាត់ភាពប្រសើរឡើងមុនការអនុម័ត"
                  : "Compare candidate performance against the active production baseline across all Khmer sign classes."}
              </DialogDescription>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[82vh] overflow-y-auto">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-3 text-center">
              <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
              <p className="text-sm text-slate-300 font-medium">
                {language === "kh" ? "កំពុងទាញយកទិន្នន័យប្រៀបធៀបម៉ូដែល…" : "Generating Side-by-Side Benchmark Analytics…"}
              </p>
            </div>
          ) : error ? (
            <div className="py-16 flex flex-col items-center justify-center space-y-3 text-center">
              <AlertCircle className="w-8 h-8 text-rose-400" />
              <p className="text-sm text-rose-300">{error}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={onClose}
                className="mt-2 text-xs rounded-xl border-slate-700"
              >
                Close
              </Button>
            </div>
          ) : data ? (
            <>
              {/* 1. Automated Recommendation Banner */}
              <div
                className={`p-4.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  data.recommendation === "PROMOTE_RECOMMENDED"
                    ? "bg-gradient-to-r from-emerald-950/50 via-slate-900 to-slate-900 border-emerald-500/30 text-emerald-200"
                    : data.recommendation === "REVIEW_CAUTION"
                    ? "bg-gradient-to-r from-amber-950/50 via-slate-900 to-slate-900 border-amber-500/30 text-amber-200"
                    : "bg-gradient-to-r from-rose-950/50 via-slate-900 to-slate-900 border-rose-500/30 text-rose-200"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      data.recommendation === "PROMOTE_RECOMMENDED"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : data.recommendation === "REVIEW_CAUTION"
                        ? "bg-amber-500/20 text-amber-400"
                        : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {data.recommendation === "PROMOTE_RECOMMENDED" ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : (
                      <ShieldAlert className="w-5 h-5" />
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>
                        {data.recommendation === "PROMOTE_RECOMMENDED"
                          ? language === "kh"
                            ? "ណែនាំឱ្យអនុម័ត និងដាក់ឱ្យដំណើរការ"
                            : "Production Promotion Recommended"
                          : data.recommendation === "REVIEW_CAUTION"
                          ? language === "kh"
                            ? "សូមពិនិត្យដោយប្រុងប្រយ័ត្ន"
                            : "Manual Review Advised"
                          : language === "kh"
                          ? "ណែនាំឱ្យបដិសេធ"
                          : "Rejection Recommended"}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-md bg-white/10 text-slate-300">
                        {data.verdict}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-300">
                      {data.recommendation === "PROMOTE_RECOMMENDED"
                        ? language === "kh"
                          ? "ម៉ូដែលបេក្ខជនដំណើរការបានល្អជាង ឬស្មើម៉ូដែលសកម្ម ហើយឆ្លងកាត់គ្រប់លក្ខខណ្ឌគុណភាពទាំងអស់។"
                          : "Candidate satisfies all quality gates and shows no regressions across sign classes."
                        : language === "kh"
                        ? "ម៉ូដែលបេក្ខជនមានភាពខុសគ្នាមួយចំនួនដែលទាមទារការផ្ទៀងផ្ទាត់ដោយផ្ទាល់ពីអ្នកគ្រប់គ្រង។"
                        : "Some metrics require administrator inspection before overriding current production."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (onTestLive) {
                        onTestLive(data.candidate_model_version);
                        onClose();
                      }
                    }}
                    className="h-8 rounded-xl border-emerald-500/40 bg-emerald-950/30 text-emerald-300 hover:bg-emerald-900/50 text-xs font-semibold gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{language === "kh" ? "សាកល្បងផ្ទាល់" : "Live Camera Test"}</span>
                  </Button>
                </div>
              </div>

              {/* 2. Side-by-Side Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* Accuracy Card */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Test Accuracy
                  </span>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-black font-mono text-white">
                        {data.candidate_accuracy != null ? `${(data.candidate_accuracy * 100).toFixed(1)}%` : "—"}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Active: {data.active_accuracy != null ? `${(data.active_accuracy * 100).toFixed(1)}%` : "—"}
                      </div>
                    </div>
                    {data.accuracy_delta != null && (
                      <span
                        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg text-xs font-bold font-mono ${
                          data.accuracy_delta >= 0
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                            : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        }`}
                      >
                        {data.accuracy_delta >= 0 ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        <span>{data.accuracy_delta >= 0 ? `+${(data.accuracy_delta * 100).toFixed(1)}%` : `${(data.accuracy_delta * 100).toFixed(1)}%`}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Samples Volume Card */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Dataset Samples
                  </span>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-black font-mono text-white">
                        {data.candidate_samples.toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Active: {data.active_samples.toLocaleString()}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30">
                      <Database className="w-3 h-3" />
                      <span>{data.samples_delta >= 0 ? `+${data.samples_delta}` : `${data.samples_delta}`}</span>
                    </span>
                  </div>
                </div>

                {/* Vocabulary Classes Card */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Vocabulary Classes
                  </span>
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-2xl font-black font-mono text-white">
                        {data.class_matrix.length}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        All classes aligned
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold font-mono bg-teal-500/20 text-teal-400 border border-teal-500/30">
                      <Layers className="w-3 h-3" />
                      <span>100%</span>
                    </span>
                  </div>
                </div>

                    {/* Version Comparison Card */}
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Version Comparison
                  </span>
                  <div className="space-y-1 font-mono text-xs">
                    <div className="flex items-center justify-between text-emerald-300 font-bold truncate">
                      <span>Cand:</span>
                      <span className="truncate max-w-[120px]">{data.candidate_model_version}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400 truncate">
                      <span>Active:</span>
                      <span className="truncate max-w-[120px]">{data.active_model_version}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2b. Evaluation Matrix (MAE, MSE, RMSE, Macro F1, Precision, Recall) */}
              {(data.candidate_mae != null ||
                data.candidate_rmse != null ||
                data.candidate_macro_f1 != null ||
                data.evaluation_matrix?.mae != null) && (
                <div className="p-4.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {language === "kh"
                        ? "ម៉ាទ្រីសវាយតម្លៃកំហុស និងភាពត្រឹមត្រូវ (Evaluation Matrix: MAE / RMSE / F1)"
                        : "Evaluation Matrix (Error & Classification Metrics)"}
                    </span>
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">MAE</div>
                      <div className="text-base font-black font-mono text-teal-300">
                        {data.candidate_mae != null ? data.candidate_mae.toFixed(4) : "—"}
                      </div>
                      {data.active_mae != null && (
                        <div className="text-[10px] font-mono text-slate-500">
                          Active: {data.active_mae.toFixed(4)}
                        </div>
                      )}
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">MSE</div>
                      <div className="text-base font-black font-mono text-slate-100">
                        {data.candidate_mse != null ? data.candidate_mse.toFixed(5) : "—"}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">RMSE</div>
                      <div className="text-base font-black font-mono text-slate-100">
                        {data.candidate_rmse != null ? data.candidate_rmse.toFixed(4) : "—"}
                      </div>
                      {data.active_rmse != null && (
                        <div className="text-[10px] font-mono text-slate-500">
                          Active: {data.active_rmse.toFixed(4)}
                        </div>
                      )}
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Macro F1</div>
                      <div className="text-base font-black font-mono text-emerald-400">
                        {data.candidate_macro_f1 != null ? `${(data.candidate_macro_f1 * 100).toFixed(1)}%` : "—"}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Precision</div>
                      <div className="text-base font-black font-mono text-slate-100">
                        {data.candidate_macro_precision != null
                          ? `${(data.candidate_macro_precision * 100).toFixed(1)}%`
                          : "—"}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Recall</div>
                      <div className="text-base font-black font-mono text-slate-100">
                        {data.candidate_macro_recall != null
                          ? `${(data.candidate_macro_recall * 100).toFixed(1)}%`
                          : "—"}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2c. Fine-Tuning Epoch Progress & Confusion Matrix Heatmap */}
              <EvaluationMatrixVisuals
                confusionMatrix={data.evaluation_matrix?.confusion_matrix}
                fineTuning={data.evaluation_matrix?.fine_tuning}
                language={language}
                theme="dark"
              />

              {/* 3. Quality Gate Checks */}
              <div className="p-4.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                  <span>{language === "kh" ? "លក្ខខណ្ឌត្រួតពិនិត្យគុណភាព (Quality Gates)" : "Automated Governance Quality Gates"}</span>
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {data.quality_gates.map((gate) => (
                    <div
                      key={gate.key}
                      className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-start gap-2.5 text-xs"
                    >
                      {gate.passed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      )}
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-semibold text-slate-200">{gate.title}</div>
                        <div className="text-[11px] text-slate-400 font-mono truncate">{gate.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Per-Class Comparative Matrix */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{language === "kh" ? "តារាងប្រៀបធៀបតាមប្រភេទកាយវិការនីមួយៗ" : "Per-Class Vocabulary Distribution"}</span>
                  </span>

                  {/* Filter Pills */}
                  <div className="flex items-center gap-1.5 text-xs">
                    {(["all", "improved", "new", "maintained"] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setFilterType(mode)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                          filterType === mode
                            ? "bg-emerald-600 text-white"
                            : "bg-slate-900 text-slate-400 hover:text-white border border-slate-800"
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <Input
                    placeholder={language === "kh" ? "ស្វែងរកកាយវិការ…" : "Filter by sign name or Khmer script…"}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-8 pl-8 text-xs bg-slate-900/60 border-slate-800 text-slate-200 rounded-xl focus:border-emerald-500"
                  />
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/40">
                  <div className="overflow-x-auto max-h-56">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400 font-mono border-b border-slate-800 sticky top-0 backdrop-blur-md">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">Sign Class</th>
                          <th className="py-2.5 px-4 font-semibold text-center">Active Baseline</th>
                          <th className="py-2.5 px-4 font-semibold text-center">Candidate Samples</th>
                          <th className="py-2.5 px-4 font-semibold text-center">Delta</th>
                          <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono">
                        {filteredClasses.length > 0 ? (
                          filteredClasses.map((item) => (
                            <tr key={item.label} className="hover:bg-slate-800/30 transition-colors">
                              <td className="py-2.5 px-4 font-medium text-slate-200 font-sans">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-white text-xs">{item.khmer_name || item.label}</span>
                                  <span className="text-[11px] text-slate-400">({item.english_name})</span>
                                </div>
                              </td>
                              <td className="py-2.5 px-4 text-center text-slate-400">
                                {item.active_samples}
                              </td>
                              <td className="py-2.5 px-4 text-center text-slate-200 font-bold">
                                {item.candidate_samples}
                              </td>
                              <td className="py-2.5 px-4 text-center">
                                <span
                                  className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[11px] font-semibold ${
                                    item.sample_delta > 0
                                      ? "text-emerald-400 bg-emerald-500/10"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {item.sample_delta > 0 ? `+${item.sample_delta}` : `${item.sample_delta}`}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-right">
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] uppercase font-mono px-2 py-0.5 ${
                                    item.status === "improved"
                                      ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                                      : item.status === "new"
                                      ? "border-indigo-500/30 text-indigo-400 bg-indigo-500/10"
                                      : "border-slate-700 text-slate-400 bg-slate-800/50"
                                  }`}
                                >
                                  {item.status}
                                </Badge>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-slate-500 font-sans">
                              {language === "kh" ? "មិនមានកាយវិការដែលត្រូវគ្នានឹងការស្វែងរកទេ" : "No sign classes match search criteria."}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* 5. Confusable Sign Pairs & Similarity Diagnostics */}
              {data.confusable_pairs && data.confusable_pairs.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        {language === "kh"
                          ? "កាយវិការដែលមានភាពស្រដៀងគ្នាខ្លាំង (Confusable Sign Pairs)"
                          : "Confusable Sign Pairs & Centroid Similarity"}
                      </span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      Cosine Similarity Risk
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {data.confusable_pairs.map((pair) => {
                      const simPct = Math.round(pair.similarity * 100);
                      const isHigh = pair.risk_level === "high";
                      const isMod = pair.risk_level === "moderate";
                      return (
                        <div
                          key={`${pair.label_a}-${pair.label_b}`}
                          className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 font-semibold text-slate-200 truncate">
                              <span>{pair.khmer_a || pair.english_a}</span>
                              <span className="text-slate-500 font-mono text-[10px]">↔</span>
                              <span>{pair.khmer_b || pair.english_b}</span>
                            </div>
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-mono uppercase px-1.5 py-0 ${
                                isHigh
                                  ? "border-rose-500/40 text-rose-400 bg-rose-500/10"
                                  : isMod
                                  ? "border-amber-500/40 text-amber-400 bg-amber-500/10"
                                  : "border-teal-500/40 text-teal-400 bg-teal-500/10"
                              }`}
                            >
                              {simPct}% {pair.risk_level}
                            </Badge>
                          </div>

                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isHigh
                                  ? "bg-rose-500"
                                  : isMod
                                  ? "bg-amber-500"
                                  : "bg-teal-500"
                              }`}
                              style={{ width: `${Math.min(100, Math.max(10, simPct))}%` }}
                            />
                          </div>

                          <p className="text-[11px] text-slate-400 leading-snug">
                            {pair.mitigation_tip}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Footer Actions */}
        {data && (
          <div className="px-6 py-4 border-t border-slate-800/80 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="text-xs text-slate-400 font-mono">
                Candidate ID: <span className="text-slate-300">#{candidateId?.slice(0, 8)}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportBenchmarkCsv}
                className="h-7 rounded-xl border-slate-700 bg-slate-900/80 text-slate-300 hover:text-white text-[11px] gap-1.5 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>{language === "kh" ? "ទាញយក CSV" : "Export CSV"}</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              {onReject && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onReject(data.candidate_id);
                    onClose();
                  }}
                  className="h-8 rounded-xl border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold gap-1.5 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "បដិសេធ" : "Reject Candidate"}</span>
                </Button>
              )}

              {onApprove && (
                <Button
                  size="sm"
                  onClick={() => {
                    onApprove(data.candidate_id);
                    onClose();
                  }}
                  className="h-8 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold gap-1.5 cursor-pointer shadow-lg shadow-teal-900/30"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "អនុម័តបេក្ខជន" : "Approve & Promote"}</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
