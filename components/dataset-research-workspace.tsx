"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  Info,
  Loader2,
  Link2,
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
} from "lucide-react";
import { LiveModelTestingModal } from "./live-model-testing-modal";
import { DatasetAnalyticsDashboard } from "./dataset-analytics-dashboard";
import { PredictionFeedbackTriageCard } from "./prediction-feedback-triage-card";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  addVersionSource,
  claimPeerReview,
  completeImport,
  createCollection,
  createImport,
  createVersion,
  decideAccessRequest,
  directUploadDataset,
  getDatasetVersion,
  getDatasetDownloads,
  getImport,
  getPeerReviewMaterials,
  getPeerReviewQueue,
  listAccessRequests,
  listCollections,
  listMyAccessRequests,
  listVersionSources,
  listVersions,
  resolveDatasetFinding,
  submitDatasetForReview,
  submitPeerReview,
  uploadImportChunk,
  validateDatasetVersion,
  getDatasetVersionSamples,
  type DatasetCollection,
  type DatasetSampleItem,
  type DatasetSamplesPage,
  type DatasetVersion,
  type SourceInput,
} from "@/lib/datasets";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const CHUNK_BYTES = 16 * 1024 * 1024;
const PENDING_UPLOAD_KEY = "signmate.dataset.pending-upload";

type VersionSummary = { id: string; state: string; validation_status: string; review_status: string; created_at?: string };
type UploadBookmark = { versionId: string; sourceId: string; importId: string; filename: string; size: number };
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
  initialView?: "mine" | "reviews";
  initialStage?: "list" | "source" | "upload" | "samples" | "analytics" | "train";
}

