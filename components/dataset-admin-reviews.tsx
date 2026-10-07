"use client";

import { useCallback, useEffect, useState } from "react";
import { ClipboardCheck, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { datasetCopy } from "@/lib/dataset-copy";
import { decideAdminDatasetReview, getAdminDatasetReviews, getPeerReviewAudit } from "@/lib/datasets";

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
      const response = await getAdminDatasetReviews(apiUrl, token);
      setItems(response.items);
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
  }, [token]);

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

  return (
    <Card className="rounded-2xl border-amber-500/20">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base"><ClipboardCheck className="h-4 w-4 text-amber-500" />{copy.adminQueue}</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => void load()} aria-label={copy.refreshing}><RefreshCw className="h-4 w-4" /></Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />{copy.loading}</p>}
        {error && <p role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
        {notice && <p role="status" className="rounded-lg bg-primary/5 p-3 text-sm">{notice}</p>}
        {!loading && !error && items.length === 0 && <p className="text-sm text-muted-foreground">{copy.noFinalReview}</p>}
        {items.map((item) => (
          <article key={item.id} className="space-y-3 rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="font-semibold">{item.title}</h3><p className="mt-1 text-xs text-muted-foreground">{item.sample_count} {copy.samples}</p></div>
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
  );
}
