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

export function DatasetAdminReviews({ token }: { token: string | undefined }) {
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
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.failedAccessRequest);
    } finally {
      setBusyId("");
    }
  };

  return (
    <Card className="rounded-3xl border-amber-500/20 shadow-xs">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 p-6 pb-4">
        <CardTitle className="flex items-center gap-2.5 text-xl sm:text-2xl font-bold"><ClipboardCheck className="h-6 w-6 text-amber-500" />{copy.adminQueue}</CardTitle>
        <Button variant="ghost" size="sm" onClick={() => void load()} aria-label={copy.refreshing} className="h-10 w-10 rounded-full cursor-pointer"><RefreshCw className="h-5 w-5" /></Button>
      </CardHeader>
      <CardContent className="space-y-5 p-6 pt-0">
        {loading && <p className="flex items-center gap-2 text-base text-muted-foreground font-medium"><Loader2 className="h-5 w-5 animate-spin" />{copy.loading}</p>}
        {error && <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-base font-semibold text-destructive">{error}</p>}
        {notice && <p role="status" className="rounded-xl bg-primary/10 p-4 text-base font-semibold">{notice}</p>}
        {!loading && !error && items.length === 0 && <p className="text-base text-muted-foreground py-6 text-center">{copy.noFinalReview}</p>}
        {items.map((item) => (
          <article key={item.id} className="space-y-4 rounded-2xl border p-5 sm:p-6 bg-slate-50/50 dark:bg-slate-900/40">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{item.title}</h3><p className="mt-1 text-sm sm:text-base text-muted-foreground font-medium">{item.sample_count} {copy.samples}</p></div>
              <Badge variant="outline" className="text-sm font-bold px-3 py-1">{copy.reviewDecision}</Badge>
            </div>
            <p className="text-sm text-muted-foreground font-medium">{copy.ownerLabel}: <span className="font-mono font-semibold">{item.owner_user_id}</span></p>
            {audits[item.id] && <div className="rounded-xl bg-muted/60 p-4 text-base space-y-1.5"><p className="font-bold">{copy.auditReviewer}: {audits[item.id].reviewer_name || "—"}</p><p className="font-medium">{audits[item.id].recommendation}</p><p className="text-muted-foreground">{audits[item.id].feedback}</p></div>}
            {!audits[item.id] && <p className="flex items-center gap-2 text-sm text-muted-foreground font-medium"><ShieldAlert className="h-4.5 w-4.5" />{copy.anonymous}</p>}
            <label className="block text-base font-bold space-y-1.5">{copy.reviewReason}<textarea value={reasons[item.id] || ""} onChange={(event) => setReasons((current) => ({ ...current, [item.id]: event.target.value }))} rows={2} maxLength={4000} className="w-full rounded-xl border bg-background p-3.5 text-base font-normal mt-1" /></label>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button size="sm" disabled={busyId === item.id} onClick={() => void decide(item, "approve")} className="h-11 px-5 text-sm sm:text-base font-bold rounded-xl cursor-pointer">{busyId === item.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}{copy.finalApprove}</Button>
              <Button size="sm" variant="outline" disabled={busyId === item.id || !reasons[item.id]?.trim()} onClick={() => void decide(item, "request_changes")} className="h-11 px-5 text-sm sm:text-base font-bold rounded-xl cursor-pointer">{copy.requestChanges}</Button>
              <Button size="sm" variant="destructive" disabled={busyId === item.id || !reasons[item.id]?.trim()} onClick={() => void decide(item, "reject")} className="h-11 px-5 text-sm sm:text-base font-bold rounded-xl cursor-pointer">{copy.reject}</Button>
            </div>
          </article>
        ))}
      </CardContent>
    </Card>
  );
}