export function DatasetResearchWorkspace({
  token,
  initialView = "mine",
  initialStage = "list",
}: DatasetResearchWorkspaceProps) {
  const { language } = useLanguage();
  const copy = datasetCopy[language];
  const [view, setView] = useState<"mine" | "reviews">(initialView);
  const [collections, setCollections] = useState<DatasetCollection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<DatasetCollection | null>(null);
  const [versions, setVersions] = useState<VersionSummary[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<DatasetVersion | null>(null);
  const [versionSources, setVersionSources] = useState<Array<{ id: string; title: string; license: string; allowed_use: string }>>([]);
  const [accessRequests, setAccessRequests] = useState<Array<{ id: string; dataset_version_id: string; status: string; request_reason: string; requested_at: string }>>([]);
  const [myRequests, setMyRequests] = useState<Array<{ id: string; dataset_version_id: string; dataset_title: string; status: string; request_reason: string; decision_reason: string | null }>>([]);
  const [downloads, setDownloads] = useState<Record<string, Array<{ filename: string; download_url: string; expires_in_seconds: number }>>>({});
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
  const [showAddSourceForm, setShowAddSourceForm] = useState(false);

  useEffect(() => {
    if (initialView) setView(initialView);
  }, [initialView]);

  useEffect(() => {
    if (initialStage) setStage(initialStage);
  }, [initialStage]);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [license, setLicense] = useState("");
  const [allowedUse, setAllowedUse] = useState("");
  const [consentScope, setConsentScope] = useState("");
  const [consentStatus, setConsentStatus] = useState<"granted" | "not_applicable">("granted");
  const [permissionFile, setPermissionFile] = useState<File | null>(null);
  const [consentFile, setConsentFile] = useState<File | null>(null);
  const [sourceId, setSourceId] = useState("");
  const [uploadBookmark, setUploadBookmark] = useState<UploadBookmark | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = localStorage.getItem(PENDING_UPLOAD_KEY);
      return saved ? (JSON.parse(saved) as UploadBookmark) : null;
    } catch {
      localStorage.removeItem(PENDING_UPLOAD_KEY);
      return null;
    }
  });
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
  const [showFolderGuide, setShowFolderGuide] = useState(true);

  // Quick Direct Upload (Single Step) State
  const [newDatasetMode, setNewDatasetMode] = useState<"quick" | "advanced">("quick");
  const [uploadMode, setUploadMode] = useState<"zip" | "url">("zip");
  const [directTitle, setDirectTitle] = useState("");
  const [directDescription, setDirectDescription] = useState("");
  const [directFile, setDirectFile] = useState<File | null>(null);
  const [directUrl, setDirectUrl] = useState("");
  const [uploadingDirect, setUploadingDirect] = useState(false);
  const [directUploadPercent, setDirectUploadPercent] = useState(0);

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


  const uploadBookmarkRef = useRef<UploadBookmark | null>(uploadBookmark);
  useEffect(() => {
    uploadBookmarkRef.current = uploadBookmark;
  }, [uploadBookmark]);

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

  const handleTrainSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!token || !selectedVersion) return;
    const tag = modelVersionInput.trim() || `cadt20-${selectedVersion.id.slice(0, 8)}`;
    setSubmittingTraining(true);
    setError("");
    try {
      const job = await submitResearcherTrainingJob(apiUrl, token, {
        dataset_version_id: selectedVersion.id,
        model_version: tag,
      });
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
      const hasSources = sourceList.length > 0 || detail.source_count > 0;
      const currentBookmark = uploadBookmarkRef.current;
      const bookmarked = currentBookmark?.versionId === versionId ? currentBookmark : null;
      setSourceId(bookmarked?.sourceId || sourceList.at(-1)?.id || "");

      if (preferredStage) {
        setStage(preferredStage);
        if (preferredStage === "samples") {
          void loadSamples(versionId, 1);
        } else if (preferredStage === "train") {
          void loadTrainingJobs();
        }
      } else if (bookmarked) {
        setStage("upload");
      } else if (!hasSources && detail.state === "draft") {
        setStage("source");
      } else if (detail.sample_count === 0 && detail.state === "draft") {
        setStage("upload");
      } else {
        setStage("list");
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

  useEffect(() => {
    void loadCollections();
    void loadOwnerRequests();
    if (initialView === "reviews") {
      void loadAssignments();
    }
  }, [loadCollections, loadOwnerRequests, loadAssignments, initialView]);

  const handleDirectUploadSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!directTitle.trim()) {
      setError((copy.title || "Title") + " is required.");
      return;
    }
    if (uploadMode === "zip" && !directFile) {
      setError("Please select a .zip archive file to upload.");
      return;
    }
    if (uploadMode === "url" && !directUrl.trim()) {
      setError("Please enter a direct download URL.");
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
          url: uploadMode === "url" ? directUrl.trim() : undefined,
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
      const refreshed = await run(() => listCollections(apiUrl, token));
      if (refreshed && refreshed.items.length > 0) {
        setCollections(refreshed.items);
        const createdCol = refreshed.items.find((c) => c.id === result.collection_id) || refreshed.items[0];
        setSelectedCollection(createdCol);
        await loadVersions(createdCol, result.id, "train");
      }
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setUploadingDirect(false);
      setDirectUploadPercent(0);
    }
  };

  const startDataset = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !newTitle.trim()) return;
    setSaving(true);
    const collection = await run(() => createCollection(apiUrl, { title: newTitle.trim(), description: newDescription.trim(), label_set: "cadt20-v1" }, token));
    if (collection) {
      const fullCollection = { ...collection, title: newTitle.trim(), description: newDescription.trim() };
      setNewTitle("");
      setNewDescription("");
      setShowNewDatasetForm(false);
      setSelectedCollection(fullCollection);
      await loadCollections();
      const version = await run(() => createVersion(apiUrl, collection.id, token));
      if (version) {
        await loadVersions(fullCollection, version.id, "source");
        setNotice(copy.collectionCreated);
      } else {
        await loadVersions(fullCollection);
      }
    }
    setSaving(false);
  };

  const createNewVersion = async () => {
    if (!token || !selectedCollection) return;
    setSaving(true);
    const version = await run(() => createVersion(apiUrl, selectedCollection.id, token));
    if (version) {
      await loadVersions(selectedCollection, version.id, "source");
      setNotice(copy.collectionCreated);
    }
    setSaving(false);
  };

  const saveSource = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !selectedVersion || !permissionFile || !consentFile) return;
    const source: SourceInput = {
      title: sourceTitle.trim(),
      license: license.trim(),
      allowed_use: allowedUse.trim(),
      consent_scope: consentScope.trim(),
      consent_status: consentStatus,
      permission_file: permissionFile,
      consent_file: consentFile,
    };
    setSaving(true);
    const result = await run(() => addVersionSource(apiUrl, selectedVersion.id, source, token));
    if (result) {
      setSourceId(result.id);
      setStage("upload");
      setShowAddSourceForm(false);
      setNotice(copy.sourceSaved);
      const refreshed = await run(() => getDatasetVersion(apiUrl, selectedVersion.id, token));
      if (refreshed) setSelectedVersion(refreshed);
      const sources = await run(() => listVersionSources(apiUrl, selectedVersion.id, token));
      if (sources) setVersionSources(sources.items);
    }
    setSaving(false);
  };

  const uploadArchive = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Choose a ZIP archive with a .zip file extension.");
      return;
    }
    if (file.size === 0) {
      setError("The selected ZIP archive is empty.");
      return;
    }
    if (!token || !selectedVersion || !sourceId) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      let bookmark = uploadBookmark;
      let nextPart = 1;
      let chunkSize = CHUNK_BYTES;
      let status: Awaited<ReturnType<typeof getImport>> | null = null;
      if (bookmark && bookmark.versionId === selectedVersion.id && bookmark.sourceId === sourceId) {
        if (bookmark.filename !== file.name || bookmark.size !== file.size) {
          throw new Error(copy.uploadResume);
        }
        status = await getImport(apiUrl, bookmark.importId, token);
        nextPart = status.next_part_number;
        if (status.status === "failed" || status.status === "cancelled") {
          localStorage.removeItem(PENDING_UPLOAD_KEY);
          uploadBookmarkRef.current = null;
          setUploadBookmark(null);
          throw new Error("The saved upload can no longer continue. Start a new upload with a corrected archive.");
        }
      } else {
        const created = await createImport(apiUrl, selectedVersion.id, { source_id: sourceId, archive_filename: file.name, archive_size: file.size }, token);
        chunkSize = created.chunk_size || CHUNK_BYTES;
        bookmark = { versionId: selectedVersion.id, sourceId, importId: created.id, filename: file.name, size: file.size };
        uploadBookmarkRef.current = bookmark;
        setUploadBookmark(bookmark);
        localStorage.setItem(PENDING_UPLOAD_KEY, JSON.stringify(bookmark));
      }
      if (!status || status.status === "uploading") {
        const totalParts = Math.ceil(file.size / chunkSize);
        setUploadPercent(Math.min(100, Math.round(((nextPart - 1) * chunkSize / file.size) * 100)));
        for (let part = nextPart; part <= totalParts; part += 1) {
          const start = (part - 1) * chunkSize;
          const end = Math.min(start + chunkSize, file.size);
          await uploadImportChunk(apiUrl, bookmark.importId, part, file.slice(start, end), token);
          setUploadPercent(Math.round((end / file.size) * 100));
        }
        await completeImport(apiUrl, bookmark.importId, token);
      }
      setProcessing(true);
      setNotice(copy.processing);
      status = await getImport(apiUrl, bookmark.importId, token);
      for (let attempt = 0; attempt < 60 && ["queued", "validating", "importing", "uploading"].includes(status.status); attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1500));
        status = await getImport(apiUrl, bookmark.importId, token);
      }
      if (status.status !== "succeeded") {
        if (status.status === "failed") throw new Error(copy.processingFailed);
        setNotice(copy.processingLong);
        return;
      }
      localStorage.removeItem(PENDING_UPLOAD_KEY);
      uploadBookmarkRef.current = null;
      setUploadBookmark(null);
      const validation = await validateDatasetVersion(apiUrl, selectedVersion.id, token);
      const detail = await getDatasetVersion(apiUrl, selectedVersion.id, token);
      if (detail) setSelectedVersion(detail);
      setStage("list");
      setNotice(validation.ready ? copy.ready : copy.blocked);
      if (selectedCollection) await loadVersions(selectedCollection, selectedVersion.id, "list");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setProcessing(false);
      setSaving(false);
    }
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

  const navButton = (key: "mine" | "reviews", label: string) => (
    <button
      type="button"
      onClick={() => {
        setView(key);
        setError("");
        if (key === "reviews") void loadAssignments();
      }}
      className={"rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer " + (view === key ? "bg-primary text-primary-foreground shadow-xs" : "bg-muted text-muted-foreground hover:text-foreground")}
    >
      {label}
    </button>
  );

  const activeUploadStep = !selectedCollection
    ? 1
    : stage === "source"
      ? 2
      : stage === "upload"
        ? 3
        : (selectedVersion?.sample_count ?? 0) > 0
          ? 4
          : (versionSources.length > 0 || (selectedVersion?.source_count ?? 0) > 0)
            ? 3
            : 2;

  const uploadSteps = [copy.newDataset, copy.sourceStep, copy.archive, copy.validation];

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
        <div className="flex gap-2">
          {navButton("mine", copy.myDatasets)}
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
          {/* 4-Step Interactive Stepper */}
          <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-xs">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-semibold text-base">{copy.uploadWorkflowTitle}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{copy.uploadWorkflowHelp}</p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">Step {activeUploadStep} of {uploadSteps.length}</span>
            </div>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {uploadSteps.map((label, index) => {
                const step = index + 1;
                const isComplete = step < activeUploadStep;
                const isCurrent = step === activeUploadStep;
                const canNavigate = step === 1 || !!(selectedCollection && selectedVersion);
                return (
                  <li key={label} aria-current={isCurrent ? "step" : undefined}>
                    <button
                      type="button"
                      disabled={!canNavigate}
                      onClick={() => {
                        if (step === 1) {
                          // collections view
                        } else if (step === 2) {
                          setStage("source");
                        } else if (step === 3) {
                          setStage("upload");
                        } else if (step === 4) {
                          setStage("list");
                        }
                      }}
                      className={`flex w-full items-center gap-2 rounded-xl p-2 text-left text-xs sm:text-sm transition-all ${
                        canNavigate ? "cursor-pointer hover:bg-muted/60" : "opacity-50 cursor-not-allowed"
                      }`}
                    >
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-semibold ${
                        isComplete || isCurrent
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground border-muted-foreground/30"
                      }`}>
                        {step}
                      </span>
                      <span className={`line-clamp-1 ${isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{label}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* Master-Detail Layout */}
          <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)] items-start">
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
                      {/* Method Toggle */}
                      <div className="flex items-center justify-between pb-1">
                        <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
                          <Sparkles className="h-3.5 w-3.5 text-primary" />
                          <span>{copy.newDataset}</span>
                        </div>
                        <div className="flex rounded-lg border bg-muted/50 p-0.5 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setNewDatasetMode("quick")}
                            className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                              newDatasetMode === "quick" ? "bg-background text-foreground shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Quick (ZIP/URL)
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewDatasetMode("advanced")}
                            className={`px-2 py-0.5 rounded-md font-medium transition-colors cursor-pointer ${
                              newDatasetMode === "advanced" ? "bg-background text-foreground shadow-xs font-semibold" : "text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            Multi-Step
                          </button>
                        </div>
                      </div>

                      {newDatasetMode === "quick" ? (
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
                            placeholder={copy.title + " (e.g. CADT20 Sign Collection)"}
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

                          {uploadMode === "zip" ? (
                            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-primary/30 bg-background/80 hover:bg-background p-3 text-center cursor-pointer transition-colors">
                              <UploadCloud className="h-5 w-5 text-primary mb-1" />
                              <span className="text-xs font-medium text-foreground">
                                {directFile ? directFile.name : copy.dragAndDropZip}
                              </span>
                              {directFile ? (
                                <span className="text-[10px] text-muted-foreground mt-0.5">
                                  {(directFile.size / (1024 * 1024)).toFixed(2)} MB
                                </span>
                              ) : (
                                <span className="text-[10px] text-muted-foreground mt-0.5">
                                  .zip files up to 2 GB
                                </span>
                              )}
                              <input
                                type="file"
                                accept=".zip,application/zip,application/x-zip-compressed"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) setDirectFile(file);
                                }}
                              />
                            </label>
                          ) : (
                            <Input
                              required
                              type="url"
                              value={directUrl}
                              onChange={(event) => setDirectUrl(event.target.value)}
                              placeholder={copy.datasetZipUrlPlaceholder || "https://example.com/cadt20_dataset.zip"}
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
                              disabled={
                                uploadingDirect ||
                                !token ||
                                !directTitle.trim() ||
                                (uploadMode === "zip" ? !directFile : !directUrl.trim())
                              }
                              className="text-xs flex-1 cursor-pointer"
                            >
                              {uploadingDirect ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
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
                      ) : (
                        <form onSubmit={(event) => void startDataset(event)} className="space-y-3">
                          <div>
                            <h4 className="font-semibold text-sm">{copy.newDataset}</h4>
                            <p className="mt-1 text-xs text-muted-foreground">{copy.createDatasetHelp}</p>
                          </div>
                          <Input
                            required
                            maxLength={255}
                            value={newTitle}
                            onChange={(event) => setNewTitle(event.target.value)}
                            placeholder={copy.title}
                            className="text-xs"
                          />
                          <textarea
                            value={newDescription}
                            onChange={(event) => setNewDescription(event.target.value)}
                            maxLength={4000}
                            rows={2}
                            placeholder={copy.description}
                            className="w-full rounded-xl border bg-background p-2.5 text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
                          />
                          <div className="flex gap-2">
                            <Button type="submit" size="sm" disabled={saving || !token || !newTitle.trim()} className="text-xs cursor-pointer">
                              {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                              {copy.create}
                            </Button>
                            {collections.length > 0 && (
                              <Button type="button" variant="ghost" size="sm" onClick={() => setShowNewDatasetForm(false)} className="text-xs cursor-pointer">
                                {copy.cancel}
                              </Button>
                            )}
                          </div>
                        </form>
                      )}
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
                <Card className="rounded-2xl p-8 sm:p-10 text-center space-y-4 border-dashed bg-muted/10">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Database className="h-7 w-7" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h3 className="text-lg font-bold">{copy.quickUploadTitle}</h3>
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      {copy.quickUploadSubtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        setShowNewDatasetForm(true);
                        setNewDatasetMode("quick");
                      }}
                      className="cursor-pointer text-xs"
                    >
                      <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                      {copy.quickUploadTitle}
                    </Button>
                    {collections.length > 0 && (
                      <Button variant="outline" size="sm" onClick={() => void loadVersions(collections[0])} className="cursor-pointer text-xs">
                        {copy.overviewTab}: {collections[0].title}
                      </Button>
                    )}
                  </div>
                </Card>
              ) : (
                <>
                  {/* Selected Collection Header Card */}
                  <Card className="rounded-2xl shadow-xs">
                    <CardHeader className="space-y-3 pb-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg font-bold">{selectedCollection.title}</CardTitle>
                            <Badge variant="outline" className="text-[11px]">cadt20-v1</Badge>
                          </div>
                          {selectedCollection.description && (
                            <p className="mt-1 text-xs text-muted-foreground">{selectedCollection.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 self-start sm:self-auto">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              setShowNewDatasetForm(true);
                              setNewDatasetMode("quick");
                              setDirectTitle(selectedCollection.title + " (Direct Import)");
                            }}
                            className="text-xs cursor-pointer"
                          >
                            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                            {copy.uploadModeZip} / {copy.uploadModeUrl}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={saving || !token}
                            onClick={() => void createNewVersion()}
                            className="text-xs cursor-pointer"
                          >
                            {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                            + {copy.createVersion}
                          </Button>
                        </div>
                      </div>

                      {/* Versions Bar */}
                      {versions.length > 0 && (
                        <div className="pt-3 border-t">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">{copy.versionsLabel || "Versions"}:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {versions.map((ver, idx) => {
                                const isVerSelected = selectedVersion?.id === ver.id;
                                const isReady = ver.state === "immutable" && ver.review_status === "approved";
                                return (
                                  <button
                                    key={ver.id}
                                    type="button"
                                    onClick={() => void openVersion(ver.id)}
                                    className={`inline-flex items-center gap-2 rounded-xl px-2.5 py-1 text-xs transition-all cursor-pointer ${
                                      isVerSelected
                                        ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                                        : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                                    }`}
                                  >
                                    <span className="font-mono">v{versions.length - idx} ({ver.id.slice(0, 8)})</span>
                                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                                    <span className="text-[10px] uppercase font-medium">{ver.state}</span>
                                    {isReady && (
                                      <span className="rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1 py-0 text-[9px] font-bold">
                                        ✓ Ready
                                      </span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Workflow Stage Tabs */}
                      {selectedVersion && (
                        <div className="pt-3 border-t flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setStage("source")}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                              stage === "source"
                                ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                                : "text-muted-foreground hover:bg-muted/60"
                            }`}
                          >
                            <FileCheck2 className="h-3.5 w-3.5" />
                            <span>Step 2: {copy.sourceStep}</span>
                            {versionSources.length > 0 && (
                              <span className="rounded-full bg-primary/20 px-1.5 py-0.2 text-[10px] font-bold">✓</span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setStage("upload")}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                              stage === "upload"
                                ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                                : "text-muted-foreground hover:bg-muted/60"
                            }`}
                          >
                            <UploadCloud className="h-3.5 w-3.5" />
                            <span>Step 3: {copy.archive}</span>
                            {selectedVersion.sample_count > 0 && (
                              <span className="rounded-full bg-primary/20 px-1.5 py-0.2 text-[10px] font-bold">
                                {selectedVersion.sample_count}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => setStage("list")}
                            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                              stage === "list"
                                ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                                : "text-muted-foreground hover:bg-muted/60"
                            }`}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Step 4: {copy.validation}</span>
                            <Badge variant="outline" className="text-[10px] py-0 px-1.5 h-4">
                              {selectedVersion.validation_status}
                            </Badge>
                          </button>

                          {selectedVersion.sample_count > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setStage("samples");
                                void loadSamples(selectedVersion.id, 1);
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "samples"
                                  ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                                  : "text-muted-foreground hover:bg-muted/60"
                              }`}
                            >
                              <Database className="h-3.5 w-3.5" />
                              <span>Step 5: {copy.samplesExplorer}</span>
                              <span className="rounded-full bg-primary/20 px-1.5 py-0.2 text-[10px] font-bold">
                                {selectedVersion.sample_count}
                              </span>
                            </button>
                          )}

                          {selectedVersion.sample_count > 0 && (
                            <button
                              type="button"
                              onClick={() => setStage("analytics")}
                              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "analytics"
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 font-semibold"
                                  : "text-muted-foreground hover:bg-muted/60"
                              }`}
                            >
                              <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>Step 6: {copy.datasetHealthAnalytics}</span>
                            </button>
                          )}

                          {(selectedVersion.state === "immutable" || selectedVersion.review_status === "approved") && (
                            <button
                              type="button"
                              onClick={() => {
                                setStage("train");
                                void loadTrainingJobs();
                              }}
                              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                                stage === "train"
                                  ? "bg-primary/15 text-primary border border-primary/30 font-semibold"
                                  : "text-muted-foreground hover:bg-muted/60"
                              }`}
                            >
                              <Cpu className="h-3.5 w-3.5" />
                              <span>Step 7: {copy.trainModel}</span>
                              <span className="rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.2 text-[10px] font-bold">
                                {copy.readyForTraining}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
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

                  {/* ── STAGE 2: Source Rights & Consent Evidence ── */}
                  {selectedVersion && stage === "source" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <FileCheck2 className="h-4 w-4 text-primary" />
                          {copy.sourceStep}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Display existing sources if any */}
                        {versionSources.length > 0 && (
                          <div className="space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>{copy.sourceAttached || "Source Evidence Attached"}</span>
                              </div>
                              <Button
                                size="sm"
                                onClick={() => setStage("upload")}
                                className="h-8 text-xs font-semibold cursor-pointer"
                              >
                                {copy.proceedToUpload} →
                              </Button>
                            </div>
                            <div className="space-y-2 pt-2 border-t border-primary/15">
                              {versionSources.map((src) => (
                                <div key={src.id} className="rounded-lg bg-background/80 p-3 text-xs space-y-1 border">
                                  <div className="flex items-center justify-between font-medium">
                                    <span>{src.title}</span>
                                    <Badge variant="outline" className="text-[10px]">{src.license}</Badge>
                                  </div>
                                  <p className="text-muted-foreground"><strong className="text-foreground">{copy.allowedUse}:</strong> {src.allowed_use}</p>
                                </div>
                              ))}
                            </div>
                            <div className="pt-2 flex justify-end">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowAddSourceForm((prev) => !prev)}
                                className="h-7 text-xs cursor-pointer"
                              >
                                {showAddSourceForm ? copy.cancel : `+ ${copy.addAnotherSource || "Add Another Source"}`}
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Add Source Form */}
                        {(versionSources.length === 0 || showAddSourceForm) && (
                          <form onSubmit={(event) => void saveSource(event)} className="grid gap-4 md:grid-cols-2 pt-2">
                            <p className="text-sm text-muted-foreground md:col-span-2">{copy.sourceEvidenceHelp}</p>
                            <label className="text-sm font-medium">
                              {copy.sourceTitle}
                              <Input
                                required
                                maxLength={255}
                                value={sourceTitle}
                                onChange={(event) => setSourceTitle(event.target.value)}
                                placeholder={copy.sourceTitle}
                                className="mt-1 font-normal"
                              />
                            </label>
                            <label className="text-sm font-medium">
                              {copy.sourceLicense}
                              <Input
                                required
                                maxLength={255}
                                value={license}
                                onChange={(event) => setLicense(event.target.value)}
                                placeholder={copy.sourceLicense}
                                className="mt-1 font-normal"
                              />
                            </label>
                            <label className="text-sm font-medium">
                              {copy.allowedUse}
                              <textarea
                                required
                                maxLength={4000}
                                value={allowedUse}
                                onChange={(event) => setAllowedUse(event.target.value)}
                                placeholder={copy.allowedUse}
                                rows={3}
                                className="mt-1 block w-full rounded-xl border bg-background p-3 text-sm font-normal focus:ring-1 focus:ring-primary focus:outline-hidden"
                              />
                            </label>
                            <label className="text-sm font-medium">
                              {copy.consentScope}
                              <textarea
                                required
                                maxLength={4000}
                                value={consentScope}
                                onChange={(event) => setConsentScope(event.target.value)}
                                placeholder={copy.consentScope}
                                rows={3}
                                className="mt-1 block w-full rounded-xl border bg-background p-3 text-sm font-normal focus:ring-1 focus:ring-primary focus:outline-hidden"
                              />
                            </label>
                            <label className="text-sm font-medium">
                              {copy.consentStatus}
                              <select
                                value={consentStatus}
                                onChange={(event) => setConsentStatus(event.target.value as "granted" | "not_applicable")}
                                className="mt-1 block h-10 w-full rounded-xl border bg-background px-3 font-normal"
                              >
                                <option value="granted">{copy.granted}</option>
                                <option value="not_applicable">{copy.notApplicable}</option>
                              </select>
                            </label>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:col-span-1">
                              <label className="text-sm font-medium">
                                {copy.permissionEvidence}
                                <input
                                  required
                                  type="file"
                                  onChange={(event: ChangeEvent<HTMLInputElement>) => setPermissionFile(event.target.files?.[0] || null)}
                                  className="mt-1 block w-full text-xs font-normal"
                                />
                              </label>
                              <label className="text-sm font-medium">
                                {copy.consentEvidence}
                                <input
                                  required
                                  type="file"
                                  onChange={(event: ChangeEvent<HTMLInputElement>) => setConsentFile(event.target.files?.[0] || null)}
                                  className="mt-1 block w-full text-xs font-normal"
                                />
                              </label>
                            </div>
                            <div className="md:col-span-2 flex justify-end gap-2 pt-2">
                              {versionSources.length > 0 && (
                                <Button type="button" variant="outline" onClick={() => setShowAddSourceForm(false)}>
                                  {copy.cancel}
                                </Button>
                              )}
                              <Button type="submit" disabled={saving || !permissionFile || !consentFile} className="cursor-pointer">
                                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {copy.saveSource}
                              </Button>
                            </div>
                          </form>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* ── STAGE 3: Dataset ZIP Archive Upload ── */}
                  {selectedVersion && stage === "upload" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                          <UploadCloud className="h-4 w-4 text-primary" />
                          {copy.archive}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-4">
                          <p className="text-sm text-muted-foreground">{copy.archiveHelp} {copy.uploadResume}</p>

                          {/* ── ZIP Archive Folder Structure Guide ── */}
                          <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <FolderTree className="h-4 w-4 text-primary" />
                                <span className="font-semibold text-sm">{copy.archiveStructureGuide}</span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowFolderGuide(!showFolderGuide)}
                                className="text-xs h-7 px-2 cursor-pointer"
                              >
                                {showFolderGuide ? <ChevronUp className="h-3.5 w-3.5 mr-1" /> : <ChevronDown className="h-3.5 w-3.5 mr-1" />}
                                {showFolderGuide ? "Hide Guide" : "Show Guide"}
                              </Button>
                            </div>

                            {showFolderGuide && (
                              <div className="space-y-3 pt-1">
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {copy.archiveStructureDesc}
                                </p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                                    <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                                      <Check className="h-3.5 w-3.5" />
                                      <span>Valid Archive Structure (Required)</span>
                                    </div>
                                    <pre className="p-2.5 rounded bg-background/80 font-mono text-[11px] overflow-x-auto text-muted-foreground border leading-tight">
{`cadt20_dataset.zip
├── book/
│   ├── signer01/
│   │   └── sample_01.jpg
│   └── sample_02.png
├── where/
│   └── clip_01.mp4
├── teacher/
│   └── sample_03.webp
└── ... (approved CADT20 folders)`}
                                    </pre>
                                    <p className="text-[11px] text-muted-foreground">
                                      Subfolders must match the approved CADT20 label slugs. Signer folders (e.g. <code>signer01/</code>) under the label are optional but recommended.
                                    </p>
                                  </div>

                                  <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-3 space-y-2">
                                    <div className="flex items-center gap-1.5 font-semibold text-red-600 dark:text-red-400">
                                      <AlertTriangle className="h-3.5 w-3.5" />
                                      <span>Common Mistakes (Validation Fails)</span>
                                    </div>
                                    <pre className="p-2.5 rounded bg-background/80 font-mono text-[11px] overflow-x-auto text-muted-foreground border leading-tight">
{`❌ dataset.zip
    └── DataSet/           <-- Generic wrapper
        └── img01.jpg      <-- Triggers unknown_label!

❌ dataset.zip
    └── sample01.jpg       <-- Placed at root!

❌ dataset.zip
    └── books/             <-- Typo (must be 'book')`}
                                    </pre>
                                    <p className="text-[11px] text-muted-foreground">
                                      Never wrap samples in generic folders like <code>DataSet/</code> or place them at the ZIP root without label folders.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* ── Approved CADT20 Label Reference Directory ── */}
                          <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[11px]">20 Labels</Badge>
                                <span className="font-semibold text-sm">{copy.approvedLabelsRef}</span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setShowLabelReference(!showLabelReference)}
                                className="text-xs h-7 px-2 cursor-pointer"
                              >
                                {showLabelReference ? <ChevronUp className="h-3.5 w-3.5 mr-1" /> : <ChevronDown className="h-3.5 w-3.5 mr-1" />}
                                {showLabelReference ? "Hide Labels" : "View 20 Approved Labels"}
                              </Button>
                            </div>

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

                          {selectedVersion.sample_count > 0 && (
                            <div className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 p-4">
                              <div className="space-y-0.5">
                                <span className="font-semibold text-sm text-foreground">
                                  {selectedVersion.sample_count.toLocaleString()} {copy.samples} uploaded
                                </span>
                                <p className="text-xs text-muted-foreground">This version already contains extracted sign landmarks and samples.</p>
                              </div>
                              <Button size="sm" onClick={() => setStage("list")} className="cursor-pointer">
                                {copy.proceedToValidation || "Proceed to Validation"} →
                              </Button>
                            </div>
                          )}

                          <label className="flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-muted/20 hover:bg-muted/30 p-6 text-center transition-colors">
                            <UploadCloud className="mb-2 h-8 w-8 text-primary" />
                            <span className="font-semibold text-sm">{copy.archive}</span>
                            <span className="text-xs text-muted-foreground mt-1">Select a .zip archive containing labeled sign gesture folders</span>
                            <input
                              type="file"
                              accept=".zip,application/zip,application/x-zip-compressed"
                              className="mt-4 max-w-full text-xs"
                              onChange={(event) => {
                                const file = event.target.files?.[0];
                                if (file) void uploadArchive(file);
                              }}
                            />
                          </label>

                          {(saving || processing) && (
                            <div className="space-y-1.5 rounded-xl border p-3 bg-muted/20">
                              <div className="flex justify-between text-xs font-medium">
                                <span>{processing ? copy.processing : copy.uploadProgress}</span>
                                <span>{uploadPercent}%</span>
                              </div>
                              <progress aria-label={copy.uploadProgress} value={uploadPercent} max={100} className="h-2 w-full accent-primary rounded-full overflow-hidden" />
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-2">
                            <Button variant="outline" size="sm" onClick={() => setStage("source")} className="cursor-pointer text-xs">
                              ← {copy.backToSource || "Back to Source Rights"}
                            </Button>
                            {selectedVersion.sample_count > 0 && (
                              <Button size="sm" onClick={() => setStage("list")} className="cursor-pointer text-xs">
                                {copy.proceedToValidation || "Proceed to Validation"} →
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* ── STAGE 4: Validation & Review ── */}
                  {selectedVersion && stage === "list" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader className="flex flex-row items-center justify-between space-y-0">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <ShieldCheck className="h-4 w-4 text-primary" />
                          {copy.validation}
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

                        {selectedVersion.state === "immutable" && selectedVersion.review_status === "approved" && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>{copy.readyForTraining}: All CADT20 sign classes validated. Ready for model training.</span>
                            </div>
                            <Button
                              size="sm"
                              onClick={() => {
                                setStage("train");
                                void loadTrainingJobs();
                              }}
                              className="text-xs h-8 cursor-pointer shrink-0"
                            >
                              <Cpu className="h-3.5 w-3.5 mr-1" />
                              {copy.trainModel} →
                            </Button>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {selectedVersion.state === "draft" && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setStage(sourceId ? "upload" : "source")}
                                className="cursor-pointer text-xs"
                              >
                                {sourceId ? copy.continueUpload : copy.addSource}
                              </Button>
                              {selectedVersion.source_count > 0 && selectedVersion.sample_count > 0 && (
                                <Button
                                  size="sm"
                                  disabled={saving}
                                  onClick={async () => {
                                    if (!token) return;
                                    setSaving(true);
                                    const result = await run(() => validateDatasetVersion(apiUrl, selectedVersion.id, token));
                                    const detail = await run(() => getDatasetVersion(apiUrl, selectedVersion.id, token));
                                    if (detail) setSelectedVersion(detail);
                                    if (result) setNotice(result.ready ? copy.ready : copy.blocked);
                                    setSaving(false);
                                  }}
                                  className="cursor-pointer text-xs"
                                >
                                  {saving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                                  {copy.validate}
                                </Button>
                              )}
                            </>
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
                            {(selectedVersion.state === "immutable" || selectedVersion.review_status === "approved") && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setStage("train");
                                  void loadTrainingJobs();
                                }}
                                className="cursor-pointer text-xs flex items-center gap-1.5"
                              >
                                <Cpu className="h-3.5 w-3.5" />
                                <span>{copy.trainModel}</span>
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
                              <option value="all">{copy.allLabels} (20)</option>
                              {CADT20_LABELS.map((lbl) => (
                                <option key={lbl.name} value={lbl.name}>
                                  {lbl.name} ({lbl.khmer_gloss})
                                </option>
                              ))}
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
                            ← {copy.proceedToValidation || "Back to Validation"}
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
                            {(selectedVersion.state === "immutable" || selectedVersion.review_status === "approved") && (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setStage("train");
                                  void loadTrainingJobs();
                                }}
                                className="cursor-pointer text-xs flex items-center gap-1.5"
                              >
                                <Cpu className="h-3.5 w-3.5" />
                                <span>{copy.trainModel}</span>
                                <span>→</span>
                              </Button>
                            )}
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
                        onBack={() => setStage("samples")}
                        onProceedToTrain={
                          selectedVersion.state === "immutable" || selectedVersion.review_status === "approved"
                            ? () => {
                                setStage("train");
                                void loadTrainingJobs();
                              }
                            : undefined
                        }
                      />
                      <PredictionFeedbackTriageCard apiUrl={apiUrl} token={token} />
                    </div>
                  )}

                  {/* ── STAGE 7: Researcher Self-Service Training ── */}
                  {selectedVersion && stage === "train" && (
                    <Card className="rounded-2xl shadow-xs">
                      <CardHeader>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <CardTitle className="flex items-center gap-2 text-base">
                              <Cpu className="h-4 w-4 text-primary" />
                              {copy.trainModel}
                            </CardTitle>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {copy.trainModelDesc}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={trainingJobsLoading}
                              onClick={() => void loadTrainingJobs()}
                              className="h-8 text-xs cursor-pointer flex items-center gap-1"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${trainingJobsLoading ? "animate-spin" : ""}`} />
                              <span>Refresh</span>
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Eligibility Callout or Submission Form */}
                        {!(selectedVersion.state === "immutable" && selectedVersion.review_status === "approved") ? (
                          <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 space-y-2">
                            <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                              <AlertTriangle className="h-4 w-4 shrink-0" />
                              <span>{copy.trainingNotEligible}</span>
                            </div>
                            <p className="text-xs text-amber-700/80 dark:text-amber-300/80">
                              Current status: State <strong>{selectedVersion.state}</strong> • Review <strong>{selectedVersion.review_status}</strong> • Validation <strong>{selectedVersion.validation_status}</strong>
                            </p>
                          </div>
                        ) : (
                          <form onSubmit={(e) => void handleTrainSubmit(e)} className="rounded-xl border p-4 space-y-3 bg-muted/20">
                            <div className="flex flex-col gap-1.5">
                              <label className="text-xs font-medium text-foreground">
                                {copy.modelVersion}
                              </label>
                              <div className="flex flex-col sm:flex-row gap-2">
                                <Input
                                  value={modelVersionInput}
                                  onChange={(e) => setModelVersionInput(e.target.value)}
                                  placeholder={copy.modelVersionPlaceholder}
                                  className="text-xs font-mono"
                                  disabled={submittingTraining}
                                />
                                <Button
                                  type="submit"
                                  disabled={submittingTraining}
                                  className="cursor-pointer text-xs shrink-0 flex items-center gap-1.5"
                                >
                                  {submittingTraining ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Cpu className="h-3.5 w-3.5" />
                                  )}
                                  <span>{submittingTraining ? copy.submittingTraining : copy.submitTrainingJob}</span>
                                </Button>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {copy.modelVersionHelp}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] text-blue-600 dark:text-blue-400 font-medium pt-0.5">
                                <Mail className="h-3.5 w-3.5 shrink-0" />
                                <span>{copy.trainingEmailNotice}</span>
                              </div>
                            </div>
                          </form>
                        )}

                        {/* Success alert if job just queued */}
                        {lastSubmittedJobId && (
                          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{copy.trainingJobQueued} <code className="font-mono font-bold">{lastSubmittedJobId}</code></span>
                            </div>
                            <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                              queued
                            </Badge>
                          </div>
                        )}

                        {/* Recent Training Jobs Section */}
                        <div className="space-y-3 pt-2">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                            <Cpu className="h-3.5 w-3.5" />
                            <span>{copy.recentJobs}</span>
                          </h4>

                          {trainingJobsLoading ? (
                            <div className="py-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-primary" />
                              <span>Loading jobs…</span>
                            </div>
                          ) : trainingJobs.length === 0 ? (
                            <div className="rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">
                              {copy.noTrainingJobs}
                            </div>
                          ) : (
                            <div className="divide-y rounded-xl border">
                              {trainingJobs.map((job) => {
                                const isCurrentVersion = job.dataset_version_id === selectedVersion.id;
                                const stateColor =
                                  job.state === "succeeded"
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
                                    : job.state === "failed"
                                    ? "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                                    : job.state === "running"
                                    ? "bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30"
                                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";

                                return (
                                  <div
                                    key={job.id}
                                    className={`p-3 space-y-1.5 transition-colors ${
                                      isCurrentVersion ? "bg-primary/5" : "hover:bg-muted/30"
                                    }`}
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono text-xs font-semibold">{job.model_version || "Untitled Model"}</span>
                                        {isCurrentVersion && (
                                          <Badge variant="outline" className="text-[10px] py-0 px-1.5">
                                            Current Version
                                          </Badge>
                                        )}
                                      </div>
                                      <Badge variant="outline" className={`text-[10px] font-medium uppercase ${stateColor}`}>
                                        {job.state}
                                      </Badge>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                                      <span className="font-mono truncate max-w-[200px]" title={job.id}>ID: {job.id}</span>
                                      {job.created_at && (
                                        <span>Created: {new Date(job.created_at).toLocaleString()}</span>
                                      )}
                                    </div>
                                    {(job.state === "running" || job.state === "queued" || job.progress_percent !== undefined) && (
                                      <div className="space-y-1 pt-1">
                                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                          <span className="truncate max-w-[280px]" title={job.current_message || job.current_stage || ""}>
                                            {job.current_message || job.current_stage || (job.state === "queued" ? "Queued in pipeline" : "Training model")}
                                          </span>
                                          <span className="font-mono font-medium">
                                            {job.progress_percent ?? (job.state === "queued" ? 5 : job.state === "running" ? 20 : 100)}%
                                          </span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                                          <div
                                            className={`h-1.5 transition-all duration-500 rounded-full ${
                                              job.state === "succeeded"
                                                ? "bg-emerald-500"
                                                : job.state === "failed"
                                                ? "bg-rose-500"
                                                : job.state === "running"
                                                ? "bg-blue-500 animate-pulse"
                                                : "bg-amber-500"
                                            }`}
                                            style={{
                                              width: `${job.progress_percent ?? (job.state === "queued" ? 5 : job.state === "running" ? 20 : 100)}%`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    )}
                                    {Boolean(job.metrics?.test_accuracy) && (
                                      <div className="flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-mono pt-0.5">
                                        <span>Test Accuracy: {(Number(job.metrics?.test_accuracy) * 100).toFixed(1)}%</span>
                                        {Boolean(job.metrics?.num_classes) && (
                                          <span>• {String(job.metrics?.num_classes)} classes</span>
                                        )}
                                      </div>
                                    )}
                                    {job.error_summary && (
                                      <p className="text-[11px] text-rose-600 dark:text-rose-400 font-mono">
                                        Error: {job.error_summary}
                                      </p>
                                    )}
                                    {job.state === "succeeded" && job.model_version && (
                                      <div className="pt-1.5 flex items-center justify-end">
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
                                          <span>{language === "kh" ? "សាកល្បងម៉ូដែលផ្ទាល់" : "Live Test Model"}</span>
                                        </Button>
                                      </div>
                                    )}

                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t flex justify-between">
                          <Button variant="outline" size="sm" onClick={() => setStage("samples")} className="cursor-pointer text-xs">
                            ← {copy.samplesExplorer || "Back to Samples"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setStage("analytics")}
                            className="cursor-pointer text-xs flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
                          >
                            <BarChart3 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            <span>{copy.datasetHealthAnalytics}</span>
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}
            </div>
          </div>
        </>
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
