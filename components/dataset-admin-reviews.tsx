"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Database, Globe, Lock, Loader2, RefreshCw, ShieldAlert, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { datasetCopy } from "@/lib/dataset-copy";
import {
  decideAdminDatasetReview,
  deleteDatasetVersion,
  getAdminDatasetReviews,
  getAdminDatasets,
  getPeerReviewAudit,
  publishDataset,
  withdrawDataset,
  type AdminDatasetItem,
} from "@/lib/datasets";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
type QueueItem = { id: string; title: string; sample_count: number; owner_user_id: string };

export interface DatasetAdminReviewsProps {
  token: string | undefined;
  onApproved?: (datasetId: string, title: string) => void;
}

export function DatasetAdminReviews({ token, onApproved }: DatasetAdminReviewsProps) {
  const { language } = useLanguage();
  const copy = datasetCopy[language];
  const [items, setItems] = useState<QueueItem[]>([]);
  const [allDatasets, setAllDatasets] = useState<AdminDatasetItem[]>([]);
  const [audits, setAudits] = useState<Record<string, { reviewer_name: string | null; recommendation: string; feedback: string }>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [response, datasetsResp] = await Promise.all([
        getAdminDatasetReviews(apiUrl, token),
        getAdminDatasets(apiUrl, token).catch(() => ({ items: [] as AdminDatasetItem[] })),
      ]);
      setItems(response.items);
      setAllDatasets(datasetsResp.items || []);
      const auditPairs = await Promise.all(response.items.map(async (item) => {
        try {
          return [item.id, await getPeerReviewAudit(apiUrl, item.id, token)] as const;
        } catch {
          return null;
        }
      }));
      setAudits(Object.fromEntries(auditPairs.filter((pair): pair is NonNullable<typeof pair> => pair !== null)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.retryDataset);
    } finally {
      setLoading(false);
    }
  }, [token, copy.retryDataset]);

  useEffect(() => { void load(); }, [load]);

  const decide = async (item: QueueItem, action: "approve" | "request_changes" | "reject") => {
    const reason = reasons[item.id]?.trim() || "";
    if (action !== "approve" && reason.length < 1) {
      setError(copy.reasonRequired);
      return;
    }
    if (!token) return;
    setBusyId(item.id);
    setError("");
    try {
      await decideAdminDatasetReview(apiUrl, item.id, { action, reason: reason || undefined }, token);
      setNotice(copy.decisionSaved);
      if (action === "approve") {
        onApproved?.(item.id, item.title);
      }
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.failedAccessRequest);
    } finally {
      setBusyId("");
    }
  };

  const handleToggleDatasetPublic = async (ds: AdminDatasetItem) => {
    if (!token) return;
    setBusyId(ds.id);
    setError("");
    try {
      const res = ds.is_published
        ? await withdrawDataset(apiUrl, ds.id, token)
        : await publishDataset(apiUrl, ds.id, token);
      setNotice(res.message);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to update dataset visibility");
    } finally {
      setBusyId("");
    }
  };

  const handleDeleteDataset = async (ds: AdminDatasetItem) => {
    if (!token) return;
    setBusyId(ds.id);
    setError("");
    try {
      const res = await deleteDatasetVersion(apiUrl, ds.id, token);
      setNotice(res.message);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to delete dataset");
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="space-y-6">
      {/* All Uploaded Research Datasets (No Admin Approval Needed, Admin Can Delete or Toggle Visibility) */}
      <Card className="rounded-2xl border-amber-500/20">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Database className="h-4 w-4 text-amber-500" />
              <span>
                {language === "kh"
                  ? "ការគ្រប់គ្រងសំណុំទិន្នន័យស្រាវជ្រាវទាំងអស់"
                  : "All Uploaded Research Datasets"}
              </span>
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              {language === "kh"
                ? "អ្នកស្រាវជ្រាវអាចដាក់សំណុំទិន្នន័យជាសាធារណៈដោយមិនចាំបាច់រង់ចាំការអនុម័តពី Admin ទេ។ Admin អាចគ្រប់គ្រង ឬលុបសំណុំទិន្នន័យណាមួយនៅទីនេះ។"
                : "Researchers can publish datasets directly without waiting for admin approval. Administrators can inspect, change visibility, or delete any dataset here."}
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void load()} aria-label={copy.refreshing}>
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading && (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              {copy.loading}
            </p>
          )}
          {error && <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
          {notice && <p role="status" className="rounded-lg bg-primary/5 p-3 text-sm">{notice}</p>}
          {!loading && allDatasets.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {language === "kh" ? "មិនទាន់មានសំណុំទិន្នន័យត្រូវបានបង្ហោះនៅឡើយទេ។" : "No datasets uploaded yet."}
            </p>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {allDatasets.map((ds) => (
              <div
                key={ds.id}
                className="flex flex-col justify-between rounded-xl border bg-background/60 p-4 space-y-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">{ds.title}</h4>
                      <p className="text-[11px] text-muted-foreground">
                        {copy.ownerLabel}: <span className="font-medium text-foreground">{ds.owner_name}</span>{" "}
                        <span className="font-mono text-[10px]">({ds.id.slice(0, 8)})</span>
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-[10px] gap-1 ${
                        ds.is_published
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "border-slate-400/40 text-muted-foreground"
                      }`}
                    >
                      {ds.is_published ? <Globe className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      <span>{ds.is_published ? "Public" : "Private"}</span>
                    </Badge>
                  </div>
                  {ds.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{ds.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground pt-1">
                    <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">
                      {ds.sample_count} {copy.samples}
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">
                      {ds.label_count} {copy.labelCount}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === ds.id}
                    onClick={() => void handleToggleDatasetPublic(ds)}
                    className="h-8 text-xs gap-1.5 cursor-pointer"
                  >
                    <Globe className="h-3.5 w-3.5 text-sky-500" />
                    <span>
                      {ds.is_published
                        ? language === "kh"
                          ? "ដាក់ជាឯកជន"
                          : "Make Private"
                        : language === "kh"
                        ? "ដាក់ជាសាធារណៈ"
                        : "Make Public"}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busyId === ds.id}
                    onClick={() => void handleDeleteDataset(ds)}
                    className="h-8 text-xs gap-1.5 cursor-pointer"
                  >
                    {busyId === ds.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>{language === "kh" ? "លុបសំណុំទិន្នន័យ" : "Delete Dataset"}</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {items.length > 0 && (
        <Card className="rounded-2xl border-amber-500/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardCheck className="h-4 w-4 text-amber-500" />
              {copy.adminQueue}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {items.map((item) => (
              <article key={item.id} className="space-y-3 rounded-xl border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{item.title}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">{item.sample_count} {copy.samples}</p>
                  </div>
                  <Badge variant="outline">{copy.reviewDecision}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{copy.ownerLabel}: <span className="font-mono">{item.owner_user_id}</span></p>
                {audits[item.id] && <div className="rounded-lg bg-muted/60 p-3 text-sm"><p className="font-medium">{copy.auditReviewer}: {audits[item.id].reviewer_name || "—"}</p><p className="mt-1">{audits[item.id].recommendation}</p><p className="mt-1 text-muted-foreground">{audits[item.id].feedback}</p></div>}
                {!audits[item.id] && <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldAlert className="h-4 w-4" />{copy.anonymous}</p>}
                <label className="block text-sm">{copy.reviewReason}<textarea value={reasons[item.id] || ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} rows={2} maxLength={4000} className="mt-1 w-full rounded-xl border bg-background p-3 text-sm" /></label>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" disabled={busyId === item.id} onClick={() => void decide(item, "approve")}>{busyId === item.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{copy.finalApprove}</Button>
                  <Button size="sm" variant="outline" disabled={busyId === item.id || !reasons[item.id]?.trim()} onClick={() => void decide(item, "request_changes")}>{copy.requestChanges}</Button>
                  <Button size="sm" variant="destructive" disabled={busyId === item.id || !reasons[item.id]?.trim()} onClick={() => void decide(item, "reject")}>{copy.reject}</Button>
                </div>
              </article>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
