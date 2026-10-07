"use client";

import { ChangeEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CircleAlert, ClipboardCheck, Database, FileCheck2, FlaskConical, Loader2, RefreshCw, ShieldCheck, UploadCloud } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { datasetCopy } from "@/lib/dataset-copy";
import {
  addVersionSource,
  claimPeerReview,
  completeImport,
  createCollection,
  createImport,
  createVersion,
  decideAccessRequest,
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
  type DatasetCollection,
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
  initialStage?: "list" | "source" | "upload";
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
  const [stage, setStage] = useState<"list" | "source" | "upload">(initialStage);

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
  const [uploadBookmark, setUploadBookmark] = useState<UploadBookmark | null>(null);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [confirmRights, setConfirmRights] = useState(false);
  const [publishPublicly, setPublishPublicly] = useState(false);
  const [resolutionNote, setResolutionNote] = useState("");
  const [recommendation, setRecommendation] = useState<"approve" | "request_changes" | "reject">("approve");
  const [feedback, setFeedback] = useState("");

  const run = useCallback(async <T,>(operation: () => Promise<T>) => {
    setError("");
    try {
      return await operation();
    } catch (cause) {
      setError(errorMessage(cause));
      return null;
    }
  }, []);

  const loadCollections = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    const response = await run(() => listCollections(apiUrl, token));
    if (response) setCollections(response.items);
    setLoading(false);
  }, [run, token]);

  const loadVersions = useCallback(async (collection: DatasetCollection) => {
    if (!token) return;
    setSelectedCollection(collection);
    setSelectedVersion(null);
    setStage("list");
    setLoading(true);
    const response = await run(() => listVersions(apiUrl, collection.id, token));
    if (response) setVersions(response.items);
    const requests = await run(() => listAccessRequests(apiUrl, collection.id, token));
    if (requests) setAccessRequests(requests.items);
    setLoading(false);
  }, [run, token]);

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
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem(PENDING_UPLOAD_KEY);
        if (saved) setUploadBookmark(JSON.parse(saved) as UploadBookmark);
      } catch {
        localStorage.removeItem(PENDING_UPLOAD_KEY);
      }
    }
  }, [loadCollections, loadOwnerRequests]);

  const openVersion = async (versionId: string) => {
    if (!token) return;
    setLoading(true);
    const detail = await run(() => getDatasetVersion(apiUrl, versionId, token));
    if (detail) {
      setSelectedVersion(detail);
      const sources = await run(() => listVersionSources(apiUrl, versionId, token));
      const bookmarked = uploadBookmark?.versionId === versionId ? uploadBookmark : null;
      setSourceId(bookmarked?.sourceId || sources?.items.at(-1)?.id || "");
      setStage(bookmarked ? "upload" : "list");
      setConfirmRights(false);
      setPublishPublicly(detail.publication_opt_in);
    }
    setLoading(false);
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
      setSelectedCollection(fullCollection);
      await loadCollections();
      const version = await run(() => createVersion(apiUrl, collection.id, token));
      if (version) {
        await loadVersions(fullCollection);
        await openVersion(version.id);
        setStage("source");
        setNotice(copy.collectionCreated);
      } else {
        await loadVersions(fullCollection);
      }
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
      setNotice(copy.sourceSaved);
      const refreshed = await run(() => getDatasetVersion(apiUrl, selectedVersion.id, token));
      if (refreshed) setSelectedVersion(refreshed);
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
          setUploadBookmark(null);
          throw new Error("The saved upload can no longer continue. Start a new upload with a corrected archive.");
        }
      } else {
        const created = await createImport(apiUrl, selectedVersion.id, { source_id: sourceId, archive_filename: file.name, archive_size: file.size }, token);
        chunkSize = created.chunk_size || CHUNK_BYTES;
        bookmark = { versionId: selectedVersion.id, sourceId, importId: created.id, filename: file.name, size: file.size };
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
      setUploadBookmark(null);
      const validation = await validateDatasetVersion(apiUrl, selectedVersion.id, token);
      const detail = await getDatasetVersion(apiUrl, selectedVersion.id, token);
      setSelectedVersion(detail);
      setStage("list");
      setNotice(validation.ready ? copy.ready : copy.blocked);
      await loadVersions(selectedCollection || { id: selectedVersion.collection_id, title: "Dataset" });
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
      if (selectedCollection) await loadVersions(selectedCollection);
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
    <button type="button" onClick={() => { setView(key); setError(""); if (key === "reviews") void loadAssignments(); }} className={"rounded-xl px-4 py-2 text-sm font-medium transition-colors " + (view === key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground")}>{label}</button>
  );

  const activeUploadStep = !selectedCollection
    ? 1
    : stage === "source"
      ? 2
      : stage === "upload"
        ? 3
        : selectedVersion?.sample_count
          ? 4
          : 2;
  const uploadSteps = [copy.newDataset, copy.sourceStep, copy.archive, copy.validation];

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary"><FlaskConical className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wider">{copy.researcherArea}</span></div>
          <h2 className="text-2xl font-bold">{copy.labTitle}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{copy.labIntro}</p>
        </div>
        <div className="flex gap-2">{navButton("mine", copy.myDatasets)}{navButton("reviews", copy.reviewAssignments)}</div>
      </div>

      {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" /><span>{error}</span></div>}
      {notice && <div role="status" className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">{notice}</div>}

      {view === "mine" && (
        <>
          <div className="rounded-2xl border bg-card p-4 sm:p-5">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="font-semibold">{copy.uploadWorkflowTitle}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{copy.uploadWorkflowHelp}</p>
              </div>
              <span className="text-xs font-medium text-muted-foreground">Step {activeUploadStep} of {uploadSteps.length}</span>
            </div>
            <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {uploadSteps.map((label, index) => {
                const step = index + 1;
                const isComplete = step < activeUploadStep;
                const isCurrent = step === activeUploadStep;
                return (
                  <li key={label} aria-current={isCurrent ? "step" : undefined} className="flex items-center gap-2 text-xs sm:text-sm">
                    <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-semibold ${isComplete || isCurrent ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                      {step}
                    </span>
                    <span className={isCurrent ? "font-semibold text-foreground" : "text-muted-foreground"}>{label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className={selectedCollection ? "grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(300px,0.7fr)]" : "grid gap-5"}>
            <Card className="rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base"><Database className="h-4 w-4 text-primary" />{copy.myDatasets}</CardTitle>
                <Button variant="outline" size="sm" onClick={() => void loadCollections()} aria-label={copy.refreshing}><RefreshCw className="h-4 w-4" /></Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {collections.length === 0 && !loading && <p className="py-6 text-sm text-muted-foreground">{copy.noCollections}</p>}
                {collections.map((collection) => (
                  <button key={collection.id} type="button" onClick={() => void loadVersions(collection)} className={"w-full rounded-xl border p-3 text-left transition-colors " + (selectedCollection?.id === collection.id ? "border-primary bg-primary/5" : "hover:bg-muted/60")}>
                    <span className="block font-medium">{collection.title}</span>
                    {collection.description && <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">{collection.description}</span>}
                  </button>
                ))}
                <form onSubmit={(event) => void startDataset(event)} className="mt-4 space-y-3 rounded-xl border border-dashed p-4">
                  <div><h3 className="font-semibold">{copy.newDataset}</h3><p className="mt-1 text-xs text-muted-foreground">{copy.createDatasetHelp}</p></div>
                  <Input required maxLength={255} value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder={copy.title} />
                  <textarea value={newDescription} onChange={(event) => setNewDescription(event.target.value)} maxLength={4000} rows={2} placeholder={copy.description} className="w-full rounded-xl border bg-background p-3 text-sm" />
                  <Button type="submit" disabled={saving || !token || !newTitle.trim()}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{copy.create}</Button>
                </form>
              </CardContent>
            </Card>

            {selectedCollection && (
              <Card className="rounded-2xl">
                <CardHeader><CardTitle className="flex items-center gap-2 text-base"><ClipboardCheck className="h-4 w-4 text-primary" />{copy.accessRequests}</CardTitle></CardHeader>
                <CardContent className="space-y-3">
                  {accessRequests.length === 0 && <p className="text-sm text-muted-foreground">{copy.noAccessRequests}</p>}
                {accessRequests.map((request) => (
                  <div key={request.id} className="rounded-xl border p-3">
                    <div className="flex items-center justify-between gap-2"><Badge variant="outline">{statusLabel(request.status, copy)}</Badge><time className="text-xs text-muted-foreground">{new Date(request.requested_at).toLocaleDateString(language === "kh" ? "km-KH" : "en-US")}</time></div>
                    <p className="mt-2 text-sm">{request.request_reason}</p>
                    {request.status === "pending" && <div className="mt-3 flex gap-2"><Button size="sm" disabled={saving} onClick={() => void handleDecision(request.id, "approve")}>{copy.approve}</Button><Button size="sm" variant="outline" disabled={saving} onClick={() => void handleDecision(request.id, "reject")}>{copy.reject}</Button></div>}
                  </div>
                ))}
              </CardContent>
              </Card>
            )}
          </div>

          {selectedCollection && (
            <Card className="rounded-2xl">
              <CardHeader><CardTitle className="text-base">{selectedCollection.title}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {versions.length === 0 && !loading && <p className="text-sm text-muted-foreground">{copy.noVersions}</p>}
                {versions.map((version) => (
                  <button key={version.id} type="button" onClick={() => void openVersion(version.id)} className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-left hover:bg-muted/50">
                    <span className="font-mono text-xs">{version.id.slice(0, 8)}</span>
                    <span className="flex flex-wrap gap-2"><Badge variant="outline">{statusLabel(version.state, copy)}</Badge><Badge variant="outline">{statusLabel(version.validation_status, copy)}</Badge><Badge variant="outline">{statusLabel(version.review_status, copy)}</Badge></span>
                  </button>
                ))}
                <Button variant="outline" onClick={async () => { if (!token) return; const version = await run(() => createVersion(apiUrl, selectedCollection.id, token)); if (version) { await loadVersions(selectedCollection); await openVersion(version.id); setStage("source"); } }}>{copy.createVersion}</Button>
              </CardContent>
            </Card>
          )}

          {selectedVersion && stage !== "list" && (
            <Card className="rounded-2xl">
              <CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileCheck2 className="h-4 w-4 text-primary" />{stage === "source" ? copy.sourceStep : copy.archive}</CardTitle></CardHeader>
              <CardContent>
                {stage === "source" ? (
                  <form onSubmit={(event) => void saveSource(event)} className="grid gap-3 md:grid-cols-2">
                    <p className="text-sm text-muted-foreground md:col-span-2">{copy.sourceEvidenceHelp}</p>
                    <label className="text-sm font-medium">{copy.sourceTitle}<Input required maxLength={255} value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} placeholder={copy.sourceTitle} className="mt-1 font-normal" /></label>
                    <label className="text-sm font-medium">{copy.sourceLicense}<Input required maxLength={255} value={license} onChange={(event) => setLicense(event.target.value)} placeholder={copy.sourceLicense} className="mt-1 font-normal" /></label>
                    <label className="text-sm font-medium">{copy.allowedUse}<textarea required maxLength={4000} value={allowedUse} onChange={(event) => setAllowedUse(event.target.value)} placeholder={copy.allowedUse} rows={3} className="mt-1 block w-full rounded-xl border bg-background p-3 text-sm font-normal" /></label>
                    <label className="text-sm font-medium">{copy.consentScope}<textarea required maxLength={4000} value={consentScope} onChange={(event) => setConsentScope(event.target.value)} placeholder={copy.consentScope} rows={3} className="mt-1 block w-full rounded-xl border bg-background p-3 text-sm font-normal" /></label>
                    <label className="text-sm">{copy.consentStatus}<select value={consentStatus} onChange={(event) => setConsentStatus(event.target.value as "granted" | "not_applicable")} className="mt-1 block h-10 w-full rounded-xl border bg-background px-3"><option value="granted">{copy.granted}</option><option value="not_applicable">{copy.notApplicable}</option></select></label>
                    <label className="text-sm">{copy.permissionEvidence}<input required type="file" onChange={(event: ChangeEvent<HTMLInputElement>) => setPermissionFile(event.target.files?.[0] || null)} className="mt-1 block w-full text-xs" /></label>
                    <label className="text-sm">{copy.consentEvidence}<input required type="file" onChange={(event: ChangeEvent<HTMLInputElement>) => setConsentFile(event.target.files?.[0] || null)} className="mt-1 block w-full text-xs" /></label>
                    <div className="flex items-end"><Button type="submit" disabled={saving || !permissionFile || !consentFile}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{copy.saveSource}</Button></div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">{copy.archiveHelp} {copy.uploadResume}</p>
                    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed bg-muted/30 p-5 text-center">
                      <UploadCloud className="mb-2 h-7 w-7 text-primary" />
                      <span className="font-medium">{copy.archive}</span>
                      <input type="file" accept=".zip,application/zip,application/x-zip-compressed" className="mt-3 max-w-full text-xs" onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadArchive(file); }} />
                    </label>
                    {(saving || processing) && <div><div className="mb-1 flex justify-between text-xs"><span>{processing ? copy.processing : copy.uploadProgress}</span><span>{uploadPercent}%</span></div><progress aria-label={copy.uploadProgress} value={uploadPercent} max={100} className="h-2 w-full accent-primary" /></div>}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {selectedVersion && (
            <Card className="rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-base"><ShieldCheck className="h-4 w-4 text-primary" />{copy.validation}</CardTitle>
                <Badge variant="outline">{selectedVersion.validation_status}</Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-3 text-sm"><span>{selectedVersion.sample_count.toLocaleString()} {copy.samples}</span><span>{selectedVersion.source_count} {copy.sourceCount}</span><span>{copy.publication}: {statusLabel(selectedVersion.publication_status, copy)}</span></div>
                {selectedVersion.state === "draft" && stage === "list" && <Button variant="outline" onClick={() => setStage(sourceId ? "upload" : "source")}>{sourceId ? copy.continueUpload : copy.addSource}</Button>}
                {selectedVersion.findings.length > 0 && <div className="space-y-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3"><h3 className="font-semibold">{copy.findings}</h3>{selectedVersion.findings.map((finding) => <div key={finding.id} className="rounded-lg border bg-background/70 p-3"><p className="text-sm">{finding.description} <span className="text-muted-foreground">({finding.finding_code})</span></p>{selectedVersion.state === "draft" && <div className="mt-2 flex flex-col gap-2 sm:flex-row"><Input value={resolutionNote} onChange={(event) => setResolutionNote(event.target.value)} placeholder={copy.resolutionPlaceholder} maxLength={4000} /><Button size="sm" variant="outline" disabled={saving || !resolutionNote.trim()} onClick={() => void resolveFinding(finding.id)}>{copy.resolving}</Button></div>}</div>)}</div>}
                {selectedVersion.state === "draft" && selectedVersion.source_count > 0 && selectedVersion.sample_count > 0 && <Button variant="outline" disabled={saving} onClick={async () => { if (!token) return; setSaving(true); const result = await run(() => validateDatasetVersion(apiUrl, selectedVersion.id, token)); const detail = await run(() => getDatasetVersion(apiUrl, selectedVersion.id, token)); if (detail) setSelectedVersion(detail); if (result) setNotice(result.ready ? copy.ready : copy.blocked); setSaving(false); }}>{copy.validate}</Button>}
                {selectedVersion.peer_review_feedback && <div className="rounded-xl border p-4"><div className="flex items-center justify-between"><h3 className="font-semibold">{copy.reviewComplete}</h3><Badge variant="outline">{selectedVersion.peer_review_feedback.recommendation}</Badge></div><p className="mt-2 text-sm">{selectedVersion.peer_review_feedback.feedback}</p><p className="mt-2 text-xs text-muted-foreground">{copy.anonymous}</p></div>}
                {selectedVersion.peer_review_status === "pending" && <p className="rounded-xl bg-primary/5 p-3 text-sm">{copy.reviewPending}</p>}
                {selectedVersion.state === "review_pending" && selectedVersion.validation_status === "ready" && selectedVersion.peer_review_status !== "pending" && (
                  <div className="space-y-3 rounded-xl border p-4">
                    <label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmRights} onChange={(event) => setConfirmRights(event.target.checked)} />{copy.confirmRights}</label>
                    <label className="flex gap-2 text-sm"><input type="checkbox" checked={publishPublicly} onChange={(event) => setPublishPublicly(event.target.checked)} />{copy.publishOptIn}</label>
                    <Button disabled={!confirmRights || saving} onClick={() => void submitForReview()}>{copy.submitReview}</Button>
                  </div>
                )}
                {selectedVersion.publication_status === "published" && <Button variant="destructive" disabled={saving} onClick={async () => { if (!token) return; const result = await run(() => import("@/lib/datasets").then(({ withdrawDataset }) => withdrawDataset(apiUrl, selectedVersion.id, token))); if (result) { setNotice(result.message); await openVersion(selectedVersion.id); } }}>{copy.withdraw}</Button>}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {view === "reviews" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(260px,0.7fr)_minmax(0,1.3fr)]">
          <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0"><CardTitle className="text-base">{copy.reviewQueue}</CardTitle><Button variant="ghost" size="sm" onClick={() => void loadAssignments()}><RefreshCw className="h-4 w-4" /></Button></CardHeader>
            <CardContent className="space-y-2">
              {assignments.length === 0 && !loading && <p className="py-5 text-sm text-muted-foreground">{copy.noReviews}</p>}
              {assignments.map((assignment) => <div key={assignment.id} className="rounded-xl border p-3"><p className="font-medium">{assignment.title}</p><p className="mt-1 text-xs text-muted-foreground">{assignment.sample_count} {copy.samples} · {assignment.label_count} {copy.labelCount}</p><Button size="sm" className="mt-3" disabled={saving} onClick={() => void loadReview(assignment.id, true)}>{copy.claim}</Button></div>)}
            </CardContent>
          </Card>
          <Card className="rounded-2xl">
            <CardHeader><CardTitle className="text-base">{copy.reviewMaterials}</CardTitle></CardHeader>
            <CardContent>
              {!materials ? <p className="text-sm text-muted-foreground">{copy.anonymous}</p> : (
                <div className="space-y-4">
                  <p className="rounded-xl bg-muted p-3 text-sm">{materials.message}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {materials.samples.map((sample, index) => <div key={sample.preview_url} className="overflow-hidden rounded-xl border">
                      {sample.content_type?.startsWith("image/") ? <img src={sample.preview_url} alt={sample.label} className="aspect-video w-full bg-muted object-contain" onError={() => setNotice(copy.expiredPreview)} /> : sample.content_type?.startsWith("video/") ? <video src={sample.preview_url} controls preload="metadata" className="aspect-video w-full bg-black" onError={() => setNotice(copy.expiredPreview)} /> : <a href={sample.preview_url} target="_blank" rel="noreferrer" className="flex aspect-video items-center justify-center bg-muted text-sm text-primary">{copy.preview}</a>}
                      <div className="p-3 text-sm"><span className="font-medium">{sample.label}</span><span className="ml-2 text-xs text-muted-foreground">{sample.content_type} · {Math.round(sample.size_bytes / 1024)} {copy.kilobytes}</span></div>
                    </div>)}
                  </div>
                  <div className="flex items-center justify-between gap-3"><Button variant="outline" disabled={materials.page <= 1} onClick={() => void changeReviewPage(materials.page - 1)}>←</Button><span className="text-xs text-muted-foreground">{materials.page} {copy.of} {Math.max(1, Math.ceil(materials.total / materials.limit))}</span><Button variant="outline" disabled={materials.page * materials.limit >= materials.total} onClick={() => void changeReviewPage(materials.page + 1)}>→</Button></div>
                  <div className="space-y-2 rounded-xl border p-4"><h3 className="font-semibold">{copy.allowedUse}</h3>{materials.sources.map((source, index) => <p key={index} className="text-sm"><strong>{source.license}</strong> — {source.allowed_use}</p>)}</div>
                  <form onSubmit={(event) => void sendPeerFeedback(event)} className="space-y-3 rounded-xl border p-4">
                    <label className="block text-sm font-medium">{copy.recommendation}<select value={recommendation} onChange={(event) => setRecommendation(event.target.value as "approve" | "request_changes" | "reject")} className="mt-1 block h-10 w-full rounded-xl border bg-background px-3"><option value="approve">{copy.approveRecommendation}</option><option value="request_changes">{copy.requestChanges}</option><option value="reject">{copy.rejectRecommendation}</option></select></label>
                    <label className="block text-sm font-medium">{copy.feedback}<textarea required minLength={10} maxLength={4000} rows={4} value={feedback} onChange={(event) => setFeedback(event.target.value)} className="mt-1 w-full rounded-xl border bg-background p-3" /></label>
                    <Button type="submit" disabled={saving || feedback.trim().length < 10}>{saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{copy.submitFeedback}</Button>
                  </form>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {view === "mine" && myRequests.length > 0 && (
        <Card className="rounded-2xl"><CardHeader><CardTitle className="text-base">{copy.myRequests}</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-2">
          {myRequests.map((request) => <div key={request.id} className="rounded-xl border p-3"><div className="flex items-center justify-between"><p className="font-medium">{request.dataset_title}</p><Badge variant="outline">{statusLabel(request.status, copy)}</Badge></div><p className="mt-2 text-sm text-muted-foreground">{request.decision_reason || request.request_reason}</p>{request.status === "approved" && <div className="mt-3"><Button size="sm" variant="outline" onClick={() => void loadDownloads(request.dataset_version_id)}>{copy.download}</Button>{downloads[request.dataset_version_id]?.map((file) => <a key={file.download_url} href={file.download_url} className="mt-2 block text-sm text-primary underline" target="_blank" rel="noreferrer">{file.filename} · {file.expires_in_seconds / 60} min</a>)}</div>}</div>)}
        </CardContent></Card>
      )}
    </section>
  );
}
