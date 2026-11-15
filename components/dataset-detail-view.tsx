"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Download,
  Database,
  FolderArchive,
  Eye,
  Layers,
  Search,
  Sparkles,
  Check,
  CheckCircle2,
  Globe,
  FileText,
  FileImage,
  FileVideo,
  FileAudio,
  Maximize2,
  X,
  ExternalLink,
  Loader2,
  RefreshCw,
  Copy,
  Tag,
  Grid,
  List,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  getPublicDatasetPreview,
  type PublicDatasetPreview,
} from "@/lib/datasets";
import { toast } from "sonner";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface DatasetDetailViewProps {
  datasetId: string;
}

export function DatasetDetailView({ datasetId }: DatasetDetailViewProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const { token, isReady } = useAuth();

  const [dataset, setDataset] = useState<PublicDatasetPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(24);
  const [selectedSplit, setSelectedSplit] = useState<string>("all");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  // Lightbox / Image Preview Modal
  const [activeLightboxSample, setActiveLightboxSample] = useState<
    PublicDatasetPreview["samples"][number] | null
  >(null);
  const [copiedDoi, setCopiedDoi] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const currentSampleIndex = useMemo(() => {
    if (!activeLightboxSample || !dataset?.samples) return -1;
    return dataset.samples.findIndex((s) => s.id === activeLightboxSample.id);
  }, [activeLightboxSample, dataset?.samples]);

  const handlePrevSample = useCallback(() => {
    if (!dataset?.samples || currentSampleIndex <= 0) return;
    setActiveLightboxSample(dataset.samples[currentSampleIndex - 1]);
  }, [currentSampleIndex, dataset?.samples]);

  const handleNextSample = useCallback(() => {
    if (!dataset?.samples || currentSampleIndex < 0 || currentSampleIndex >= dataset.samples.length - 1) return;
    setActiveLightboxSample(dataset.samples[currentSampleIndex + 1]);
  }, [currentSampleIndex, dataset?.samples]);

  useEffect(() => {
    if (!activeLightboxSample) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePrevSample();
      else if (e.key === "ArrowRight") handleNextSample();
      else if (e.key === "Escape") setActiveLightboxSample(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeLightboxSample, handlePrevSample, handleNextSample]);

  const fetchDatasetDetails = useCallback(
    async (currentPage = page, classFilter = selectedClass, splitFilter = selectedSplit, search = searchQuery) => {
      setLoading(true);
      setError(null);
      try {
        const preview = await getPublicDatasetPreview(
          apiUrl,
          datasetId,
          token || "",
          {
            page: currentPage,
            limit,
            label: classFilter === "all" ? undefined : classFilter,
            split: splitFilter === "all" ? undefined : splitFilter,
            search: search.trim() || undefined,
          }
        );
        setDataset(preview);
      } catch (err: unknown) {
        console.error("Failed to load dataset detail:", err);
        setError(
          err instanceof Error
            ? err.message
            : language === "kh"
            ? "បរាជ័យក្នុងការទាញយកព័ត៌មានសំណុំទិន្នន័យ"
            : "Failed to load dataset details"
        );
      } finally {
        setLoading(false);
      }
    },
    [datasetId, token, page, limit, selectedClass, selectedSplit, searchQuery, language]
  );

  useEffect(() => {
    if (!isReady) return;
    void fetchDatasetDetails(1, selectedClass, selectedSplit, searchQuery);
  }, [datasetId, isReady, token, selectedClass, selectedSplit]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void fetchDatasetDetails(1, selectedClass, selectedSplit, searchQuery);
  };

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    void fetchDatasetDetails(newPage, selectedClass, selectedSplit, searchQuery);
    window.scrollTo({ top: 300, behavior: "smooth" });
  };

  const handleCopyDoi = (doi: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(doi);
      setCopiedDoi(true);
      toast.success(language === "kh" ? "បានចម្លង DOI រួចរាល់" : "DOI copied to clipboard");
      setTimeout(() => setCopiedDoi(false), 2000);
    }
  };

  const totalFiltered = dataset?.filtered_total ?? dataset?.total_samples ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / limit));

  // Compute file size helper
  const formatBytes = (bytes?: number | null) => {
    if (!bytes || bytes <= 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const primaryArchive = dataset?.archives && dataset.archives.length > 0 ? dataset.archives[0] : null;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-[#070b16] text-slate-900 dark:text-white pb-20">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-16 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#090e1c]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (window.history.length > 1) {
                  router.back();
                } else {
                  router.push("/dashboard");
                }
              }}
              className="h-9 px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{language === "kh" ? "ត្រឡប់ក្រោយ" : "Back"}</span>
            </Button>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0 truncate">
              <Link href="/dashboard" className="hover:text-emerald-500 transition-colors">
                SignMate
              </Link>
              <span>/</span>
              <Link href="/dashboard" className="hover:text-emerald-500 transition-colors">
                {language === "kh" ? "សហគមន៍ស្រាវជ្រាវ" : "Community Hub"}
              </Link>
              <span>/</span>
              <span className="font-semibold text-slate-900 dark:text-white truncate">
                {dataset?.title || datasetId.slice(0, 8)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {primaryArchive?.download_url && (
              <Button
                asChild
                size="sm"
                className="h-9 px-4 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 gap-1.5 cursor-pointer"
              >
                <a href={primaryArchive.download_url} download={primaryArchive.filename}>
                  <Download className="w-3.5 h-3.5" />
                  <span>
                    {language === "kh"
                      ? `ទាញយកទាំងអស់ (${formatBytes(primaryArchive.size_bytes)})`
                      : `Download Full (${formatBytes(primaryArchive.size_bytes)})`}
                  </span>
                </a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {loading && !dataset ? (
          <div className="flex flex-col items-center justify-center p-24 space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {language === "kh"
                ? "កំពុងទាញយកព័ត៌មានសំណុំទិន្នន័យ..."
                : "Loading dataset and visual samples..."}
            </p>
          </div>
        ) : error && !dataset ? (
          <Card className="rounded-2xl border-rose-500/30 bg-rose-500/5 p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 mx-auto flex items-center justify-center">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {language === "kh" ? "រកមិនឃើញសំណុំទិន្នន័យទេ" : "Dataset Not Found"}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void fetchDatasetDetails()}
              className="rounded-xl text-xs gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry"}</span>
            </Button>
          </Card>
        ) : dataset ? (
          <>
            {/* ── Hero Dataset Info Card ── */}
            <div className="relative rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#0c1222] border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden space-y-6">
              {/* Ambient Glow */}
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 dark:bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div className="space-y-3 max-w-3xl">
                  {/* Badges row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant="outline"
                      className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 gap-1.5"
                    >
                      <Globe className="w-3 h-3" />
                      <span>{language === "kh" ? "សំណុំទិន្នន័យស្រាវជ្រាវសាធារណៈ" : "Public Research Dataset"}</span>
                    </Badge>

                    <Badge
                      variant="outline"
                      className="text-xs font-mono px-2 py-0.5 rounded-full border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    >
                      v{dataset.version_number ?? 1}
                    </Badge>

                    {dataset.license && (
                      <Badge
                        variant="outline"
                        className="text-xs px-2 py-0.5 rounded-full border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                      >
                        {dataset.license}
                      </Badge>
                    )}
                  </div>

                  {/* Title */}
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {dataset.title}
                  </h1>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {dataset.description ||
                      (language === "kh"
                        ? "សំណុំទិន្នន័យស្រាវជ្រាវកាយវិការភាសាសញ្ញាសម្រាប់ការបណ្តុះបណ្តាល និងវិភាគម៉ូឌែល AI។"
                        : "Open research dataset containing verified sign gesture samples, images, and telemetry for computer vision models.")}
                  </p>

                  {/* Metadata attribution */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>
                      {language === "kh" ? "អ្នកចូលរួម៖" : "Contributor:"}{" "}
                      <strong className="text-slate-900 dark:text-slate-200">
                        {dataset.contributor || "Researcher"}
                      </strong>
                    </span>

                    {dataset.published_at && (
                      <span>
                        • {language === "kh" ? "កាលបរិច្ឆេទ៖" : "Published:"}{" "}
                        {new Date(dataset.published_at).toLocaleDateString()}
                      </span>
                    )}

                    {dataset.doi && (
                      <button
                        type="button"
                        onClick={() => handleCopyDoi(dataset.doi!)}
                        className="inline-flex items-center gap-1 font-mono text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                        title="Click to copy DOI"
                      >
                        <span>DOI: {dataset.doi}</span>
                        {copiedDoi ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      </button>
                    )}
                  </div>
                </div>

                {/* Primary Action Button (Download full archive) */}
                <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-auto shrink-0">
                  {primaryArchive?.download_url ? (
                    <Button
                      asChild
                      size="lg"
                      className="h-12 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-xl shadow-emerald-600/25 gap-2 cursor-pointer w-full"
                    >
                      <a href={primaryArchive.download_url} download={primaryArchive.filename}>
                        <FolderArchive className="w-4.5 h-4.5" />
                        <span>
                          {language === "kh" ? "ទាញយកកញ្ចប់ទាំងមូល (.zip)" : "Download Full Dataset (.zip)"}
                        </span>
                      </a>
                    </Button>
                  ) : (
                    <Button
                      disabled
                      size="lg"
                      className="h-12 px-6 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-400 text-sm font-bold gap-2 cursor-not-allowed w-full"
                    >
                      <FolderArchive className="w-4.5 h-4.5" />
                      <span>{language === "kh" ? "កំពុងរៀបចំកញ្ចប់ ZIP" : "Archive Generating"}</span>
                    </Button>
                  )}

                  <div className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                    {dataset.total_bytes ? (
                      <span>
                        {language === "kh" ? "ទំហំសរុប៖" : "Total Size:"}{" "}
                        <strong>{formatBytes(dataset.total_bytes)}</strong>
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* ── Metric Summary Bar ── */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 text-center">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {language === "kh" ? "គំរូសរុប" : "Total Samples"}
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                    {(dataset.total_samples ?? dataset.samples?.length ?? 0).toLocaleString()}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {language === "kh" ? "ថ្នាក់សញ្ញា / Labels" : "Classes / Labels"}
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {dataset.classes?.length ?? 0}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {language === "kh" ? "ទំហំឯកសារ" : "Archive Size"}
                  </p>
                  <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                    {formatBytes(dataset.total_bytes)}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                    {language === "kh" ? "ការបែងចែក (Splits)" : "Splits (Train/Val)"}
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mt-1 truncate">
                    {Object.entries(dataset.splits || {})
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(" · ") || "Default"}
                  </p>
                </div>
              </div>
            </div>

            {/* ── Filters & Controls Bar ── */}
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search in samples */}
                <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      language === "kh"
                        ? "ស្វែងរកគំរូតាមឈ្មោះ ឬកូដ..."
                        : "Filter samples by name or class..."
                    }
                    className="h-10 pl-10 pr-20 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-xs"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    className="absolute right-1 top-1 h-8 px-3 rounded-lg text-xs bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "kh" ? "ស្វែងរក" : "Filter"}
                  </Button>
                </form>

                {/* Split Filter & View Mode */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Split Tabs */}
                  <div className="flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-800">
                    {["all", "train", "validation", "test"].map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => {
                          setSelectedSplit(sp);
                          setPage(1);
                        }}
                        className={`h-7 px-2.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                          selectedSplit === sp
                            ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {sp === "all" ? (language === "kh" ? "ទាំងអស់" : "All Splits") : sp}
                      </button>
                    ))}
                  </div>

                  {/* View Mode Toggle */}
                  <div className="flex items-center p-1 rounded-xl bg-slate-200/80 dark:bg-slate-900 border border-slate-300 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                        viewMode === "grid"
                          ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                          : "text-slate-400 hover:text-slate-600 dark:hover:text-white"
                      }`}
                      title="Grid gallery view"
                    >
                      <Grid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("table")}
                      className={`h-7 w-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                        viewMode === "table"
                          ? "bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs"
                          : "text-slate-400 hover:text-slate-600 dark:hover:text-white"
                      }`}
                      title="Table list view"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Class Chips Filter */}
              {dataset.classes && dataset.classes.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                  <span className="text-slate-400 text-[11px] font-semibold shrink-0 mr-1 flex items-center gap-1">
                    <Tag className="w-3 h-3" />
                    <span>{language === "kh" ? "ថ្នាក់កាយវិការ៖" : "Classes:"}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedClass("all");
                      setPage(1);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                      selectedClass === "all"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                        : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-emerald-500/40"
                    }`}
                  >
                    {language === "kh" ? "ទាំងអស់" : "All"} ({dataset.total_samples})
                  </button>

                  {dataset.classes.map((cls) => (
                    <button
                      key={cls.label}
                      type="button"
                      onClick={() => {
                        setSelectedClass(cls.label);
                        setPage(1);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                        selectedClass === cls.label
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-white dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-emerald-500/40"
                      }`}
                    >
                      {cls.label}{" "}
                      <span className="opacity-70 font-normal">({cls.count})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* ── Samples Explorer (Images / Videos / Files Display) ── */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    {language === "kh" ? "គំរូទិន្នន័យជាក់ស្តែង" : "Visual Samples Explorer"}
                  </h3>
                  <Badge variant="outline" className="text-[11px] font-mono">
                    {totalFiltered.toLocaleString()} {language === "kh" ? "គំរូ" : "samples"}
                  </Badge>
                </div>

                <div className="text-xs text-slate-400">
                  {language === "kh"
                    ? `ទំព័រ ${page} នៃ ${totalPages}`
                    : `Page ${page} of ${totalPages}`}
                </div>
              </div>

              {loading ? (
                <div className="flex flex-col items-center justify-center p-16 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
                  <p className="text-xs text-slate-400">Loading samples...</p>
                </div>
              ) : dataset.samples.length === 0 ? (
                <Card className="rounded-2xl border-dashed p-12 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-500">
                    {dataset.total_samples === 0
                      ? language === "kh"
                        ? "សំណុំទិន្នន័យនេះមិនទាន់មានគំរូទិន្នន័យដែលបានស្រង់ចេញនៅឡើយទេ។"
                        : "This dataset does not contain extracted visual samples yet."
                      : language === "kh"
                        ? "មិនមានគំរូទិន្នន័យដែលត្រូវនឹងលក្ខខណ្ឌចម្រាញ់នេះទេ។"
                        : "No samples match the selected class or split filter."}
                  </p>
                  {(selectedClass !== "all" || selectedSplit !== "all" || searchQuery) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedClass("all");
                        setSelectedSplit("all");
                        setSearchQuery("");
                        setPage(1);
                      }}
                      className="rounded-xl text-xs cursor-pointer"
                    >
                      {language === "kh" ? "សម្អាតតម្រង" : "Clear Filters"}
                    </Button>
                  )}
                </Card>
              ) : viewMode === "grid" ? (
                /* ── Grid Visual Gallery (Images & Videos) ── */
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {dataset.samples.map((sample) => {
                    const isImage = sample.content_type?.startsWith("image/");
                    const isVideo = sample.content_type?.startsWith("video/");
                    const isAudio = sample.content_type?.startsWith("audio/");

                    return (
                      <div
                        key={sample.id}
                        className="group relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0c1222] shadow-xs hover:border-emerald-500/50 hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden"
                      >
                        {/* Visual Media Canvas */}
                        <div className="relative aspect-video w-full bg-slate-900 overflow-hidden flex items-center justify-center">
                          {isImage && sample.preview_url && !brokenImages[sample.id] ? (
                            <>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sample.preview_url}
                                alt={sample.filename || sample.label}
                                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 cursor-pointer"
                                loading="lazy"
                                onClick={() => setActiveLightboxSample(sample)}
                                onError={() => setBrokenImages((prev) => ({ ...prev, [sample.id]: true }))}
                              />
                              {/* Hover zoom button */}
                              <button
                                type="button"
                                onClick={() => setActiveLightboxSample(sample)}
                                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                                title="Click to view full image"
                              >
                                <span className="p-2 rounded-xl bg-black/60 backdrop-blur-md flex items-center gap-1.5 text-xs font-semibold">
                                  <Maximize2 className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "មើលធំ" : "View"}</span>
                                </span>
                              </button>
                            </>
                          ) : isImage && brokenImages[sample.id] ? (
                            <div className="p-4 flex flex-col items-center justify-center text-slate-400 space-y-1">
                              <FileImage className="w-8 h-8 text-slate-500" />
                              <span className="text-[10px] font-mono text-slate-400">Preview not available</span>
                            </div>
                          ) : isVideo && sample.preview_url ? (
                            <video
                              src={sample.preview_url}
                              controls
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                          ) : isAudio && sample.preview_url ? (
                            <div className="p-4 w-full flex flex-col items-center justify-center space-y-2">
                              <FileAudio className="w-8 h-8 text-emerald-400" />
                              <audio controls src={sample.preview_url} className="w-full h-8" />
                            </div>
                          ) : (
                            <div className="p-4 flex flex-col items-center justify-center text-slate-400 space-y-1">
                              <FileText className="w-8 h-8 text-slate-500" />
                              <span className="text-[10px] font-mono uppercase tracking-wider">
                                {sample.content_type?.split("/")[1] || "Data"}
                              </span>
                            </div>
                          )}

                          {/* Split Badge overlay */}
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/70 backdrop-blur-md text-emerald-400 border border-emerald-500/30">
                            {sample.split}
                          </span>
                        </div>

                        {/* Card Info & Individual Download Button */}
                        <div className="p-3.5 space-y-2">
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                {sample.label}
                              </p>
                              <p className="text-[11px] font-mono text-slate-400 truncate" title={sample.filename}>
                                {sample.filename}
                              </p>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0 mt-0.5">
                              {formatBytes(sample.byte_size)}
                            </span>
                          </div>

                          {/* Individual Download Action */}
                          {sample.download_url && (
                            <Button
                              asChild
                              size="sm"
                              variant="outline"
                              className="w-full h-8 rounded-xl text-xs font-semibold border-slate-200 dark:border-slate-800 hover:bg-emerald-500/10 hover:border-emerald-500/40 text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 gap-1.5 cursor-pointer"
                            >
                              <a href={sample.download_url} download={sample.filename}>
                                <Download className="w-3.5 h-3.5" />
                                <span>{language === "kh" ? "ទាញយកឯកសារនេះ" : "Download File"}</span>
                              </a>
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* ── Table / List View ── */
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c1222] overflow-hidden shadow-xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase font-bold text-slate-400">
                        <tr>
                          <th className="p-3 pl-4">Preview</th>
                          <th className="p-3">Filename</th>
                          <th className="p-3">Class Label</th>
                          <th className="p-3">Split</th>
                          <th className="p-3">Format</th>
                          <th className="p-3">Size</th>
                          <th className="p-3 pr-4 text-right">Download</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {dataset.samples.map((sample) => (
                          <tr key={sample.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors">
                            <td className="p-3 pl-4">
                              <div className="w-12 h-10 rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center">
                                {sample.content_type?.startsWith("image/") && sample.preview_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={sample.preview_url}
                                    alt={sample.label}
                                    className="w-full h-full object-cover cursor-pointer"
                                    onClick={() => setActiveLightboxSample(sample)}
                                  />
                                ) : (
                                  <FileText className="w-4 h-4 text-slate-400" />
                                )}
                              </div>
                            </td>
                            <td className="p-3 font-mono font-medium text-slate-900 dark:text-white truncate max-w-xs">
                              {sample.filename}
                            </td>
                            <td className="p-3 font-bold text-emerald-600 dark:text-emerald-400">
                              {sample.label}
                            </td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                {sample.split}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-400">
                              {sample.content_type}
                            </td>
                            <td className="p-3 font-mono text-slate-500">
                              {formatBytes(sample.byte_size)}
                            </td>
                            <td className="p-3 pr-4 text-right">
                              {sample.download_url && (
                                <Button
                                  asChild
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 px-2.5 rounded-lg text-emerald-600 hover:text-emerald-500 hover:bg-emerald-500/10 cursor-pointer gap-1"
                                >
                                  <a href={sample.download_url} download={sample.filename}>
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download</span>
                                  </a>
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ── Pagination Controls ── */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <span>
                    {language === "kh"
                      ? `បង្ហាញគំរូ ${((page - 1) * limit) + 1}–${Math.min(page * limit, totalFiltered)} នៃសរុប ${totalFiltered.toLocaleString()}`
                      : `Showing ${((page - 1) * limit) + 1}–${Math.min(page * limit, totalFiltered)} of ${totalFiltered.toLocaleString()} samples`}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || loading}
                      onClick={() => handlePageChange(page - 1)}
                      className="h-8 px-3 rounded-xl text-xs cursor-pointer"
                    >
                      ← {language === "kh" ? "មុន" : "Previous"}
                    </Button>

                    <span className="px-3 py-1 rounded-xl bg-slate-100 dark:bg-slate-900 font-semibold text-slate-900 dark:text-white">
                      {page} / {totalPages}
                    </span>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages || loading}
                      onClick={() => handlePageChange(page + 1)}
                      className="h-8 px-3 rounded-xl text-xs cursor-pointer"
                    >
                      {language === "kh" ? "បន្ទាប់" : "Next"} →
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* ── Complete Archive Packages Download Section ── */}
            {dataset.archives && dataset.archives.length > 0 && (
              <div className="rounded-2xl p-6 bg-slate-100/80 dark:bg-[#0c1222] border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <FolderArchive className="w-5 h-5 text-emerald-500" />
                  <div>
                    <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                      {language === "kh" ? "កញ្ចប់ទិន្នន័យពេញលេញ (Full Archives)" : "Download Full Dataset Archives"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {language === "kh"
                        ? "ទាញយកឯកសារកញ្ចប់ ZIP ដើមទាំងមូល ដើម្បីប្រើប្រាស់ក្នុងការស្រាវជ្រាវក្រៅបណ្តាញ"
                        : "Download the complete unified ZIP archives for offline training and research"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dataset.archives.map((arch, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 dark:text-white truncate">
                          {arch.filename}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {formatBytes(arch.size_bytes)} · ZIP Archive
                        </p>
                      </div>

                      <Button
                        asChild
                        size="sm"
                        className="h-8 px-3 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 cursor-pointer gap-1.5"
                      >
                        <a href={arch.download_url} download={arch.filename}>
                          <Download className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "ទាញយក" : "Download"}</span>
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* ── Fullscreen Image Lightbox Modal ── */}
      {activeLightboxSample && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setActiveLightboxSample(null)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-slate-950 rounded-3xl border border-slate-800 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="p-4 px-6 border-b border-slate-800/80 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Badge className="bg-emerald-600 text-white text-xs font-semibold">
                  {activeLightboxSample.label}
                </Badge>
                <span className="text-xs font-mono text-slate-300 truncate">
                  {activeLightboxSample.filename}
                </span>
                <span className="text-xs text-slate-500">
                  ({formatBytes(activeLightboxSample.byte_size)})
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activeLightboxSample.download_url && (
                  <Button
                    asChild
                    size="sm"
                    className="h-8 px-3 rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer gap-1.5"
                  >
                    <a
                      href={activeLightboxSample.download_url}
                      download={activeLightboxSample.filename}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "ទាញយករូបភាព" : "Download Image"}</span>
                    </a>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setActiveLightboxSample(null)}
                  className="h-8 w-8 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Modal Image Viewport */}
            <div className="relative flex-1 p-4 flex items-center justify-center bg-black/95 overflow-hidden">
              {currentSampleIndex > 0 && (
                <button
                  type="button"
                  onClick={handlePrevSample}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-900/80 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 transition-all cursor-pointer shadow-lg"
                  title="Previous sample (Left Arrow)"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeLightboxSample.preview_url || ""}
                alt={activeLightboxSample.filename}
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-xl select-none"
              />

              {dataset?.samples && currentSampleIndex >= 0 && currentSampleIndex < dataset.samples.length - 1 && (
                <button
                  type="button"
                  onClick={handleNextSample}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-slate-900/80 border border-slate-700 text-white flex items-center justify-center hover:bg-slate-800 transition-all cursor-pointer shadow-lg"
                  title="Next sample (Right Arrow)"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Modal Footer info */}
            <div className="p-3 px-6 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-3">
                {currentSampleIndex >= 0 && dataset?.samples && (
                  <span className="font-semibold text-white">
                    {currentSampleIndex + 1} / {dataset.samples.length}
                  </span>
                )}
                <span>Split: <strong>{activeLightboxSample.split}</strong></span>
                <span>Type: <strong>{activeLightboxSample.content_type}</strong></span>
              </div>
              <span className="font-mono text-[10px]">ID: {activeLightboxSample.id}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}