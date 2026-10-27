"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Flame,
  Globe,
  Layers,
  Lock,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import {
  getDatasetVersionAnalytics,
  type DatasetVersionAnalytics,
  type DatasetClassDistributionItem,
} from "@/lib/datasets";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export type DatasetAnalyticsDashboardProps = {
  versionId: string;
  apiUrl: string;
  token?: string;
  versionTitle?: string;
  isPublished?: boolean;
  publishing?: boolean;
  onTogglePublish?: () => void;
  onOpenCommunity?: () => void;
  onBack?: () => void;
  onProceedToTrain?: () => void;
};

export function DatasetAnalyticsDashboard({
  versionId,
  apiUrl,
  token,
  versionTitle,
  isPublished,
  publishing,
  onTogglePublish,
  onOpenCommunity,
  onBack,
  onProceedToTrain,
}: DatasetAnalyticsDashboardProps) {
  const { language } = useLanguage();

  const [analytics, setAnalytics] = useState<DatasetVersionAnalytics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"all" | "healthy" | "low" | "critical" | "missing">("all");

  const loadData = () => {
    if (!versionId || !token) return;
    setLoading(true);
    setError(null);
    getDatasetVersionAnalytics(apiUrl, versionId, token)
      .then((res) => {
        setAnalytics(res);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load dataset analytics";
        setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, [versionId, token]);

  const filteredClasses = useMemo(() => {
    if (!analytics?.class_distribution) return [];
    let items = analytics.class_distribution;

    if (statusFilter !== "all") {
      items = items.filter((c) => c.balance_status === statusFilter);
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;

    return items.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.english_name.toLowerCase().includes(q) ||
        c.khmer_name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [analytics?.class_distribution, statusFilter, searchQuery]);

  const maxClassCount = useMemo(() => {
    if (!analytics?.class_distribution) return 1;
    return Math.max(...analytics.class_distribution.map((c) => c.total_count), 1);
  }, [analytics?.class_distribution]);

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center space-y-3 text-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">
          {language === "kh" ? "កំពុងគណនាការវិភាគតុល្យភាពទិន្នន័យ…" : "Calculating Dataset Balance & Signer Diversity…"}
        </p>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="p-8 rounded-2xl border border-destructive/30 bg-destructive/5 space-y-3 text-center">
        <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
        <h4 className="text-sm font-bold text-foreground">
          {language === "kh" ? "មិនអាចទាញយកការវិភាគបានទេ" : "Unable to load dataset analytics"}
        </h4>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">{error}</p>
        <div className="pt-2 flex justify-center gap-2">
          {onBack && (
            <Button variant="outline" size="sm" onClick={onBack} className="text-xs rounded-xl">
              ← {language === "kh" ? "ត្រឡប់ក្រោយ" : "Back"}
            </Button>
          )}
          <Button size="sm" onClick={loadData} className="text-xs rounded-xl gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry"}</span>
          </Button>
        </div>
      </div>
    );
  }

  const handleExportCsv = () => {
    if (!analytics) return;
    const headers = [
      "label",
      "english_name",
      "khmer_name",
      "category",
      "total_count",
      "train_count",
      "val_count",
      "test_count",
      "unique_signers",
      "balance_status",
      "deficit_to_recommended",
    ];
    const rows = analytics.class_distribution.map((c) => [
      c.label,
      `"${(c.english_name || "").replace(/"/g, '""')}"`,
      `"${(c.khmer_name || "").replace(/"/g, '""')}"`,
      c.category,
      c.total_count,
      c.train_count,
      c.validation_count,
      c.test_count,
      c.distinct_signers,
      c.balance_status,
      c.suggested_acquisition,
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `signmate-dataset-audit-${versionId.slice(0, 8)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(language === "kh" ? "បានទាញយករបាយការណ៍ CSV ជោគជ័យ" : "Dataset CSV audit report exported");
  };

  const handleExportJson = () => {
    if (!analytics) return;
    const jsonContent = JSON.stringify(analytics, null, 2);
    const blob = new Blob([jsonContent], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `signmate-dataset-audit-${versionId.slice(0, 8)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(language === "kh" ? "បានទាញយករបាយការណ៍ JSON ជោគជ័យ" : "Dataset JSON audit report exported");
  };

  const scoreColor =
    analytics.overall_health_score >= 80
      ? "text-emerald-500 border-emerald-500/40 bg-emerald-500/10"
      : analytics.overall_health_score >= 50
      ? "text-amber-500 border-amber-500/40 bg-amber-500/10"
      : "text-rose-500 border-rose-500/40 bg-rose-500/10";

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Action & Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button
              variant="outline"
              size="sm"
              onClick={onBack}
              className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "ត្រឡប់ទៅបញ្ជីសំណាក" : "Back to Samples"}</span>
            </Button>
          )}
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <span>{language === "kh" ? "ការវិភាគសុខភាព និងតុល្យភាពទិន្នន័យ" : "Dataset Health & Class Balance Analytics"}</span>
              <Badge variant="outline" className="text-[10px] font-mono px-2 py-0">
                CADT-20
              </Badge>
            </h3>
            {versionTitle && (
              <p className="text-xs text-muted-foreground truncate max-w-md">
                Dataset Version: <span className="font-medium text-foreground">{versionTitle}</span>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onTogglePublish && (
            <Button
              variant={isPublished ? "outline" : "default"}
              size="sm"
              disabled={publishing}
              onClick={onTogglePublish}
              className={`h-8 rounded-xl text-xs gap-1.5 cursor-pointer font-semibold ${
                isPublished
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                  : "bg-sky-600 hover:bg-sky-500 text-white shadow-xs"
              }`}
            >
              {publishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isPublished ? (
                <Globe className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              <span>
                {isPublished
                  ? language === "kh"
                    ? "សាធារណៈ (ចុចដើម្បីដាក់ឯកជន)"
                    : "Public to Researchers (Click to Make Private)"
                  : language === "kh"
                  ? "ដាក់ជាសាធារណៈសម្រាប់អ្នកស្រាវជ្រាវ"
                  : "Publish to Researchers (Make Public)"}
              </span>
            </Button>
          )}

          {isPublished && onOpenCommunity && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenCommunity}
              className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer border-sky-500/30 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "មើលក្នុងបណ្ណាល័យសហគមន៍" : "View in Community Hub"}</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ទាញយក CSV" : "Export CSV"}</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportJson}
            className="h-8 rounded-xl text-xs gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ទាញយក JSON" : "Export JSON"}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadData}
            className="h-8 rounded-xl text-xs gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ផ្ទុកឡើងវិញ" : "Refresh"}</span>
          </Button>

          {onProceedToTrain && (
            <Button
              size="sm"
              onClick={onProceedToTrain}
              className="h-8 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold gap-1.5 cursor-pointer shadow-md shadow-teal-900/20"
            >
              <Cpu className="w-3.5 h-3.5 text-emerald-200" />
              <span>{language === "kh" ? "ដំណើរការហ្វឹកហាត់ម៉ូដែល" : "Train Model with Dataset"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* 1. Health Score Executive Banner */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-card to-muted/40 border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 sm:gap-5">
          {/* Circular Score Badge */}
          <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 flex flex-col items-center justify-center shrink-0 shadow-inner ${scoreColor}`}>
            <span className="text-2xl sm:text-3xl font-black font-mono leading-none">
              {analytics.overall_health_score}%
            </span>
            <span className="text-[9px] uppercase tracking-wider font-bold mt-1 opacity-80">
              Health
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm sm:text-base text-foreground">
                {analytics.readiness_status === "HEALTHY_TRAINING_READY"
                  ? language === "kh"
                    ? "★ គុណភាពទិន្នន័យល្អប្រសើរ — រួចរាល់សម្រាប់ការហ្វឹកហាត់"
                    : "Optimal Training Readiness"
                  : analytics.readiness_status === "IMBALANCED_TRAIN_WITH_CAVEATS"
                  ? language === "kh"
                    ? "⚠️ មានអតុល្យភាពខ្លះ — អាចហ្វឹកហាត់បានដោយប្រុងប្រយ័ត្ន"
                    : "Imbalanced Distribution — Caveats Apply"
                  : language === "kh"
                  ? "🛑 ទិន្នន័យមិនទាន់គ្រប់គ្រាន់សម្រាប់ការហ្វឹកហាត់"
                  : "Insufficient Sample Distribution"}
              </span>
              <Badge variant="outline" className={`text-[10px] font-mono uppercase px-2 py-0.5 ${scoreColor}`}>
                {analytics.readiness_status.replace(/_/g, " ")}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              {analytics.readiness_status === "HEALTHY_TRAINING_READY"
                ? language === "kh"
                  ? "សំណាកកាយវិការមានការចែកចាយស្មើគ្នាល្អ និងមានអ្នកបង្ហាញកាយវិការចម្រុះ ដែលកាត់បន្ថយការ Overfitting។"
                  : "Sign classes maintain balanced representation with healthy signer diversity, ensuring reliable neural generalization."
                : language === "kh"
                ? `មានកាយវិការចំនួន ${analytics.acquisition_summary.classes_below_threshold_count} ដែលមានចំនួនសំណាកក្រោមស្តង់ដារ។ សូមពិនិត្យតារាងខាងក្រោម។`
                : `${analytics.acquisition_summary.classes_below_threshold_count} sign classes are below the 25-sample threshold. More recording is recommended.`}
            </p>
          </div>
        </div>

        {/* Quick Acquisition Summary Pill */}
        {analytics.acquisition_summary.total_additional_samples_recommended > 0 ? (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs space-y-1 shrink-0 max-w-xs">
            <div className="flex items-center gap-1.5 font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "តម្រូវការប្រមូលបន្ថែម" : "Recommended Collection"}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {language === "kh"
                ? `ត្រូវការប្រមូលបន្ថែមប្រមាណ ${analytics.acquisition_summary.total_additional_samples_recommended} សំណាកដើម្បីឱ្យគ្រប់ ២០ កាយវិការមានតុល្យភាព។`
                : `Collect ~${analytics.acquisition_summary.total_additional_samples_recommended} more samples across ${analytics.acquisition_summary.classes_below_threshold_count} under-represented classes.`}
            </p>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs space-y-1 shrink-0 max-w-xs">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "តុល្យភាពគ្រប់គ្រាន់" : "Full Coverage"}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {language === "kh"
                ? "គ្រប់ ២០ កាយវិការ CADT សម្រេចបានចំនួនសំណាកសមស្របសម្រាប់ការហ្វឹកហាត់។"
                : "All 20 CADT classes exceed representation targets."}
            </p>
          </div>
        )}
      </div>

      {/* 2. Key Metrics 4-Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Samples */}
        <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase tracking-wider font-mono">
            <span>Total Samples</span>
            <Database className="w-3.5 h-3.5 text-primary" />
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {analytics.total_samples.toLocaleString()}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Processed kinematic vectors
          </p>
        </div>

        {/* CADT-20 Class Coverage */}
        <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase tracking-wider font-mono">
            <span>Class Coverage</span>
            <Layers className="w-3.5 h-3.5 text-teal-500" />
          </div>
          <div className="text-2xl font-black font-mono text-foreground flex items-baseline gap-1.5">
            <span>{analytics.total_classes}</span>
            <span className="text-sm font-normal text-muted-foreground">/ {analytics.expected_classes}</span>
          </div>
          <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-teal-500 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${(analytics.total_classes / analytics.expected_classes) * 100}%` }}
            />
          </div>
        </div>

        {/* Signer Diversity Score */}
        <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase tracking-wider font-mono">
            <span>Signer Diversity</span>
            <Users className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-2xl font-black font-mono text-foreground flex items-baseline gap-1.5">
            <span>{analytics.distinct_signers}</span>
            <span className="text-sm font-normal text-muted-foreground font-sans">signers</span>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Diversity Index: <span className="font-semibold text-foreground font-mono">{analytics.signer_diversity.score}%</span>
          </p>
        </div>

        {/* Imbalance Ratio */}
        <div className="p-4 rounded-2xl bg-card border shadow-xs space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase tracking-wider font-mono">
            <span>Class Imbalance Ratio</span>
            <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-foreground">
            {analytics.imbalance_ratio}
          </div>
          <p className="text-[11px] text-muted-foreground font-mono">
            Min: {analytics.min_samples_per_class} · Max: {analytics.max_samples_per_class}
          </p>
        </div>
      </div>

      {/* 3. Train / Validation / Test Split Distribution */}
      <div className="p-4.5 rounded-2xl bg-card border space-y-3 shadow-xs">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold uppercase tracking-wider text-muted-foreground font-mono text-[11px] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-primary" />
            <span>{language === "kh" ? "ការបែងចែកសំណាកហ្វឹកហាត់ (Train / Val / Test)" : "Dataset Split Partitioning"}</span>
          </span>
          <span className="text-[11px] text-muted-foreground font-mono">
            Target: 70% Train · 15% Val · 15% Test
          </span>
        </div>

        {/* Segmented Progress Bar */}
        <div className="w-full bg-muted rounded-full h-3 overflow-hidden flex">
          <div
            className="bg-emerald-500 h-3 transition-all duration-300"
            style={{ width: `${analytics.splits_summary.train.percentage}%` }}
            title={`Train: ${analytics.splits_summary.train.count} (${analytics.splits_summary.train.percentage}%)`}
          />
          <div
            className="bg-cyan-500 h-3 transition-all duration-300"
            style={{ width: `${analytics.splits_summary.validation.percentage}%` }}
            title={`Val: ${analytics.splits_summary.validation.count} (${analytics.splits_summary.validation.percentage}%)`}
          />
          <div
            className="bg-indigo-500 h-3 transition-all duration-300"
            style={{ width: `${analytics.splits_summary.test.percentage}%` }}
            title={`Test: ${analytics.splits_summary.test.count} (${analytics.splits_summary.test.percentage}%)`}
          />
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between text-xs font-mono pt-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <span className="font-medium text-foreground">Train:</span>
            <span className="text-muted-foreground">{analytics.splits_summary.train.count} ({analytics.splits_summary.train.percentage}%)</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
            <span className="font-medium text-foreground">Validation:</span>
            <span className="text-muted-foreground">{analytics.splits_summary.validation.count} ({analytics.splits_summary.validation.percentage}%)</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
            <span className="font-medium text-foreground">Test:</span>
            <span className="text-muted-foreground">{analytics.splits_summary.test.count} ({analytics.splits_summary.test.percentage}%)</span>
          </div>
        </div>
      </div>

      {/* 4. Per-Class Distribution & Balance Table */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-primary" />
            <span>{language === "kh" ? "តារាងតុល្យភាពកាយវិការទាំង ២០ CADT" : "CADT-20 Class Distribution Matrix"}</span>
          </span>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(["all", "healthy", "low", "critical", "missing"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setStatusFilter(mode)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === mode
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            placeholder={language === "kh" ? "ស្វែងរកកាយវិការ ឬអក្សរខ្មែរ…" : "Filter sign class, Khmer gloss, or category…"}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 pl-8 text-xs bg-muted/30 rounded-xl"
          />
        </div>

        {/* Table */}
        <div className="rounded-2xl border overflow-hidden bg-card shadow-xs">
          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wider text-muted-foreground font-mono border-b sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Sign Class</th>
                  <th className="py-2.5 px-4 font-semibold">Category</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Samples (Share)</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Train / Val / Test</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Signers</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y font-mono">
                {filteredClasses.length > 0 ? (
                  filteredClasses.map((item) => {
                    const barWidth = Math.round((item.total_count / maxClassCount) * 100);
                    return (
                      <tr key={item.label} className="hover:bg-muted/40 transition-colors">
                        {/* Class Name */}
                        <td className="py-2.5 px-4 font-medium text-foreground font-sans">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs">{item.khmer_name || item.label}</span>
                            <span className="text-[11px] text-muted-foreground">({item.english_name})</span>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-2.5 px-4 text-muted-foreground capitalize text-[11px]">
                          {item.category.replace(/_/g, " ")}
                        </td>

                        {/* Samples & Mini Progress Bar */}
                        <td className="py-2.5 px-4 text-center">
                          <div className="space-y-1 max-w-[130px] mx-auto">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-bold text-foreground">{item.total_count}</span>
                              <span className="text-muted-foreground">{item.percentage}%</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                              <div
                                className={`h-1 rounded-full transition-all duration-300 ${
                                  item.balance_status === "healthy"
                                    ? "bg-emerald-500"
                                    : item.balance_status === "low"
                                    ? "bg-amber-500"
                                    : "bg-rose-500"
                                }`}
                                style={{ width: `${barWidth}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Split counts */}
                        <td className="py-2.5 px-4 text-center text-muted-foreground text-[11px]">
                          <span>{item.train_count}</span>
                          <span className="text-muted-foreground/60 mx-1">/</span>
                          <span>{item.validation_count}</span>
                          <span className="text-muted-foreground/60 mx-1">/</span>
                          <span>{item.test_count}</span>
                        </td>

                        {/* Signers */}
                        <td className="py-2.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-muted text-[11px] text-foreground font-mono">
                            <Users className="w-3 h-3 text-muted-foreground" />
                            <span>{item.distinct_signers}</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-2.5 px-4 text-right">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-mono uppercase px-2 py-0.5 ${
                              item.balance_status === "healthy"
                                ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                                : item.balance_status === "low"
                                ? "border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                                : item.balance_status === "critical"
                                ? "border-rose-500/30 text-rose-600 dark:text-rose-400 bg-rose-500/10"
                                : "border-slate-500/30 text-slate-500 bg-muted"
                            }`}
                          >
                            {item.balance_status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground font-sans text-xs">
                      {language === "kh" ? "មិនមានកាយវិការដែលត្រូវគ្នានឹងការស្វែងរកទេ" : "No sign classes match filter criteria."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
