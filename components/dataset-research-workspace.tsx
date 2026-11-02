"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  ClipboardCheck,
  Copy,
  Cpu,
  Database,
  FileCheck2,
  FlaskConical,
  FolderTree,
  Globe,
  Info,
  Loader2,
  Link2,
  Download,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  UploadCloud,
  Camera,
  BarChart3,
  Mail,
  Trash2,
  Lock,
  Eye,
  ExternalLink,
} from "lucide-react";
import { LiveModelTestingModal } from "./live-model-testing-modal";
import { DatasetAnalyticsDashboard } from "./dataset-analytics-dashboard";
import { PredictionFeedbackTriageCard } from "./prediction-feedback-triage-card";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { datasetCopy } from "@/lib/dataset-copy";
import {
  submitResearcherTrainingJob,
  listResearcherTrainingJobs,
  type TrainingJobItem,
} from "@/lib/api";
import {
  CADT20_LABELS,
  type CADT20Label,
  claimPeerReview,
  createCollection,
  createVersion,
  decideAccessRequest,
  deleteDatasetVersion,
  directUploadDataset,
  getDatasetVersion,
  getDatasetDownloads,
  getPublicDatasetPreview,
  type PublicDatasetPreview,
  getPublicDatasets,
  getPeerReviewMaterials,
  getPeerReviewQueue,
  listAccessRequests,
  listCollections,
  listMyAccessRequests,
  listVersionSources,
  listVersions,
  publishDataset,
  resolveDatasetFinding,
  submitDatasetForReview,
  submitPeerReview,
  withdrawDataset,
  getDatasetVersionSamples,
  type DatasetCollection,
  type DatasetSampleItem,
  type DatasetSamplesPage,
  type DatasetVersion,
  type PublicDataset,
} from "@/lib/datasets";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type VersionSummary = { id: string; state: string; validation_status: string; review_status: string; created_at?: string };
type ReviewAssignment = { id: string; title: string; sample_count: number; label_count: number };
type ReviewMaterials = Awaited<ReturnType<typeof getPeerReviewMaterials>>;

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

type DatasetLanguageCopy = { [Key in keyof typeof datasetCopy.en]: string };

function statusLabel(status: string, copy: DatasetLanguageCopy) {
  if (status === "pending") return copy.pending;
  if (status === "approved") return copy.approved;
  if (status === "rejected") return copy.rejected;
  if (status === "draft") return copy.draft;
  if (status === "review_pending") return copy.reviewPendingState;
  if (status === "immutable") return copy.immutable;
  if (status === "published") return copy.published;
  if (status === "withdrawn") return copy.withdrawn;
  if (status === "ready") return copy.ready;
  if (status === "blocked") return copy.blocked;
  if (status === "completed") return copy.reviewComplete;
  return status;
}

interface DatasetResearchWorkspaceProps {
  token: string | undefined;
  initialView?: "mine" | "community" | "reviews";
  initialStage?: "list" | "source" | "upload" | "samples" | "analytics" | "train";
}

const SUPPORTED_DATASET_EXTENSIONS = [
  ".zip", ".csv", ".tsv", ".json", ".jsonl", ".parquet", ".npy", ".npz",
  ".txt", ".yaml", ".yml", ".xml", ".arff", ".feather", ".h5", ".hdf5",
  ".pkl", ".pt", ".pth", ".onnx", ".pdf", ".xlsx",
  ".mp4", ".mov", ".webm", ".avi", ".mkv", ".jpg", ".jpeg", ".png", ".webp",
  ".gif", ".bmp", ".wav", ".mp3", ".ogg", ".flac",
];

function isSupportedDatasetFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return SUPPORTED_DATASET_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function DatasetResearchWorkspace({
  token,
  initialView = "mine",
  initialStage = "list",
}: DatasetResearchWorkspaceProps) {
  const { language } = useLanguage();
  const copy = datasetCopy[language];
  const [view, setView] = useState<"mine" | "community" | "reviews">(initialView);
  const [publicDatasets, setPublicDatasets] = useState<PublicDataset[]>([]);
  const [publicSearch, setPublicSearch] = useState("");
  const [publicLoading, setPublicLoading] = useState(false);
  const [collections, setCollections] = useState<DatasetCollection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<DatasetCollection | null>(null);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<DatasetVersion | null>(null);
  const [versionSources, setVersionSources] = useState<Array<{ id: string; title: string; license: string; allowed_use: string }>>([]);
  const [accessRequests, setAccessRequests] = useState<Array<{ id: string; dataset_version_id: string; status: string; request_reason: string; requested_at: string }>>([]);
  const [myRequests, setMyRequests] = useState<Array<{ id: string; dataset_version_id: string; dataset_title: string; status: string; request_reason: string; decision_reason: string | null }>>([]);
  const [downloads, setDownloads] = useState<Record<string, Array<{ filename: string; size_bytes: number; download_url: string; expires_in_seconds: number }>>>({});
  const [assignments, setAssignments] = useState<ReviewAssignment[]>([]);
  const [materials, setMaterials] = useState<ReviewMaterials | null>(null);
  const [activeReviewId, setActiveReviewId] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [stage, setStage] = useState<"list" | "source" | "upload" | "samples" | "analytics" | "train">(initialStage);

  const [isLiveTesterOpen, setIsLiveTesterOpen] = useState(false);
  const [liveTesterModelVersion, setLiveTesterModelVersion] = useState<string>("");

  const [samplesPage, setSamplesPage] = useState<DatasetSamplesPage | null>(null);
  const [samplesLoading, setSamplesLoading] = useState(false);
  const [sampleSplit, setSampleSplit] = useState("all");
  const [sampleLabel, setSampleLabel] = useState("all");
  const [samplePage, setSamplePage] = useState(1);

  const [trainingJobs, setTrainingJobs] = useState<TrainingJobItem[]>([]);
  const [trainingJobsLoading, setTrainingJobsLoading] = useState(false);
  const [modelVersionInput, setModelVersionInput] = useState("");
  const [submittingTraining, setSubmittingTraining] = useState(false);
  const [lastSubmittedJobId, setLastSubmittedJobId] = useState<string | null>(null);

  const [showNewDatasetForm, setShowNewDatasetForm] = useState(false);

  useEffect(() => {
    if (initialView) setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (initialStage) setStage(initialStage);
  }, [initialStage]);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [uploadPercent, setUploadPercent] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [confirmRights, setConfirmRights] = useState(false);
  const [publishPublicly, setPublishPublicly] = useState(false);
  const [resolutionNote, setResolutionNote] = useState("");
  const [recommendation, setRecommendation] = useState<"approve" | "request_changes" | "reject">("approve");
  const [feedback, setFeedback] = useState("");
  const [copiedLabelSlug, setCopiedLabelSlug] = useState<string | null>(null);
  const [labelSearch, setLabelSearch] = useState("");
  const [labelCategory, setLabelCategory] = useState<string>("all");
  const [showLabelReference, setShowLabelReference] = useState(false);
  const [showFolderGuide, setShowFolderGuide] = useState(false);

  // Direct Upload State
  const [uploadMode, setUploadMode] = useState<"zip" | "url" | "presets">("zip");
  const [datasetVisibility, setDatasetVisibility] = useState<"public" | "private">("public");
  const [directTitle, setDirectTitle] = useState("");
  const [directDescription, setDirectDescription] = useState("");
  const [directFile, setDirectFile] = useState<File | null>(null);
  const [directUrl, setDirectUrl] = useState("");
  const [uploadingDirect, setUploadingDirect] = useState(false);
  const [directUploadPercent, setDirectUploadPercent] = useState(0);
  const [isDraggingDirect, setIsDraggingDirect] = useState(false);
  const [isDraggingSidebar, setIsDraggingSidebar] = useState(false);

  const handleCopySlug = useCallback((slug: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(slug).then(() => {
        setCopiedLabelSlug(slug);
        setTimeout(() => setCopiedLabelSlug(null), 2000);
      });
    }
  }, []);

  const filteredLabels = useMemo(() => {
    return CADT20_LABELS.filter((lbl) => {
      const matchesCategory = labelCategory === "all" || lbl.category === labelCategory;
      const query = labelSearch.trim().toLowerCase();
      const matchesSearch =
        !query ||
        lbl.name.toLowerCase().includes(query) ||
        lbl.khmer_gloss.toLowerCase().includes(query) ||
        lbl.category.toLowerCase().includes(query) ||
        lbl.aliases.some((a) => a.toLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
  }, [labelCategory, labelSearch]);

  const uniqueCategories = useMemo(() => {
    return Array.from(new Set(CADT20_LABELS.map((lbl) => lbl.category)));
  }, []);


  const selectedCollectionRef = useRef<DatasetCollection | null>(selectedCollection);
  useEffect(() => {
    selectedCollectionRef.current = selectedCollection;
  }, [selectedCollection]);

  const initialStageRef = useRef(initialStage);
  useEffect(() => {
    initialStageRef.current = initialStage;
  }, [initialStage]);

  const run = useCallback(async <T,>(operation: () => Promise<T>) => {
    setError("");
    try {
      return await operation();
    } catch (cause) {
      setError(errorMessage(cause));
      return null;
    }
  }, []);

  const loadSamples = useCallback(
    async (
      versionId: string,
      pageNum = 1,
      splitFilter = sampleSplit,
      labelFilter = sampleLabel,
    ) => {
      if (!token || !versionId) return;
      setSamplesLoading(true);
      try {
        const res = await getDatasetVersionSamples(
          apiUrl,
          versionId,
          {
            split: splitFilter === "all" ? undefined : splitFilter,
            label: labelFilter === "all" ? undefined : labelFilter,
            page: pageNum,
            limit: 24,
          },
          token,
        );
        setSamplesPage(res);
      } catch (err) {
        console.error("Failed to load version samples:", err);
      } finally {
        setSamplesLoading(false);
      }
    },
    [token, sampleSplit, sampleLabel],
  );

  const loadTrainingJobs = useCallback(async () => {
    if (!token) return;
    setTrainingJobsLoading(true);
    try {
      const jobs = await listResearcherTrainingJobs(apiUrl, token);
      setTrainingJobs(jobs);
    } catch (err) {
      console.error("Failed to load training jobs:", err);
    } finally {
      setTrainingJobsLoading(false);
    }
  }, [token]);

  const [researcherTrainScope, setResearcherTrainScope] = useState<"all" | "current">("all");

  const handleTrainSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!token) return;
    const defaultTag = researcherTrainScope === "all"
      ? `cadt20-all-datasets-${Date.now().toString().slice(-4)}`
      : `model-${selectedVersion?.id.slice(0, 8) || "run"}`;
    const cleanTag = (modelVersionInput.trim() || defaultTag).toLowerCase().replace(/[^a-z0-9._-]/g, "-");
    setSubmittingTraining(true);
    setError("");
    try {
      const payload = researcherTrainScope === "all"
        ? { train_all: true, model_version: cleanTag }
        : { dataset_version_id: selectedVersion?.id, model_version: cleanTag };
      const job = await submitResearcherTrainingJob(apiUrl, token, payload);
      setNotice(`${copy.trainingJobQueued} ${job.id}`);
      setLastSubmittedJobId(job.id);
      setModelVersionInput("");
      await loadTrainingJobs();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmittingTraining(false);
    }
  };

  const openVersion = useCallback(async (versionId: string, preferredStage?: "list" | "source" | "upload" | "samples" | "analytics" | "train") => {
    if (!token) return;
    setLoading(true);
    const detail = await run(() => getDatasetVersion(apiUrl, versionId, token));
    if (detail) {
      setSelectedVersion(detail);
      const sources = await run(() => listVersionSources(apiUrl, versionId, token));
      const sourceList = sources?.items || [];
      setVersionSources(sourceList);

      if (preferredStage) {
        setStage(preferredStage);
        if (preferredStage === "samples") {
          void loadSamples(versionId, 1);
        } else if (preferredStage === "train") {
          void loadTrainingJobs();
        }
      } else if (detail.sample_count > 0) {
        setStage("samples");
        void loadSamples(versionId, 1);
      } else {
        setStage("upload");
      }
      setConfirmRights(false);
      setPublishPublicly(detail.publication_opt_in);
    }
    setLoading(false);
  }, [loadSamples, loadTrainingJobs, run, token]);

  const hasActiveResearcherJobs = useMemo(
    () => trainingJobs.some((j) => j.state === "queued" || j.state === "running"),
    [trainingJobs]
  );

  const handleTogglePublication = useCallback(async () => {
    if (!token || !selectedVersion) return;
    setSaving(true);
    setError("");
    const isCurrentlyPublished = selectedVersion.publication_status === "published";
    const result = await run(() =>
      isCurrentlyPublished
        ? withdrawDataset(apiUrl, selectedVersion.id, token)
        : publishDataset(apiUrl, selectedVersion.id, token)
    );
    if (result) {
      setNotice(result.message);
      await openVersion(selectedVersion.id, stage);
      void loadPublicCatalog(publicSearch);
    }
    setSaving(false);
  }, [token, selectedVersion, run, openVersion, stage, publicSearch]);

  const handleDeleteSelectedVersion = useCallback(async () => {
    if (!token || !selectedVersion) return;
    setSaving(true);
    setError("");
    const result = await run(() => deleteDatasetVersion(apiUrl, selectedVersion.id, token));
    if (result) {
      setNotice(result.message);
      setSelectedVersion(null);
      await loadCollections();
      void loadPublicCatalog(publicSearch);
    }
    setSaving(false);
  }, [token, selectedVersion, run, publicSearch]);

  useEffect(() => {
    if (!token || !hasActiveResearcherJobs) return;
    const interval = setInterval(async () => {
      try {
        const freshJobs = await listResearcherTrainingJobs(apiUrl, token);
        setTrainingJobs((prevJobs) => {
          freshJobs.forEach((newJob) => {
            const prev = prevJobs.find((p) => p.id === newJob.id);
            if (prev && (prev.state === "queued" || prev.state === "running") && newJob.state === "succeeded") {
              setNotice(
                language === "kh"
                  ? `ការបង្វឹកម៉ូដែល ${newJob.model_version || ""} បានបញ្ចប់ដោយជោគជ័យ!`
                  : `Training job for ${newJob.model_version || "model"} finished successfully!`
              );
            }
          });
          return freshJobs;
        });
      } catch {
        // silent polling catch
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [token, hasActiveResearcherJobs, language]);

  const loadVersions = useCallback(async (collection: DatasetCollection, autoSelectVersionId?: string, preferredStage?: "list" | "source" | "upload" | "samples" | "analytics" | "train") => {
    if (!token) return;
    selectedCollectionRef.current = collection;
    setSelectedCollection(collection);
    setLoading(true);
    const response = await run(() => listVersions(apiUrl, collection.id, token));
    if (response) {
      setVersions(response.items);
      const targetVersionId = autoSelectVersionId || response.items[0]?.id;
      if (targetVersionId) {
        await openVersion(targetVersionId, preferredStage);
      } else {
        setSelectedVersion(null);
        setVersionSources([]);
        setStage("list");
      }
    }
    const requests = await run(() => listAccessRequests(apiUrl, collection.id, token));
    if (requests) setAccessRequests(requests.items);
    setLoading(false);
  }, [run, token, openVersion]);

  const loadCollections = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    const response = await run(() => listCollections(apiUrl, token));
    if (response) {
      setCollections(response.items);
      if (response.items.length > 0 && !selectedCollectionRef.current) {
        void loadVersions(response.items[0], undefined, initialStageRef.current);
      }
    }
    setLoading(false);
  }, [run, token, loadVersions]);

  const loadOwnerRequests = useCallback(async () => {
    if (!token) return;
    const response = await run(() => listMyAccessRequests(apiUrl, token));
    if (response) setMyRequests(response.items);
  }, [run, token]);

  const loadAssignments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    const response = await run(() => getPeerReviewQueue(apiUrl, token));
    if (response) setAssignments(response.items);
    const requests = await run(() => listMyAccessRequests(apiUrl, token));
    if (requests) setMyRequests(requests.items);
    setLoading(false);
  }, [run, token]);

  const loadPublicCatalog = useCallback(async (queryText = publicSearch) => {
    setPublicLoading(true);
    const response = await run(() => getPublicDatasets(apiUrl, { query: queryText, page: 1, limit: 50 }));
    if (response) {
      setPublicDatasets(response.items);
    }
    setPublicLoading(false);
  }, [run, publicSearch]);

  useEffect(() => {
    void loadCollections();
    void loadOwnerRequests();
    void loadPublicCatalog("");
    if (initialView === "reviews") {
      void loadAssignments();
    }
  }, [loadCollections, loadOwnerRequests, loadPublicCatalog, loadAssignments, initialView]);

  const handleDirectUploadSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) {
      setError(
        language === "kh"
          ? "សូមចូលប្រើគណនីរបស់អ្នកស្រាវជ្រាវជាមុនសិន ដើម្បីផ្ទុកឡើងសំណុំទិន្នន័យ។"
          : "Please sign in with researcher or admin privileges to upload datasets."
      );
      return;
    }
    if (!directTitle.trim()) {
      setError(
        language === "kh"
          ? "សូមបញ្ចូលចំណងជើងសំណុំទិន្នន័យ (Title) ជាមុនសិន។"
          : (copy.title || "Title") + " is required. Please enter a dataset title."
      );
      return;
    }
    if (uploadMode === "zip" && !directFile) {
      setError(
        language === "kh"
          ? "សូមជ្រើសរើស ឬទម្លាក់ឯកសារសំណុំទិន្នន័យ (.zip, .csv, .json, .parquet, .npy, ឬមេឌៀ) ដើម្បីផ្ទុកឡើង។"
          : "Please select or drop a dataset file (.zip, .csv, .json, .parquet, .npy, or media) to upload."
      );
      return;
    }
    if ((uploadMode === "url" || uploadMode === "presets") && !directUrl.trim()) {
      setError(
        language === "kh"
          ? "សូមបញ្ចូល ឬជ្រើសរើសតំណភ្ជាប់ទាញយកសំណុំទិន្នន័យ (.zip)។"
          : "Please enter or select a direct dataset download URL."
      );
      return;
    }

    setUploadingDirect(true);
    setError("");
    setNotice("");
    setDirectUploadPercent(25);
    try {
      const result = await directUploadDataset(
        apiUrl,
        {
          title: directTitle.trim(),
          description: directDescription.trim() || undefined,
          file: uploadMode === "zip" ? directFile! : undefined,
          url: (uploadMode === "url" || uploadMode === "presets") ? directUrl.trim() : undefined,
          is_public: datasetVisibility === "public",
        },
        token,
      );
      setDirectUploadPercent(100);
      setNotice(
        `${copy.directUploadSuccess} (${result.sample_count} ${copy.samples}, ${result.label_count} ${copy.labelCount}).`
      );
      setDirectTitle("");
      setDirectDescription("");
      setDirectFile(null);
      setDirectUrl("");
      setShowNewDatasetForm(false);

      // Refresh collections and select newly created dataset version
      void loadPublicCatalog("");
      const refreshed = await run(() => listCollections(apiUrl, token));
      if (refreshed && refreshed.items.length > 0) {
        setCollections(refreshed.items);
        const createdCol = refreshed.items.find((c) => c.id === result.collection_id) || refreshed.items[0];
        setSelectedCollection(createdCol);
        await loadVersions(createdCol, result.id, "samples");
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUploadingDirect(false);
      setDirectUploadPercent(0);
    }
  };



  const createNewVersion = async () => {
    if (!token || !selectedCollection) return;
    setDirectTitle(`${selectedCollection.title} (New Version)`);
    setStage("upload");
  };



  const submitForReview = async () => {
    if (!token || !selectedVersion || !confirmRights) return;
    setSaving(true);
    const response = await run(() => submitDatasetForReview(apiUrl, selectedVersion.id, { publish_publicly: publishPublicly, confirm_rights: true }, token));
    if (response) {
      setNotice(response.next_step);
      await openVersion(selectedVersion.id);
      setStage("list");
      if (selectedCollection) await loadVersions(selectedCollection, selectedVersion.id, "list");
    }
    setSaving(false);
  };

  const resolveFinding = async (findingId: string) => {
    if (!token || !selectedVersion || resolutionNote.trim().length < 1) return;
    setSaving(true);
    const response = await run(() => resolveDatasetFinding(apiUrl, selectedVersion.id, findingId, resolutionNote.trim(), token));
    if (response) {
      setResolutionNote("");
      const updated = await run(() => getDatasetVersion(apiUrl, selectedVersion.id, token));
      if (updated) setSelectedVersion(updated);
    }
    setSaving(false);
  };

  const handleDecision = async (requestId: string, action: "approve" | "reject") => {
    if (!token || !selectedCollection) return;
    setSaving(true);
    const response = await run(() => decideAccessRequest(apiUrl, requestId, { action }, token));
    if (response) {
      setNotice(action === "approve" ? copy.approve : copy.reject);
      const updated = await listAccessRequests(apiUrl, selectedCollection.id, token);
      setAccessRequests(updated.items);
    }
    setSaving(false);
  };

  const loadDownloads = async (versionId: string) => {
    if (!token) return;
    const response = await run(() => getDatasetDownloads(apiUrl, versionId, token));
    if (response) setDownloads((current) => ({ ...current, [versionId]: response.items }));
  };

  const [datasetDetail, setDatasetDetail] = useState<PublicDatasetPreview | null>(null);
  const openDatasetDetail = async (versionId: string) => {
    if (!token) return;
    const response = await run(() => getPublicDatasetPreview(apiUrl, versionId, token));
    if (response) setDatasetDetail(response);
  };

  const loadReview = async (versionId: string, claim: boolean) => {
    if (!token) return;
    setSaving(true);
    const result = await run(async () => {
      if (claim) await claimPeerReview(apiUrl, versionId, token);
      return getPeerReviewMaterials(apiUrl, versionId, token);
    });
    if (result) {
      setActiveReviewId(versionId);
      setMaterials(result);
      setFeedback("");
    }
    setSaving(false);
    await loadAssignments();
  };

  const changeReviewPage = async (page: number) => {
    if (!token || !activeReviewId) return;
    const result = await run(() => getPeerReviewMaterials(apiUrl, activeReviewId, token, page));
    if (result) setMaterials(result);
  };

  const sendPeerFeedback = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !activeReviewId || feedback.trim().length < 10) return;
    setSaving(true);
    const result = await run(() => submitPeerReview(apiUrl, activeReviewId, { recommendation, feedback: feedback.trim() }, token));
    if (result) {
      setNotice(result.message || copy.feedbackSent);
      setMaterials(null);
      setActiveReviewId("");
      await loadAssignments();
    }
    setSaving(false);
  };

  const navButton = (key: "mine" | "community" | "reviews", label: string) => (
    <button
      type="button"
      onClick={() => {
        setView(key);
        setError("");
        if (key === "reviews") void loadAssignments();
        if (key === "community") void loadPublicCatalog(publicSearch);
      }}
      className={"rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer " + (view === key ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground hover:text-foreground")}
    >
      {label}
    </button>
  );

  const renderDirectUploadCard = (isMainEmptyState = false) => (
    <Card className="rounded-2xl shadow-xs border">
      <CardHeader className="p-4 sm:p-5 space-y-1 pb-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 text-primary" />
            <CardTitle className="text-base font-bold">
              {copy.quickUploadTitle}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFolderGuide(!showFolderGuide)}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>{showFolderGuide ? (language === "kh" ? "លាក់ទម្រង់ថត" : "Hide Schema") : (language === "kh" ? "ទម្រង់ថត ZIP" : "Folder Schema")}</span>
            </button>
            <Badge
              variant="outline"
              className="text-[10px] border-primary/30 text-primary bg-primary/10 font-medium"
            >
              {datasetVisibility === "public"
                ? (language === "kh" ? "🌐 សាធារណៈ" : "🌐 Public Dataset")
                : (language === "kh" ? "🔒 ឯកជន" : "🔒 Private Dataset")}
            </Badge>
          </div>
        </div>
        <CardDescription className="text-xs text-muted-foreground line-clamp-1">
          {copy.quickUploadSubtitle}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 sm:p-5 pt-0 space-y-3.5">
        {selectedVersion && (selectedVersion.sample_count ?? 0) > 0 && !isMainEmptyState && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
            <div className="flex items-center gap-2 font-medium text-emerald-800 dark:text-emerald-300 min-w-0">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="truncate">
                <strong>{selectedVersion.sample_count.toLocaleString()} {copy.samples} ready.</strong>{" "}
                {language === "kh" ? "អ្នកអាចផ្ទុកបន្ថែម ឬពិនិត្យគំរូ។" : "Upload another archive to append, or explore."}
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setStage("samples");
                void loadSamples(selectedVersion.id, 1);
              }}
              className="h-7 px-2.5 text-[11px] cursor-pointer shrink-0"
            >
              <Database className="h-3 w-3 mr-1 text-primary" />
              {copy.viewSamples} →
            </Button>
          </div>
        )}

        <form onSubmit={(event) => void handleDirectUploadSubmit(event)} className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
            {/* Left 7 Columns: Source Selector & Dropzone */}
            <div className="lg:col-span-7 space-y-2.5">
              {/* Source Tabs */}
              <div className="flex items-center gap-1 p-0.5 rounded-xl border bg-muted/40">
                <button
                  type="button"
                  onClick={() => setUploadMode("zip")}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
                    uploadMode === "zip"
                      ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{copy.uploadModeZip || "Local ZIP"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode("url")}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
                    uploadMode === "url"
                      ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Hugging Face / URL</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode("presets")}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1 text-xs rounded-lg font-medium transition-all cursor-pointer ${
                    uploadMode === "presets"
                      ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Public Presets</span>
                </button>
              </div>

              {/* Mode A: Local File Dropzone */}
              {uploadMode === "zip" ? (
                <div className="space-y-2">
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingDirect(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setIsDraggingDirect(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingDirect(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) {
                        if (!isSupportedDatasetFile(file.name)) {
                          setError("Supported formats: .zip, .csv, .tsv, .json, .parquet, .npy, or media.");
                          return;
                        }
                        setDirectFile(file);
                        if (!directTitle.trim()) {
                          const clean = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                          setDirectTitle(clean.charAt(0).toUpperCase() + clean.slice(1));
                        }
                      }
                    }}
                    className={`flex h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-3 text-center transition-all ${
                      isDraggingDirect
                        ? "border-primary bg-primary/10 ring-2 ring-primary/40 scale-[1.01]"
                        : "border-primary/30 bg-muted/10 hover:bg-muted/20"
                    }`}
                  >
                    <UploadCloud className="h-6 w-6 text-primary mb-1" />
                    <span className="font-semibold text-xs sm:text-sm text-foreground">
                      {directFile ? directFile.name : (language === "kh" ? "ទម្លាក់ឯកសារ ឬចុចដើម្បីជ្រើសរើស" : "Drag & drop dataset file (.zip, media), or click")}
                    </span>
                    {directFile ? (
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="secondary" className="text-[10px] font-mono">
                          {(directFile.size / (1024 * 1024)).toFixed(2)} MB · Ready
                        </Badge>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setDirectFile(null);
                          }}
                          className="text-[10px] text-destructive hover:underline cursor-pointer font-medium"
                        >
                          ✕ Remove
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-muted-foreground mt-0.5">
                        Supports .zip, .csv, .json, .parquet, .npy, videos, images up to 2 GiB
                      </span>
                    )}
                    <input
                      type="file"
                      accept={SUPPORTED_DATASET_EXTENSIONS.join(",")}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setDirectFile(file);
                          if (!directTitle.trim()) {
                            const clean = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                            setDirectTitle(clean.charAt(0).toUpperCase() + clean.slice(1));
                          }
                        }
                      }}
                    />
                  </label>

                  {/* Inline Starter Template Link */}
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-xl border border-primary/20 bg-primary/[0.03] text-xs">
                    <span className="text-muted-foreground text-[11px]">
                      {language === "kh" ? "ចង់បានគំរូរៀបចំថត ZIP ស្រាប់?" : "Need structured folder starter?"}
                    </span>
                    <a
                      href="/downloads/signmate-dataset-template.zip"
                      download="signmate-dataset-template.zip"
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline text-[11px]"
                    >
                      <Download className="w-3 h-3" />
                      <span>{language === "kh" ? "ទាញយកគំរូ (.zip)" : "Download Template (.zip)"}</span>
                    </a>
                  </div>
                </div>
              ) : uploadMode === "url" ? (
                /* Mode B: Hugging Face / Open URL */
                <div className="space-y-2 p-3.5 rounded-2xl border bg-muted/20 text-xs">
                  <div className="flex items-center gap-2 font-semibold text-indigo-600 dark:text-indigo-400 text-xs">
                    <Globe className="w-4 h-4" />
                    <span>Hugging Face & Public Dataset URL</span>
                  </div>
                  <Input
                    required
                    type="url"
                    value={directUrl}
                    onChange={(event) => setDirectUrl(event.target.value)}
                    placeholder="https://huggingface.co/datasets/.../resolve/main/dataset.zip"
                    className="text-xs h-9 font-mono"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Direct ZIP links from Hugging Face, GitHub Releases, Zenodo, or Kaggle.
                  </p>
                </div>
              ) : (
                /* Mode C: Public Open Dataset Presets */
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div
                      onClick={() => {
                        setDirectTitle("Hugging Face Cambodian Sign Language Samples (KSL)");
                        setDirectDescription("Verified Khmer sign language gesture clips");
                        setDirectUrl("https://huggingface.co/datasets/signmate/ksl-samples/resolve/main/ksl_samples.zip");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                        directUrl.includes("ksl-samples")
                          ? "border-primary bg-primary/10 shadow-xs"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <p className="text-xs font-bold truncate">Hugging Face KSL</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">69 active signs</p>
                    </div>

                    <div
                      onClick={() => {
                        setDirectTitle("WLASL Open-Access Sign Vocabulary");
                        setDirectDescription("Word-level sign benchmark clips");
                        setDirectUrl("https://huggingface.co/datasets/signmate/wlasl-subset/resolve/main/wlasl_subset.zip");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                        directUrl.includes("wlasl")
                          ? "border-primary bg-primary/10 shadow-xs"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <p className="text-xs font-bold truncate">WLASL Open Signs</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">Cross-lingual set</p>
                    </div>

                    <div
                      onClick={() => {
                        setDirectTitle("CADT20 Benchmark Sign Collection");
                        setDirectDescription("Standard Cambodian Sign 20-sign set");
                        setDirectUrl("https://github.com/signmate12/dataset-releases/releases/download/v1.0/cadt20.zip");
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                        directUrl.includes("cadt20")
                          ? "border-primary bg-primary/10 shadow-xs"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <p className="text-xs font-bold truncate">CADT20 Baseline</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-1">20 essential signs</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Upload Progress Bar if active */}
              {uploadingDirect && (
                <div className="space-y-1 rounded-xl border p-2 bg-muted/20">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="flex items-center gap-1.5">
                      <Loader2 className="h-3 w-3 animate-spin text-primary" />
                      <span>{copy.directUploading}</span>
                    </span>
                    <span>{directUploadPercent}%</span>
                  </div>
                  <progress value={directUploadPercent} max={100} className="h-1.5 w-full accent-primary rounded-full overflow-hidden" />
                </div>
              )}
            </div>

            {/* Right 5 Columns: Metadata Inputs & Submit CTA */}
            <div className="lg:col-span-5 space-y-2.5 rounded-2xl border p-3.5 bg-card shadow-2xs">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  {copy.title} <span className="text-destructive">*</span>
                </label>
                <Input
                  required
                  maxLength={255}
                  value={directTitle}
                  onChange={(event) => setDirectTitle(event.target.value)}
                  placeholder="e.g. PoliceAI, Khmer Sign Vocabulary"
                  className="text-xs h-8 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-foreground">
                  {copy.description} <span className="text-muted-foreground font-normal">({language === "kh" ? "ស្រេចចិត្ត" : "optional"})</span>
                </label>
                <Input
                  maxLength={4000}
                  value={directDescription}
                  onChange={(event) => setDirectDescription(event.target.value)}
                  placeholder="Dataset description or notes"
                  className="text-xs h-8"
                />
              </div>

              {/* Compact Visibility Switcher */}
              <div className="space-y-1 pt-0.5">
                <label className="text-xs font-semibold text-foreground">
                  {language === "kh" ? "ភាពមើលឃើញ (Visibility)" : "Visibility"}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDatasetVisibility("public")}
                    className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      datasetVisibility === "public"
                        ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                        : "border-border hover:bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>Public</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDatasetVisibility("private")}
                    className={`py-1.5 px-2 rounded-xl border text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      datasetVisibility === "private"
                        ? "border-primary bg-primary/10 text-primary font-bold shadow-xs"
                        : "border-border hover:bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Private</span>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-1.5">
                <Button
                  type="submit"
                  disabled={uploadingDirect}
                  className="w-full text-xs font-semibold h-9 rounded-xl cursor-pointer gap-2 shadow-xs"
                >
                  {uploadingDirect ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : datasetVisibility === "public" ? (
                    <Globe className="h-4 w-4" />
                  ) : (
                    <UploadCloud className="h-4 w-4" />
                  )}
                  <span>
                    {uploadingDirect
                      ? copy.directUploading
                      : datasetVisibility === "public"
                        ? (language === "kh" ? "បោះពុម្ពផ្សាយសំណុំទិន្នន័យ" : "Publish Dataset")
                        : copy.directUploadButton}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        </form>

        {/* Collapsible Folder Structure Guide (Collapsed by default so no scrolling is needed) */}
        <div className="rounded-xl border bg-muted/20 p-2.5">
          <button
            type="button"
            onClick={() => setShowFolderGuide(!showFolderGuide)}
            className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <FolderTree className="h-3.5 w-3.5 text-primary" />
              <span>{copy.archiveStructureGuide || "ZIP Archive Folder Structure Guide"}</span>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-normal text-primary">
              {showFolderGuide ? (language === "kh" ? "លាក់" : "Hide") : (language === "kh" ? "មើលទម្រង់ថតគំរូ" : "View Structure Schema")}
              {showFolderGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </button>

          {showFolderGuide && (
            <div className="space-y-3 pt-3 mt-2 border-t text-xs">
              <p className="text-xs text-muted-foreground leading-relaxed">
                {copy.archiveStructureDesc}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" />
                    <span>Valid Archive Structure (Recommended)</span>
                  </div>
                  <pre className="p-2.5 rounded bg-background/80 font-mono text-[11px] overflow-x-auto text-muted-foreground border leading-tight">
{`my_sign_dataset.zip
├── hello/
│   ├── signer01/
│   │   └── sample_01.mp4
│   └── sample_02.mp4
├── doctor/
│   └── clip_01.mp4
├── water/
│   └── sample_03.mp4
└── ... (any sign folders)`}
                  </pre>
                  <p className="text-[11px] text-muted-foreground">
                    {language === "kh"
                      ? "រៀបចំឯកសារទៅក្នុងថតដែលមានឈ្មោះតាមសញ្ញានីមួយៗ (ឧ. hello/, doctor/, water/)។ ថតឈ្មោះអ្នកធ្វើសញ្ញា (ឧ. signer01/) គឺស្រេចចិត្ត ប៉ុន្តែត្រូវបានលើកទឹកចិត្ត។"
                      : "Organize files inside folders named after each sign (e.g. hello/, doctor/, water/). Subfolders for signers (e.g. signer01/) are optional but recommended."}
                  </p>
                  <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {language === "kh" ? "ចង់បានគំរូស្រាប់មែនទេ?" : "Ready-made starter structure:"}
                    </span>
                    <Button
                      asChild
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-[10px] rounded-md border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1 cursor-pointer"
                    >
                      <a href="/downloads/signmate-dataset-template.zip" download="signmate-dataset-template.zip">
                        <Download className="w-3 h-3" />
                        <span>{language === "kh" ? "ទាញយកគំរូ (.zip)" : "Download Template (.zip)"}</span>
                      </a>
                    </Button>
                  </div>
                </div>

                <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-400">
                    <Check className="h-3.5 w-3.5" />
                    <span>Open Multi-Domain Research Datasets (Supported)</span>
                  </div>
                  <pre className="p-2.5 rounded bg-background/80 font-mono text-[11px] overflow-x-auto text-muted-foreground border leading-tight">
{`research_bundle.zip (or standalone file)
├── benchmarks.csv
├── annotations.json
├── landmarks.npy / features.parquet
└── media_samples/
    └── clip01.mp4`}
                  </pre>
                  <p className="text-[11px] text-muted-foreground">
                    {language === "kh"
                      ? "អ្នកស្រាវជ្រាវក៏អាចផ្ទុកឡើងសំណុំទិន្នន័យទូទៅណាមួយ (.csv, .json, .parquet, .npy, .npz, ឬ .zip) ដើម្បីចែករំលែកជាមួយអ្នកស្រាវជ្រាវផ្សេងទៀតផងដែរ។"
                      : "Researchers can also upload any general dataset (.csv, .json, .parquet, .npy, .npz, or flat .zip bundles) to share with other researchers."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* CADT20 Benchmark Reference Directory (Collapsible) */}
        <div className="rounded-xl border bg-muted/20 p-2.5">
          <button
            type="button"
            onClick={() => setShowLabelReference(!showLabelReference)}
            className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[10px] py-0 px-1.5">CADT20</Badge>
              <span>{copy.approvedLabelsRef}</span>
            </div>
            <span className="flex items-center gap-1 text-[11px] font-normal text-primary">
              {showLabelReference
                ? (language === "kh" ? "លាក់" : "Hide")
                : (language === "kh" ? "មើលបញ្ជីសញ្ញាស្តង់ដារ" : "View CADT20 Glossary")}
              {showLabelReference ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </span>
          </button>

          {showLabelReference && (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-muted-foreground">
                {copy.approvedLabelsHelp}
              </p>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    type="text"
                    value={labelSearch}
                    onChange={(e) => setLabelSearch(e.target.value)}
                    placeholder={copy.filterLabelsPlaceholder}
                    className="text-xs pl-8 h-8"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  <Button
                    type="button"
                    variant={labelCategory === "all" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setLabelCategory("all")}
                    className="text-[11px] h-8 px-2 cursor-pointer"
                  >
                    All (20)
                  </Button>
                  {uniqueCategories.map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      variant={labelCategory === cat ? "default" : "outline"}
                      size="sm"
                      onClick={() => setLabelCategory(cat)}
                      className="text-[11px] h-8 px-2 capitalize cursor-pointer"
                    >
                      {cat.replace("_", " ")}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-1 max-h-72 overflow-y-auto pr-1">
                {filteredLabels.map((lbl) => (
                  <div
                    key={lbl.id}
                    className="flex items-center justify-between rounded-lg border bg-background/80 p-2.5 text-xs hover:border-primary/40 transition-colors"
                  >
                    <div className="space-y-0.5 truncate pr-1">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="text-[9px] px-1 py-0 h-4 font-mono">
                          #{lbl.id}
                        </Badge>
                        <code className="font-semibold text-primary font-mono text-xs">{lbl.name}</code>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground truncate">
                        <span className="font-medium text-foreground">{lbl.khmer_gloss}</span>
                        <span>·</span>
                        <span className="capitalize">{lbl.category.replace("_", " ")}</span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleCopySlug(lbl.name)}
                      title={copy.copySlug}
                      className="h-6 w-6 p-0 shrink-0 cursor-pointer text-muted-foreground hover:text-foreground"
                    >
                      {copiedLabelSlug === lbl.name ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );

  return (
    <section className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-end sm:justify-between shadow-xs">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <FlaskConical className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">{copy.researcherArea}</span>
          </div>
          <h2 className="text-2xl font-bold">{copy.labTitle}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{copy.labIntro}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {navButton("mine", copy.myDatasets)}
          {navButton("community", language === "kh" ? "សំណុំទិន្នន័យសហគមន៍" : "Community Datasets")}
          {navButton("reviews", copy.reviewAssignments)}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
          {notice}
        </div>
      )}

      {view === "mine" && (
        <>
          {/* Master-Detail Layout */}
          <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)] items-start">
            {/* Left Sidebar: My Datasets */}
            <div className="space-y-4">
              <Card className="rounded-2xl shadow-xs">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Database className="h-4 w-4 text-primary" />
                    {copy.myDatasets}
                  </CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowNewDatasetForm((prev) => !prev)}
                      className="h-8 text-xs font-medium cursor-pointer"
                    >
                      {showNewDatasetForm ? copy.cancel : `+ ${copy.createDatasetToggle}`}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => void loadCollections()}
                      aria-label={copy.refreshing}
                      className="h-8 w-8 cursor-pointer"
                    >
                      <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-primary" : ""}`} />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Create New Dataset Form */}
                  {(showNewDatasetForm || collections.length === 0) && (
                    <div className="space-y-3 rounded-xl border border-primary/30 p-3.5 bg-primary/5 shadow-2xs">
                      <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground pb-1">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        <span>{copy.newDataset}</span>
                      </div>

                      <form onSubmit={(event) => void handleDirectUploadSubmit(event)} className="space-y-3">
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {copy.quickUploadSubtitle}
                        </p>

                        {/* Upload Type Switcher (ZIP vs URL) */}
                        <div className="grid grid-cols-2 gap-1.5 p-0.5 rounded-lg border bg-background/80">
                          <button
                            type="button"
                            onClick={() => setUploadMode("zip")}
                            className={`flex items-center justify-center gap-1.5 py-1 text-xs rounded-md font-medium transition-all cursor-pointer ${
                              uploadMode === "zip"
                                ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Upload className="h-3 w-3" />
                            <span>{copy.uploadModeZip}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setUploadMode("url")}
                            className={`flex items-center justify-center gap-1.5 py-1 text-xs rounded-md font-medium transition-all cursor-pointer ${
                              uploadMode === "url"
                                ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Link2 className="h-3 w-3" />
                            <span>{copy.uploadModeUrl}</span>
                          </button>
                        </div>

                        <Input
                          required
                          maxLength={255}
                          value={directTitle}
                          onChange={(event) => setDirectTitle(event.target.value)}
                          placeholder={copy.title + (language === "kh" ? " (ឧ. សំណុំទិន្នន័យភាសាសញ្ញា, CADT20)" : " (e.g. Khmer Sign Vocabulary, CADT20)")}
                          className="text-xs"
                        />

                        <textarea
                          value={directDescription}
                          onChange={(event) => setDirectDescription(event.target.value)}
                          maxLength={4000}
                          rows={2}
                          placeholder={copy.description + " (optional)"}
                          className="w-full rounded-xl border bg-background p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
                        />

                        {/* Public vs Private Visibility Toggle in Sidebar */}
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDatasetVisibility("public")}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 px-2 text-[11px] font-medium transition-all cursor-pointer ${
                              datasetVisibility === "public"
                                ? "border-primary bg-primary/15 text-primary font-semibold"
                                : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Globe className="h-3 w-3" />
                            <span>{language === "kh" ? "សាធារណៈ (ចែករំលែក)" : "Public (Share)"}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDatasetVisibility("private")}
                            className={`flex items-center justify-center gap-1.5 rounded-lg border py-1.5 px-2 text-[11px] font-medium transition-all cursor-pointer ${
                              datasetVisibility === "private"
                                ? "border-primary bg-primary/15 text-primary font-semibold"
                                : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <Lock className="h-3 w-3" />
                            <span>{language === "kh" ? "ឯកជន (តែខ្ញុំ)" : "Private (Only Me)"}</span>
                          </button>
                        </div>

                        {uploadMode === "zip" ? (
                          <div className="space-y-2">
                            <label
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDraggingSidebar(true);
                              }}
                              onDragEnter={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDraggingSidebar(true);
                              }}
                              onDragLeave={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDraggingSidebar(false);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDraggingSidebar(false);
                                const file = e.dataTransfer.files?.[0];
                                if (file) {
                                  if (!isSupportedDatasetFile(file.name)) {
                                    setError(
                                      language === "kh"
                                        ? "ទម្រង់ឯកសារមិនត្រូវបានគាំទ្រ (.zip, .csv, .json, .parquet, .npy ។ល។)"
                                        : "Unsupported dataset file format (.zip, .csv, .json, .parquet, .npy, media, etc.)."
                                    );
                                    return;
                                  }
                                  setDirectFile(file);
                                  if (!directTitle.trim()) {
                                    const clean = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                                    setDirectTitle(clean.charAt(0).toUpperCase() + clean.slice(1));
                                  }
                                }
                              }}
                              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-3 text-center cursor-pointer transition-colors ${
                                isDraggingSidebar
                                  ? "border-primary bg-primary/10 ring-2 ring-primary/40"
                                  : "border-primary/30 bg-background/80 hover:bg-background"
                              }`}
                            >
                              <UploadCloud className="h-5 w-5 text-primary mb-1" />
                              <span className="text-xs font-medium text-foreground">
                                {directFile ? directFile.name : copy.dragAndDropZip}
                              </span>
                              {directFile ? (
                                <div className="flex items-center gap-1.5 mt-1">
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    {(directFile.size / (1024 * 1024)).toFixed(2)} MB
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      setDirectFile(null);
                                    }}
                                    className="text-[10px] text-destructive hover:underline cursor-pointer"
                                  >
                                    ✕ {language === "kh" ? "លុប" : "Remove"}
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[10px] text-muted-foreground mt-0.5">
                                  .zip, .csv, .json, .parquet, .npy & media up to 2 GB
                                </span>
                              )}
                              <input
                                type="file"
                                accept={SUPPORTED_DATASET_EXTENSIONS.join(",")}
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    setDirectFile(file);
                                    if (!directTitle.trim()) {
                                      const clean = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, " ");
                                      setDirectTitle(clean.charAt(0).toUpperCase() + clean.slice(1));
                                    }
                                  }
                                }}
                              />
                            </label>

                            <div className="flex items-center justify-between p-2 rounded-lg border border-primary/20 bg-primary/[0.03]">
                              <span className="text-[10px] text-muted-foreground">
                                {copy.downloadStarterZipDesc}
                              </span>
                              <Button
                                asChild
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-6 px-2 text-[10px] text-primary hover:bg-primary/10 gap-1 cursor-pointer shrink-0"
                              >
                                <a href="/downloads/signmate-dataset-template.zip" download="signmate-dataset-template.zip">
                                  <Download className="w-3 h-3" />
                                  <span>{language === "kh" ? "ទាញយកគំរូ" : "Template (.zip)"}</span>
                                </a>
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <Input
                            required
                            type="url"
                            value={directUrl}
                            onChange={(event) => setDirectUrl(event.target.value)}
                            placeholder={copy.datasetZipUrlPlaceholder || "https://example.com/dataset.zip"}
                            className="text-xs"
                          />
                        )}

                        <div className="rounded-lg bg-background/80 border p-2 text-[10px] text-muted-foreground">
                          ✓ {copy.directUploadNote}
                        </div>

                        {uploadingDirect && (
                          <div className="space-y-1 rounded-lg border p-2 bg-background/80">
                            <div className="flex justify-between text-[11px] font-medium text-foreground">
                              <span>{copy.directUploading}</span>
                              <span>{directUploadPercent}%</span>
                            </div>
                            <progress value={directUploadPercent} max={100} className="h-1.5 w-full accent-primary rounded-full overflow-hidden" />
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Button
                            type="submit"
                            size="sm"
                            disabled={uploadingDirect}
                            className="text-xs flex-1 cursor-pointer"
                          >
                            {uploadingDirect ? (
                              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UploadCloud className="mr-1.5 h-3.5 w-3.5" />
                            )}
                            {uploadingDirect ? copy.directUploading : copy.directUploadButton}
                          </Button>
                          {collections.length > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowNewDatasetForm(false)}
                              className="text-xs cursor-pointer"
                            >
                              {copy.cancel}
                            </Button>
                          )}
                        </div>
                      </form>
                    </div>
                  )}

                  {collections.length === 0 && !loading && !showNewDatasetForm && (
                    <p className="py-4 text-center text-xs text-muted-foreground">{copy.noCollections}</p>
                  )}

                  {/* Collections List */}
                  <div className="space-y-2">
                    {collections.map((collection) => {
                      const isSelected = selectedCollection?.id === collection.id;
                      return (
                        <button
                          key={collection.id}
                          type="button"
                          onClick={() => void loadVersions(collection, undefined, stage === "source" || stage === "upload" ? stage : undefined)}
                          className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                            isSelected
                              ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/40 font-medium"
                              : "hover:bg-muted/60 border-border"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm text-foreground line-clamp-1">{collection.title}</span>
                            {isSelected && (
                              <Badge variant="default" className="text-[10px] px-1.5 py-0 h-4 bg-primary text-primary-foreground shrink-0">
                                {copy.active || "Active"}
                              </Badge>
                            )}
                          </div>
                          {collection.description && (
                            <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground font-normal">
                              {collection.description}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Access Requests for Selected Collection */}
              {selectedCollection && (
                <Card className="rounded-2xl shadow-xs">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                      <ClipboardCheck className="h-4 w-4 text-primary" />
                      {copy.accessRequests} ({accessRequests.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {accessRequests.length === 0 && (
                      <p className="text-xs text-muted-foreground py-2">{copy.noAccessRequests}</p>
                    )}
                    {accessRequests.map((request) => (
                      <div key={request.id} className="rounded-xl border p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" className="text-[10px]">{statusLabel(request.status, copy)}</Badge>
                          <time className="text-[11px] text-muted-foreground">
                            {new Date(request.requested_at).toLocaleDateString(language === "kh" ? "km-KH" : "en-US")}
                          </time>
                        </div>
                        <p className="text-xs text-muted-foreground">{request.request_reason}</p>
                        {request.status === "pending" && (
                          <div className="flex gap-2 pt-1">
                            <Button size="sm" className="h-7 text-xs" disabled={saving} onClick={() => void handleDecision(request.id, "approve")}>
                              {copy.approve}
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs" disabled={saving} onClick={() => void handleDecision(request.id, "reject")}>
                              {copy.reject}
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Main Area: Selected Dataset & Workflow Stages */}
            <div className="space-y-5 min-w-0">
              {!selectedCollection ? (
                renderDirectUploadCard(true)
              ) : (
                <>
                  {/* Selected Collection Header Card (Compact & Modern) */}
                  <Card className="rounded-2xl shadow-xs border">
                    <CardHeader className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        {/* Title & Version Pills */}
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <CardTitle className="text-lg sm:text-xl font-bold truncate">
                              {selectedCollection.title}
                            </CardTitle>
                            <Badge variant="outline" className="text-[11px] font-mono shrink-0">
                              Research Dataset
                            </Badge>
                            {selectedVersion && (
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => void handleTogglePublication()}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer border ${
                                  selectedVersion.publication_status === "published"
                                    ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30 hover:bg-sky-500/20"
                                    : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
                                }`}
                                title={
                                  selectedVersion.publication_status === "published"
                                    ? "Public to all researchers. Click to switch to Private."
                                    : "Private to lab. Click to publish for researchers."
                                }
                              >
                                {selectedVersion.publication_status === "published" ? (
                                  <>
                                    <Globe className="w-3 h-3 text-sky-500" />
                                    <span>{language === "kh" ? "សាធារណៈ" : "Public"}</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    <span>{language === "kh" ? "ឯកជន" : "Private"}</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                          {selectedCollection.description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {selectedCollection.description}
                            </p>
                          )}
                        </div>

                        {/* Top Right Quick Actions */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {selectedVersion && (
                            <Button
                              asChild
                              size="sm"
                              className="h-8 px-3 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs cursor-pointer gap-1.5"
                            >
                              <Link href={`/datasets/${selectedVersion.id}`}>
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>{language === "kh" ? "ទំព័រលម្អិត & គំរូ" : "View Route Page"}</span>
                              </Link>
                            </Button>
                          )}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setStage("upload");
                              setDirectTitle(selectedCollection.title + " (Direct Import)");
                            }}
                            className={`h-8 text-xs font-medium cursor-pointer gap-1.5 ${
                              stage === "upload" ? "border-primary text-primary bg-primary/10" : ""
                            }`}
                          >
                            <UploadCloud className="w-3.5 h-3.5 text-primary" />
                            <span>{language === "kh" ? "ផ្ទុកឯកសារ" : "Upload ZIP/URL"}</span>
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={saving || !token}
                            onClick={() => void createNewVersion()}
                            className="h-8 text-xs font-medium cursor-pointer gap-1"
                          >
                            {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                            <span>{copy.createVersion}</span>
                          </Button>

                          {selectedVersion && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={saving}
                              onClick={() => void handleDeleteSelectedVersion()}
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 cursor-pointer rounded-xl"
                              title={language === "kh" ? "លុបកំណែនេះ" : "Delete this version"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Versions & Workflow Tabs in 1 compact bar */}
                      <div className="pt-2.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        {/* Versions Selector */}
                        <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
                          <span className="text-[11px] font-semibold text-muted-foreground shrink-0 mr-1">
                            {copy.versionsLabel || "Ver"}:
                          </span>
                          {versions.map((ver, idx) => {
                            const isVerSelected = selectedVersion?.id === ver.id;
                            const isReady = ver.state === "immutable" && ver.review_status === "approved";
                            return (
                              <button
                                key={ver.id}
                                type="button"
                                onClick={() => void openVersion(ver.id)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer whitespace-nowrap ${
                                  isVerSelected
                                    ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                                    : "bg-muted text-muted-foreground hover:text-foreground"
                                }`}
                              >
                                <span>v{versions.length - idx}</span>
                                {isReady && <Check className="w-3 h-3 text-emerald-400" />}
                              </button>
                            );
                          })}
                        </div>

                        {/* Stage Tabs */}
                        {selectedVersion && (
                          <div className="flex items-center gap-1 p-0.5 rounded-xl bg-muted/60 border shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setStage("samples");
                                void loadSamples(selectedVersion.id, 1);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "samples"
                                  ? "bg-background text-foreground shadow-xs font-semibold"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Database className="w-3.5 h-3.5 text-primary" />
                              <span>{copy.samplesExplorer}</span>
                              {selectedVersion.sample_count > 0 && (
                                <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 font-mono">
                                  {selectedVersion.sample_count}
                                </Badge>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => setStage("analytics")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "analytics"
                                  ? "bg-background text-emerald-600 dark:text-emerald-400 shadow-xs font-semibold"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
                              <span>{copy.datasetHealthAnalytics}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setStage("upload")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "upload"
                                  ? "bg-background text-foreground shadow-xs font-semibold"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <UploadCloud className="w-3.5 h-3.5" />
                              <span>{language === "kh" ? "ផ្ទុកឡើង" : "Upload"}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setStage("list")}
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "list"
                                  ? "bg-background text-foreground shadow-xs font-semibold"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Info className="w-3.5 h-3.5" />
                              <span>{copy.overviewTab || "Overview"}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                  </Card>

                  {/* Empty Version Warning */}
                  {versions.length === 0 && !loading && (
                    <Card className="rounded-2xl p-6 text-center space-y-3 border-dashed">
                      <p className="text-sm text-muted-foreground">{copy.noVersions}</p>
                      <Button onClick={() => void createNewVersion()} className="cursor-pointer">
                        + {copy.createFirstVersion || "Create Version 1 to Start Upload"}
                      </Button>
                    </Card>
                  )}



                  {/* ── STAGE 1: Direct Dataset Upload ── */}
                  {(stage === "upload" || stage === "source") && (
                    renderDirectUploadCard(false)
                  )}

                  {/* ── STAGE 4: Overview & Dataset Details ── */}
                  {selectedVersion && stage === "list" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Info className="h-4 w-4 text-primary" />
                          <span>{copy.overviewTab || "Overview & Details"}</span>
                        </CardTitle>
                        <Badge variant="outline">{selectedVersion.validation_status}</Badge>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span>{selectedVersion.sample_count.toLocaleString()} {copy.samples}</span>
                          <span>·</span>
                          <span>{selectedVersion.source_count} {copy.sourceCount}</span>
                          <span>·</span>
                          <span>{copy.publication}: {statusLabel(selectedVersion.publication_status, copy)}</span>
                        </div>

                        {selectedVersion.sample_count > 0 && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{selectedVersion.sample_count.toLocaleString()} {copy.samples} processed and validated.</span>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => setStage("analytics")}
                              className="text-xs h-8 cursor-pointer shrink-0"
                            >
                              <BarChart3 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                              {copy.datasetHealthAnalytics} →
                            </Button>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {selectedVersion.state === "draft" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStage("upload")}
                              className="cursor-pointer text-xs flex items-center gap-1.5"
                            >
                              <Upload className="h-3.5 w-3.5" />
                              {copy.uploadArchive || "Upload Dataset"}
                            </Button>
                          )}
                          {selectedVersion.sample_count > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setStage("samples");
                                void loadSamples(selectedVersion.id, 1);
                              }}
                              className="cursor-pointer text-xs flex items-center gap-1.5"
                            >
                              <Database className="h-3.5 w-3.5 text-primary" />
                              {copy.viewSamples} ({selectedVersion.sample_count})
                            </Button>
                          )}
                          {selectedVersion.sample_count > 0 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStage("analytics")}
                              className="cursor-pointer text-xs flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              {copy.datasetHealthAnalytics}
                            </Button>
                          )}
                        </div>

                        {selectedVersion.findings.length > 0 && (
                          <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                            <div className="flex items-center justify-between">
                              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                                <CircleAlert className="h-4 w-4 text-amber-500" />
                                {copy.findings} ({selectedVersion.findings.length})
                              </h3>
                              {selectedVersion.findings.some((f) => f.finding_code === "unknown_label") && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setStage("upload");
                                    setShowFolderGuide(true);
                                    setShowLabelReference(true);
                                  }}
                                  className="text-xs cursor-pointer h-7 text-amber-700 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/10"
                                >
                                  {copy.reuploadArchive}
                                </Button>
                              )}
                            </div>

                            {selectedVersion.findings.some((f) => f.finding_code === "unknown_label") && (
                              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs space-y-2">
                                <div className="flex items-start gap-2">
                                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                                  <div className="space-y-1">
                                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                                      {copy.archiveStructureGuide}
                                    </p>
                                    <p className="text-muted-foreground leading-relaxed">
                                      {copy.unknownLabelAdvice}
                                    </p>
                                    <div className="pt-1 flex gap-2">
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setStage("upload");
                                          setShowFolderGuide(true);
                                          setShowLabelReference(true);
                                        }}
                                        className="text-xs cursor-pointer h-6 px-2"
                                      >
                                        {copy.viewStructureGuide} →
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {selectedVersion.findings.some((f) => f.finding_code === "missing_labels") && (
                              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs flex items-start gap-2">
                                <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                                <p className="text-muted-foreground leading-relaxed">
                                  {copy.missingLabelsAdvice}
                                </p>
                              </div>
                            )}

                            {selectedVersion.findings.some((f) => f.finding_code === "underrepresented_labels") && (
                              <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 text-xs flex items-start gap-2">
                                <Info className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                                <p className="text-muted-foreground leading-relaxed">
                                  {copy.underrepresentedLabelsAdvice}
                                </p>
                              </div>
                            )}

                            {selectedVersion.findings.map((finding) => (
                              <div key={finding.id} className="rounded-lg border bg-background/70 p-3">
                                <p className="text-sm">
                                  {finding.description} <span className="text-muted-foreground">({finding.finding_code})</span>
                                </p>
                                {selectedVersion.state === "draft" && (
                                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                                    <Input
                                      value={resolutionNote}
                                      onChange={(event) => setResolutionNote(event.target.value)}
                                      placeholder={copy.resolutionPlaceholder}
                                      maxLength={4000}
                                      className="text-xs"
                                    />
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={saving || !resolutionNote.trim()}
                                      onClick={() => void resolveFinding(finding.id)}
                                      className="text-xs cursor-pointer"
                                    >
                                      {copy.resolving}
                                    </Button>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedVersion.peer_review_feedback && (
                          <div className="rounded-xl border p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <h3 className="font-semibold text-sm">{copy.reviewComplete}</h3>
                              <Badge variant="outline">{selectedVersion.peer_review_feedback.recommendation}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{selectedVersion.peer_review_feedback.feedback}</p>
                            <p className="text-xs text-muted-foreground">{copy.anonymous}</p>
                          </div>
                        )}

                        {selectedVersion.peer_review_status === "pending" && (
                          <p className="rounded-xl bg-primary/5 p-3 text-sm">{copy.reviewPending}</p>
                        )}

                        {selectedVersion.state === "review_pending" && selectedVersion.validation_status === "ready" && selectedVersion.peer_review_status !== "pending" && (
                          <div className="space-y-3 rounded-xl border p-4">
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={confirmRights}
                                onChange={(event) => setConfirmRights(event.target.checked)}
                                className="rounded"
                              />
                              <span>{copy.confirmRights}</span>
                            </label>
                            <label className="flex items-center gap-2 text-sm cursor-pointer">
                              <input
                                type="checkbox"
                                checked={publishPublicly}
                                onChange={(event) => setPublishPublicly(event.target.checked)}
                                className="rounded"
                              />
                              <span>{copy.publishOptIn}</span>
                            </label>
                            <Button disabled={!confirmRights || saving} onClick={() => void submitForReview()} className="cursor-pointer">
                              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                              {copy.submitReview}
                            </Button>
                          </div>
                        )}

                        {selectedVersion.publication_status === "published" && (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={saving}
                            onClick={async () => {
                              if (!token) return;
                              const result = await run(() => import("@/lib/datasets").then(({ withdrawDataset }) => withdrawDataset(apiUrl, selectedVersion.id, token)));
                              if (result) {
                                setNotice(result.message);
                                await openVersion(selectedVersion.id);
                              }
                            }}
                            className="cursor-pointer"
                          >
                            {copy.withdraw}
                          </Button>
                        )}

                        <div className="pt-2 border-t flex justify-between">
                          <Button variant="outline" size="sm" onClick={() => setStage("upload")} className="cursor-pointer text-xs">
                            ← {copy.backToUpload || "Back to ZIP Upload"}
                          </Button>
                          <div className="flex items-center gap-2">
                            {selectedVersion.sample_count > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setStage("samples");
                                  void loadSamples(selectedVersion.id, 1);
                                }}
                                className="cursor-pointer text-xs flex items-center gap-1.5"
                              >
                                <span>{copy.viewSamples} ({selectedVersion.sample_count})</span>
                                <span>→</span>
                              </Button>
                            )}
                            {selectedVersion.sample_count > 0 && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setStage("analytics")}
                                className="cursor-pointer text-xs flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                              >
                                <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>{copy.datasetHealthAnalytics}</span>
                                <span>→</span>
                              </Button>
                            )}

                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* ── STAGE 5: Version Samples Explorer ── */}
                  {selectedVersion && stage === "samples" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                              <Database className="h-4 w-4 text-primary" />
                              {copy.samplesExplorer}
                            </CardTitle>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {copy.samplesExplorerDesc}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStage("analytics")}
                              className="h-8 text-xs cursor-pointer flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>{copy.datasetHealthAnalytics}</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={samplesLoading}
                              onClick={() => void loadSamples(selectedVersion.id, samplePage)}
                              className="h-8 text-xs cursor-pointer flex items-center gap-1"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${samplesLoading ? "animate-spin" : ""}`} />
                              <span>Refresh</span>
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Split Filter Pills and Label Filter Dropdown */}
                        <div className="flex flex-wrap items-center gap-2 pt-1 border-b pb-3">
                          <span className="text-xs font-semibold text-muted-foreground mr-1">Split:</span>
                          {[
                            { id: "all", label: copy.allSplits, count: samplesPage?.total ?? selectedVersion.sample_count },
                            { id: "train", label: copy.splitTrain, count: samplesPage?.split_counts?.train ?? 0 },
                            { id: "validation", label: copy.splitValidation, count: samplesPage?.split_counts?.validation ?? 0 },
                            { id: "test", label: copy.splitTest, count: samplesPage?.split_counts?.test ?? 0 },
                          ].map((pill) => (
                            <Button
                              key={pill.id}
                              type="button"
                              variant={sampleSplit === pill.id ? "default" : "outline"}
                              size="sm"
                              onClick={() => {
                                setSampleSplit(pill.id);
                                setSamplePage(1);
                                void loadSamples(selectedVersion.id, 1, pill.id, sampleLabel);
                              }}
                              className="h-7 text-xs px-2.5 rounded-lg cursor-pointer"
                            >
                              {pill.label}
                              {pill.count !== undefined && (
                                <span className={`ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                                  sampleSplit === pill.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                                }`}>
                                  {pill.count}
                                </span>
                              )}
                            </Button>
                          ))}

                          <div className="ml-auto flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">{copy.filterByLabel}:</span>
                            <select
                              value={sampleLabel}
                              onChange={(e) => {
                                const newLabel = e.target.value;
                                setSampleLabel(newLabel);
                                setSamplePage(1);
                                void loadSamples(selectedVersion.id, 1, sampleSplit, newLabel);
                              }}
                              className="h-7 rounded-lg border bg-background px-2 text-xs font-medium focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                            >
                              <option value="all">{copy.allLabels}</option>
                              {Array.from(new Set([
                                ...CADT20_LABELS.map((lbl) => lbl.name),
                                ...(samplesPage?.items?.map((s) => s.label_key) || [])
                              ])).map((lblKey) => {
                                const matched = CADT20_LABELS.find((c) => c.name === lblKey);
                                return (
                                  <option key={lblKey} value={lblKey}>
                                    {lblKey} {matched ? `(${matched.khmer_gloss})` : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                        </div>

                        {/* Samples Content */}
                        {samplesLoading ? (
                          <div className="flex flex-col items-center justify-center p-12 space-y-2">
                            <Loader2 className="h-6 w-6 animate-spin text-primary" />
                            <p className="text-xs text-muted-foreground">Loading samples…</p>
                          </div>
                        ) : !samplesPage || samplesPage.items.length === 0 ? (
                          <div className="rounded-xl border border-dashed p-8 text-center space-y-2">
                            <p className="text-sm font-medium text-muted-foreground">{copy.noSamplesFound}</p>
                            {(sampleSplit !== "all" || sampleLabel !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSampleSplit("all");
                                  setSampleLabel("all");
                                  setSamplePage(1);
                                  void loadSamples(selectedVersion.id, 1, "all", "all");
                                }}
                                className="text-xs h-7 cursor-pointer"
                              >
                                Reset Filters
                              </Button>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                              {samplesPage.items.map((sample) => {
                                const labelInfo = CADT20_LABELS.find((l) => l.name === sample.label_key);
                                const splitBadgeColor =
                                  sample.split === "train"
                                    ? "bg-blue-500/10 text-blue-600 border-blue-500/30 dark:text-blue-400"
                                    : sample.split === "validation"
                                      ? "bg-purple-500/10 text-purple-600 border-purple-500/30 dark:text-purple-400"
                                      : "bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:text-emerald-400";

                                return (
                                  <div
                                    key={sample.id}
                                    className="rounded-xl border bg-card p-3 shadow-2xs hover:border-primary/40 transition-all flex flex-col justify-between space-y-2.5"
                                  >
                                    <div className="relative aspect-video w-full rounded-lg bg-muted/50 overflow-hidden flex items-center justify-center border">
                                      {sample.preview_url && sample.content_type.startsWith("image/") ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={sample.preview_url}
                                          alt={sample.label_key}
                                          className="h-full w-full object-cover"
                                          loading="lazy"
                                        />
                                      ) : sample.preview_url && sample.content_type.startsWith("video/") ? (
                                        <video
                                          src={sample.preview_url}
                                          controls
                                          className="h-full w-full object-cover"
                                          preload="metadata"
                                        />
                                      ) : (
                                        <div className="flex flex-col items-center justify-center text-muted-foreground space-y-1">
                                          <span className="text-[11px] font-mono">{sample.content_type}</span>
                                        </div>
                                      )}
                                      <span className={`absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase border ${splitBadgeColor}`}>
                                        {sample.split}
                                      </span>
                                    </div>

                                    <div className="space-y-1 text-xs">
                                      <div className="flex items-center justify-between font-semibold">
                                        <span className="text-foreground flex items-center gap-1">
                                          {sample.label_key}
                                          {labelInfo?.khmer_gloss && (
                                            <span className="text-muted-foreground text-[11px] font-normal">
                                              ({labelInfo.khmer_gloss})
                                            </span>
                                          )}
                                        </span>
                                        <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono">
                                          {sample.signer_id}
                                        </Badge>
                                      </div>

                                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t">
                                        <span>{Math.round(sample.byte_size / 1024)} KB</span>
                                        <span className="font-mono text-[10px] truncate max-w-[100px]" title={sample.id}>
                                          {sample.id.slice(0, 8)}…
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground">
                              <span>
                                Showing {((samplesPage.page - 1) * samplesPage.limit) + 1}–
                                {Math.min(samplesPage.page * samplesPage.limit, samplesPage.total)} of {samplesPage.total} samples
                              </span>
                              <div className="flex items-center gap-1.5">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={samplesPage.page <= 1 || samplesLoading}
                                  onClick={() => {
                                    const prevPage = samplesPage.page - 1;
                                    setSamplePage(prevPage);
                                    void loadSamples(selectedVersion.id, prevPage);
                                  }}
                                  className="h-7 text-xs px-2.5 cursor-pointer"
                                >
                                  Previous
                                </Button>
                                <span className="px-2 font-medium text-foreground">
                                  {samplesPage.page} / {Math.max(1, Math.ceil(samplesPage.total / samplesPage.limit))}
                                </span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={samplesPage.page * samplesPage.limit >= samplesPage.total || samplesLoading}
                                  onClick={() => {
                                    const nextPage = samplesPage.page + 1;
                                    setSamplePage(nextPage);
                                    void loadSamples(selectedVersion.id, nextPage);
                                  }}
                                  className="h-7 text-xs px-2.5 cursor-pointer"
                                >
                                  Next
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="pt-2 border-t flex justify-between">
                          <Button variant="outline" size="sm" onClick={() => setStage("list")} className="cursor-pointer text-xs">
                            ← {copy.overviewTab || "Overview"}
                          </Button>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setStage("analytics")}
                              className="cursor-pointer text-xs flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                            >
                              <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>{copy.datasetHealthAnalytics}</span>
                              <span>→</span>
                            </Button>

                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* ── STAGE 6: Dataset Health & Class Balance Analytics ── */}
                  {selectedVersion && stage === "analytics" && (
                    <div className="space-y-4">
                      <DatasetAnalyticsDashboard
                        versionId={selectedVersion.id}
                        apiUrl={apiUrl}
                        token={token}
                        versionTitle={selectedCollection?.title ? `${selectedCollection.title} (v${selectedVersion.id.slice(0, 8)})` : `Version ${selectedVersion.id.slice(0, 8)}`}
                        isPublished={selectedVersion.publication_status === "published"}
                        publishing={saving}
                        onTogglePublish={() => void handleTogglePublication()}
                        onOpenCommunity={() => {
                          setView("community");
                          void loadPublicCatalog("");
                        }}
                        onBack={() => setStage("samples")}
                      />
                      <PredictionFeedbackTriageCard apiUrl={apiUrl} token={token} />
                    </div>
                  )}

                  {/* ── STAGE 7: Continuous Training Studio (Admin Governance Guidance) ── */}
                  {selectedVersion && stage === "train" && (
                    <Card className="rounded-2xl shadow-xs border">
                      <CardHeader>
                        <div className="flex items-center justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-2">
                            <Cpu className="h-5 w-5 text-primary" />
                            <CardTitle className="text-base sm:text-lg font-bold">
                              Continuous Training Studio (Admin Governance)
                            </CardTitle>
                          </div>
                          <Badge
                            variant="outline"
                            className="text-[11px] border-primary/30 text-primary bg-primary/10 font-medium"
                          >
                            Admin Only
                          </Badge>
                        </div>
                        <CardDescription className="text-xs text-muted-foreground leading-relaxed">
                          {language === "kh"
                            ? "ការបង្វឹកម៉ូដែលត្រូវបានគ្រប់គ្រងដោយអ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin) នៅក្នុងផ្ទាំង Continuous Training Studio។ សំណុំទិន្នន័យដែលបានផ្ទៀងផ្ទាត់ទាំងអស់ត្រូវបានបញ្ចូលគ្នាក្នុងការបង្វឹកតែមួយ។"
                            : "Model training is governed centrally by Platform Administrators in the Continuous Training Studio. All verified public and authorized datasets are unified and trained into a single production model."}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 space-y-2">
                          <div className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-300">
                            <Info className="h-4 w-4 shrink-0" />
                            <span>Dataset Ready for Unified Training</span>
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {language === "kh"
                              ? `សំណុំទិន្នន័យរបស់អ្នកមានគំរូចំនួន ${selectedVersion.sample_count.toLocaleString()} ដែលបានរៀបចំរួចរាល់។ អ្នកអាចពិនិត្យមើលតុល្យភាពថ្នាក់សញ្ញា និងសុខភាពសំណុំទិន្នន័យបាន។`
                              : `Your dataset contains ${selectedVersion.sample_count.toLocaleString()} processed gesture samples. It is automatically available for the centralized admin continuous training pipeline.`}
                          </p>
                          <div className="pt-2 flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => setStage("analytics")}
                              className="text-xs cursor-pointer"
                            >
                              <BarChart3 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                              {copy.datasetHealthAnalytics} →
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setStage("samples");
                                void loadSamples(selectedVersion.id, 1);
                              }}
                              className="text-xs cursor-pointer"
                            >
                              <Database className="h-3.5 w-3.5 mr-1 text-primary" />
                              {copy.samplesExplorer}
                            </Button>
                          </div>
                        </div>

                        {/* Training Scope Selector & Launcher */}
                        <div className="rounded-2xl border p-4 bg-slate-50 dark:bg-slate-900/60 space-y-4">
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-2">
                              <Play className="h-4 w-4 text-emerald-500 fill-emerald-500" />
                              <h4 className="text-sm font-bold">
                                {language === "kh" ? "ចាប់ផ្តើមការបង្វឹកម៉ូដែល AI" : "Launch AI Model Training"}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-200/60 dark:bg-slate-800">
                              <button
                                type="button"
                                onClick={() => setResearcherTrainScope("all")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                                  researcherTrainScope === "all"
                                    ? "bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-xs"
                                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                                }`}
                              >
                                <Globe className="w-3 h-3" />
                                <span>{language === "kh" ? "សំណុំទិន្នន័យទាំងអស់" : "All Datasets"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setResearcherTrainScope("current")}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                                  researcherTrainScope === "current"
                                    ? "bg-white dark:bg-slate-700 text-teal-600 dark:text-teal-400 shadow-xs"
                                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                                }`}
                              >
                                <Database className="w-3 h-3" />
                                <span>{language === "kh" ? "សំណុំទិន្នន័យបច្ចុប្បន្ន" : "Current Dataset"}</span>
                              </button>
                            </div>
                          </div>

                          <div className="text-xs text-muted-foreground leading-relaxed">
                            {researcherTrainScope === "all" ? (
                              <p className="flex items-center gap-1.5 text-teal-700 dark:text-teal-300">
                                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {language === "kh"
                                    ? "របៀបបង្វឹកទាំងអស់៖ សំណុំទិន្នន័យដែលបានបោះពុម្ពទាំងអស់ត្រូវបានប្រមូល និងបង្វឹកបញ្ចូលគ្នាទៅក្នុងម៉ូដែលតែមួយ ដោយស្វ័យប្រវត្តិកាត់បន្ថយគំរូស្ទួន។"
                                    : "All Datasets Mode: Aggregates and merges all available published datasets into a unified model, automatically deduplicating identical samples."}
                                </span>
                              </p>
                            ) : (
                              <p>
                                {language === "kh"
                                  ? `បង្វឹកដោយប្រើតែសំណុំទិន្នន័យ "${selectedCollection?.title || "Current"}" (${selectedVersion.sample_count} គំរូ)។`
                                  : `Train incrementally using only "${selectedCollection?.title || "Current"}" (${selectedVersion.sample_count} samples).`}
                              </p>
                            )}
                          </div>

                          <form onSubmit={handleTrainSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-8 space-y-1">
                              <label className="text-xs font-bold text-muted-foreground">
                                {language === "kh" ? "ឈ្មោះកំណែម៉ូដែលថ្មី" : "Target Model Version Tag"}
                              </label>
                              <input
                                type="text"
                                value={modelVersionInput}
                                onChange={(e) => setModelVersionInput(e.target.value)}
                                placeholder={researcherTrainScope === "all" ? "cadt20-all-datasets-v1" : `model-${selectedVersion.id.slice(0, 8)}`}
                                disabled={submittingTraining}
                                className="w-full px-3 py-2 rounded-xl text-xs font-mono bg-white dark:bg-slate-950 border text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <Button
                                type="submit"
                                disabled={submittingTraining}
                                className="w-full h-9 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs gap-1.5 cursor-pointer"
                              >
                                {submittingTraining ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Play className="w-3.5 h-3.5 fill-white" />
                                )}
                                <span>
                                  {submittingTraining
                                    ? "Queuing..."
                                    : researcherTrainScope === "all"
                                    ? (language === "kh" ? "បង្វឹកទាំងអស់ (Train All)" : "Train All Datasets")
                                    : (language === "kh" ? "បង្វឹកសំណុំទិន្នន័យ" : "Train Dataset")}
                                </span>
                              </Button>
                            </div>
                          </form>
                        </div>

                        {/* Recent unified training models if any exist for live testing */}
                        {trainingJobs.filter((j) => j.state === "succeeded" && j.model_version).length > 0 && (
                          <div className="space-y-3 pt-2">
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                              <Cpu className="h-3.5 w-3.5" />
                              <span>Available Production Models (Live Test)</span>
                            </h4>
                            <div className="divide-y rounded-xl border">
                              {trainingJobs
                                .filter((j) => j.state === "succeeded" && j.model_version)
                                .map((job) => (
                                  <div key={job.id} className="p-3 flex items-center justify-between gap-2">
                                    <div>
                                      <span className="font-mono text-xs font-semibold">{job.model_version}</span>
                                      {Boolean(job.metrics?.test_accuracy) && (
                                        <span className="ml-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono">
                                          {(Number(job.metrics?.test_accuracy) * 100).toFixed(1)}% accuracy
                                        </span>
                                      )}
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setLiveTesterModelVersion(job.model_version || "");
                                        setIsLiveTesterOpen(true);
                                      }}
                                      className="h-7 text-xs rounded-xl border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-semibold gap-1.5 cursor-pointer"
                                    >
                                      <Camera className="w-3.5 h-3.5" />
                                      <span>{language === "kh" ? "សាកល្បងផ្ទាល់" : "Live Test"}</span>
                                    </Button>
                                  </div>
                                ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* Community Research Datasets Hub */}
      {view === "community" && (
        <Card className="rounded-2xl shadow-xs">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Globe className="h-5 w-5 text-primary" />
                <span>
                  {language === "kh"
                    ? "បណ្ណាល័យសំណុំទិន្នន័យស្រាវជ្រាវសហគមន៍"
                    : "Community Research Datasets Hub"}
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {language === "kh"
                  ? "ស្វែងរក និងទាញយកសំណុំទិន្នន័យគ្រប់ប្រភេទ (ZIP, CSV, JSON, Parquet, NPY, វីដេអូ/រូបភាព ។ល។) ដែលបានចែករំលែកដោយអ្នកស្រាវជ្រាវផ្សេងទៀត។"
                  : "Browse, search, and download any dataset shared by fellow researchers (CSV, JSON, Parquet, NPY, archives, or media corpora)."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={publicSearch}
                onChange={(e) => {
                  const val = e.target.value;
                  setPublicSearch(val);
                  void loadPublicCatalog(val);
                }}
                placeholder={
                  language === "kh"
                    ? "ស្វែងរកសំណុំទិន្នន័យ..."
                    : "Search datasets by title or topic..."
                }
                className="h-9 w-full sm:w-64 text-xs"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadPublicCatalog(publicSearch)}
                className="h-9 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${publicLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {publicDatasets.length === 0 && !publicLoading ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                {language === "kh"
                  ? "មិនទាន់មានសំណុំទិន្នន័យសាធារណៈត្រូវបានចែករំលែកនៅឡើយទេ។"
                  : "No shared community datasets found yet. Upload a dataset with Public visibility to share it with other researchers."}
              </div>
            ) : (
              <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {publicDatasets.map((ds) => {
                  const dlItems = downloads[ds.id];
                  return (
                    <div
                      key={ds.id}
                      className="flex flex-col justify-between rounded-2xl border bg-card p-4 space-y-3 hover:border-primary/50 hover:shadow-md transition-all group"
                    >
                      <Link
                        href={`/datasets/${ds.id}`}
                        className="space-y-2 block"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors line-clamp-1">
                            {ds.title}
                          </h4>
                          <Badge variant="outline" className="text-[10px] font-mono shrink-0">
                            v{ds.version_number ?? 1}
                          </Badge>
                        </div>
                        {ds.description && (
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {ds.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                          <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
                            {ds.sample_count} {copy.samples}
                          </span>
                          {ds.label_count !== undefined && (
                            <span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">
                              {ds.label_count} {copy.labelCount}
                            </span>
                          )}
                          {ds.total_bytes ? (
                            <span className="font-mono">{(ds.total_bytes / (1024 * 1024)).toFixed(2)} MB</span>
                          ) : null}
                          {(ds.license || ds.licenses) && <span>· {ds.license || ds.licenses}</span>}
                        </div>
                      </Link>

                      <div className="pt-2 border-t flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] text-muted-foreground font-mono truncate">
                            {ds.contributor || `ID: ${ds.id.slice(0, 8)}`}
                          </span>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              asChild
                              size="sm"
                              variant="default"
                              className="h-7 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer gap-1 shadow-xs"
                            >
                              <Link href={`/datasets/${ds.id}`}>
                                <Eye className="h-3 w-3" />
                                <span>{language === "kh" ? "មើលលម្អិត & គំរូ" : "View Samples"}</span>
                                <span>→</span>
                              </Link>
                            </Button>

                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => void loadDownloads(ds.id)}
                              className="h-7 text-xs gap-1.5 cursor-pointer shrink-0"
                            >
                              <Download className="h-3.5 w-3.5 text-primary" />
                              <span>
                                {language === "kh" ? "ទាញយក" : "Get Download"}
                              </span>
                            </Button>
                          </div>
                        </div>

                        {dlItems && dlItems.length > 0 && (
                          <div className="space-y-1 rounded-lg bg-primary/5 border border-primary/20 p-2">
                            {dlItems.map((item, itemIndex) => (
                              <a
                                key={`${item.filename}-${itemIndex}`}
                                href={item.download_url}
                                download={item.filename}
                                className="flex items-center justify-between text-xs font-medium text-primary hover:underline"
                              >
                                <span className="truncate">{item.filename}</span>
                                <span className="text-[10px] font-mono shrink-0 ml-2">
                                  {(item.size_bytes / (1024 * 1024)).toFixed(2)} MB ↗
                                </span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Peer Review View */}
      {view === "reviews" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.7fr)_minmax(0,1.3fr)]">
          <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">{copy.reviewQueue}</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => void loadAssignments()}>
                <RefreshCw className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-2">
              {assignments.length === 0 && !loading && (
                <p className="py-5 text-sm text-muted-foreground">{copy.noReviews}</p>
              )}
              {assignments.map((assignment) => (
                <div key={assignment.id} className="rounded-xl border p-3">
                  <p className="font-medium">{assignment.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {assignment.sample_count} {copy.samples} · {assignment.label_count} {copy.labelCount}
                  </p>
                  <Button size="sm" className="mt-3 cursor-pointer" disabled={saving} onClick={() => void loadReview(assignment.id, true)}>
                    {copy.claim}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader>
              <CardTitle className="text-base">{copy.reviewMaterials}</CardTitle>
            </CardHeader>
            <CardContent>
              {!materials ? (
                <p className="text-sm text-muted-foreground">{copy.anonymous}</p>
              ) : (
                <div className="space-y-4">
                  <p className="rounded-xl bg-muted p-3 text-sm">{materials.message}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {materials.samples.map((sample) => (
                      <div key={sample.preview_url} className="overflow-hidden rounded-xl border">
                        {sample.content_type?.startsWith("image/") ? (
                          <img src={sample.preview_url} alt={sample.label} className="aspect-video w-full bg-muted object-contain" onError={() => setNotice(copy.expiredPreview)} />
                        ) : sample.content_type?.startsWith("video/") ? (
                          <video src={sample.preview_url} controls preload="metadata" className="aspect-video w-full bg-black" onError={() => setNotice(copy.expiredPreview)} />
                        ) : (
                          <a href={sample.preview_url} target="_blank" rel="noreferrer" className="flex aspect-video items-center justify-center bg-muted text-sm text-primary">
                            {copy.preview}
                          </a>
                        )}
                        <div className="p-3 text-sm">
                          <span className="font-medium">{sample.label}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {sample.content_type} · {Math.round(sample.size_bytes / 1024)} {copy.kilobytes}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <Button variant="outline" disabled={materials.page <= 1} onClick={() => void changeReviewPage(materials.page - 1)}>
                      ←
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      {materials.page} {copy.of} {Math.max(1, Math.ceil(materials.total / materials.limit))}
                    </span>
                    <Button variant="outline" disabled={materials.page * materials.limit >= materials.total} onClick={() => void changeReviewPage(materials.page + 1)}>
                      →
                    </Button>
                  </div>
                  <div className="space-y-2 rounded-xl border p-4">
                    <h3 className="font-semibold">{copy.allowedUse}</h3>
                    {materials.sources.map((source, index) => (
                      <p key={index} className="text-sm">
                        <strong>{source.license}</strong> — {source.allowed_use}
                      </p>
                    ))}
                  </div>
                  <form onSubmit={(event) => void sendPeerFeedback(event)} className="space-y-3 rounded-xl border p-4">
                    <label className="block text-sm font-medium">
                      {copy.recommendation}
                      <select
                        value={recommendation}
                        onChange={(event) => setRecommendation(event.target.value as "approve" | "request_changes" | "reject")}
                        className="mt-1 block h-10 w-full rounded-xl border bg-background px-3"
                      >
                        <option value="approve">{copy.approveRecommendation}</option>
                        <option value="request_changes">{copy.requestChanges}</option>
                        <option value="reject">{copy.rejectRecommendation}</option>
                      </select>
                    </label>
                    <label className="block text-sm font-medium">
                      {copy.feedback}
                      <textarea
                        required
                        minLength={10}
                        maxLength={4000}
                        rows={4}
                        value={feedback}
                        onChange={(event) => setFeedback(event.target.value)}
                        className="mt-1 w-full rounded-xl border bg-background p-3"
                      />
                    </label>
                    <Button type="submit" disabled={saving || feedback.trim().length < 10} className="cursor-pointer">
                      {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      {copy.submitFeedback}
                    </Button>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Access Requests granted to current researcher */}
      {view === "mine" && myRequests.length > 0 && (
        <Card className="rounded-2xl shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">{copy.myRequests}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {myRequests.map((request) => (
              <div key={request.id} className="rounded-xl border p-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{request.dataset_title}</p>
                  <Badge variant="outline">{statusLabel(request.status, copy)}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{request.decision_reason || request.request_reason}</p>
                {request.status === "approved" && (
                  <div className="mt-3">
                    <Button size="sm" variant="outline" onClick={() => void loadDownloads(request.dataset_version_id)} className="cursor-pointer">
                      {copy.download}
                    </Button>
                    {downloads[request.dataset_version_id]?.map((file) => (
                      <a
                        key={file.download_url}
                        href={file.download_url}
                        className="mt-2 block text-sm text-primary underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {file.filename} · {Math.round(file.expires_in_seconds / 60)} min
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <LiveModelTestingModal
        isOpen={isLiveTesterOpen}
        onClose={() => setIsLiveTesterOpen(false)}
        apiUrl={apiUrl}
        accessToken={token}
        initialModelVersion={liveTesterModelVersion}
        availableModels={trainingJobs
          .filter((j) => j.model_version && j.state === "succeeded")
          .map((j) => ({
            version: j.model_version!,
            badge: "Trained",
            accuracy: typeof j.metrics?.test_accuracy === "number" ? j.metrics.test_accuracy : undefined,
          }))}
      />
    </section>
  );
}
