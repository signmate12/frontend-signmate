"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Database, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { datasetCopy } from "@/lib/dataset-copy";
import { getPublicDatasets, requestDatasetAccess, type PublicDataset } from "@/lib/datasets";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function DatasetCatalog() {
  const { language } = useLanguage();
  const copy = datasetCopy[language];
  const { token, user, profile } = useAuth();
  const roles = useMemo(() => {
    const collected = [
      ...(Array.isArray(profile?.roles) ? profile.roles : []),
      ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
      ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
      ...(profile?.primaryRole ? [profile.primaryRole] : []),
    ];
    return Array.from(new Set(collected.map((r) => String(r).trim().toLowerCase())));
  }, [profile, user]);
  const isResearcher = roles.includes("researcher") || roles.includes("admin");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<PublicDataset[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async (currentPage = 1) => {
    setLoading(true);
    setError("");
    try {
      const response = await getPublicDatasets(apiUrl, { query, page: currentPage, limit: 12 });
      setItems(response.items);
      setTotal(response.total);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : copy.retryDataset);
    } finally {
      setLoading(false);
    }
  }, [copy.retryDataset, query]);

  useEffect(() => {
    setPage(1);
    void load(1);
  }, [query, load]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const pendingRequest = new URLSearchParams(window.location.search).get("request");
      if (pendingRequest) setSelected(pendingRequest);
    }
  }, []);

  const submitRequest = async () => {
    if (!selected || !token || !isResearcher || reason.trim().length < 10) return;
    setSubmitting(true);
    setNotice("");
    try {
      const response = await requestDatasetAccess(apiUrl, selected, reason.trim(), token);
      setNotice(response.message || copy.requestSent);
      setSelected(null);
      setReason("");
      window.history.replaceState({}, "", "/datasets");
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : copy.failedAccessRequest);
    } finally {
      setSubmitting(false);
    }
  };

  const maxPage = Math.max(1, Math.ceil(total / 12));
  const loginHref = (versionId: string) => "/login?redirect=" + encodeURIComponent("/datasets?request=" + versionId);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background">
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1 text-xs font-medium text-primary">
          <ShieldCheck className="h-3.5 w-3.5" />
          {copy.ownerDecision}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{copy.catalog}</h1>
        <p className="mt-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed">{copy.catalogIntro}</p>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">
        <label className="relative block w-full max-w-xl">
          <span className="sr-only">{copy.search}</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={copy.searchPlaceholder} className="h-11 rounded-xl border-border bg-card pl-10 pr-16" />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
            >
              {language === "kh" ? "សម្អាត" : "Clear"}
            </button>
          )}
        </label>
      </div>

      {notice && <p role="status" className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">{notice}</p>}
      {error && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <span>{error}</span>
          <Button variant="outline" onClick={() => void load(page)}>{copy.retry}</Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((item) => <div key={item} className="h-48 animate-pulse rounded-2xl bg-muted" />)}</div>
      ) : items.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex min-h-48 flex-col items-center justify-center text-center">
            <Database className="mb-3 h-8 w-8 text-muted-foreground" />
            <p className="font-medium">{copy.noResults}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((dataset) => (
            <Card key={dataset.id} className="rounded-2xl border-border bg-card shadow-2xs transition-all hover:border-primary/35 hover:shadow-sm">
              <CardContent className="flex h-full flex-col p-5">
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/datasets/${dataset.id}`} className="hover:text-primary transition-colors">
                      <h2 className="text-lg font-semibold">{dataset.title}</h2>
                    </Link>
                    <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">{dataset.sample_count.toLocaleString()} {copy.samples}</span>
                  </div>
                  {dataset.description && <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{dataset.description}</p>}
                  <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-xs text-muted-foreground">{copy.contributor}</dt><dd className="mt-0.5">{dataset.contributor}</dd></div>
                    <div><dt className="text-xs text-muted-foreground">{copy.license}</dt><dd className="mt-0.5">{dataset.licenses || "—"}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">{copy.permittedUse}</dt><dd className="mt-0.5">{dataset.allowed_uses || "—"}</dd></div>
                  </dl>
                </div>
                <div className="mt-5 border-t pt-4 space-y-2">
                  <Button asChild variant="outline" className="w-full rounded-xl text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10">
                    <Link href={`/datasets/${dataset.id}`}>
                      <span>{language === "kh" ? "មើលគំរូ និងទាញយក" : "Explore Samples & Download"}</span>
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {!token ? (
                    <Button asChild className="w-full rounded-xl"><Link href={loginHref(dataset.id)}>{copy.signInToRequest}<ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
                  ) : !isResearcher ? (
                    <p className="text-sm text-muted-foreground text-center">{copy.researcherOnly}</p>
                  ) : (
                    <Button variant="ghost" className="w-full rounded-xl text-xs" onClick={() => { setSelected(dataset.id); setNotice(""); }}>{copy.requestAccess}</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {maxPage > 1 && (
        <nav aria-label={copy.catalog} className="mt-7 flex items-center justify-center gap-3">
          <Button variant="outline" disabled={page <= 1 || loading} onClick={() => { const next = page - 1; setPage(next); void load(next); }}>{copy.pageOf} {page - 1}</Button>
          <span className="text-sm text-muted-foreground">{page} {copy.of} {maxPage}</span>
          <Button variant="outline" disabled={page >= maxPage || loading} onClick={() => { const next = page + 1; setPage(next); void load(next); }}>{copy.loadMore}</Button>
        </nav>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="access-request-title" className="w-full max-w-lg rounded-2xl border bg-background p-5 shadow-xl sm:p-6">
            <h2 id="access-request-title" className="text-xl font-semibold">{copy.requestAccess}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{copy.ownerDecision}</p>
            <label className="mt-5 block text-sm font-medium" htmlFor="access-reason">{copy.requestReason}</label>
            <textarea id="access-reason" value={reason} onChange={(event) => setReason(event.target.value)} minLength={10} maxLength={2000} rows={4} className="mt-2 w-full rounded-xl border bg-background p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => setSelected(null)}>{copy.cancel}</Button>
              {token ? (
                <Button disabled={!isResearcher || reason.trim().length < 10 || submitting} onClick={() => void submitRequest()}>{submitting ? copy.loading : copy.sendRequest}</Button>
              ) : (
                <Button asChild><Link href={loginHref(selected)}>{copy.signInToRequest}</Link></Button>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
    </div>
  );
}
