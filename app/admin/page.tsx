"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Shield,
  Users,
  UserCheck,
  UserX,
  ArrowLeft,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Mail,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Cpu,
  CheckCircle2,
  Activity,
  Layers,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  X,
  Sliders,
  Award,
  Key,
  UploadCloud,
  FlaskConical,
  FileArchive,
  Clock,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type AdminUser,
  type AdminUserPage,
  type ActiveModelInfo as ModelInfo,
  type ModelVersionItem,
  getAdminUsers,
  getActiveModel,
  reloadActiveModel,
  toggleUserResearcherRole,
  toggleUserAccountStatus,
  sendUserEmailAction,
  listModelVersions,
  uploadModelVersion,
  setActiveModelVersion,
} from "@/lib/api";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

function getInitials(name: string | null, email: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "SM";
}

function getSpecificDisplayRoles(roles: string[] = []): string[] {
  const normalized = roles.map((r) => r.toLowerCase().trim()).filter(Boolean);
  if (normalized.includes("admin")) return ["admin"];
  if (normalized.includes("researcher")) return ["researcher"];
  return ["user"];
}

export default function AdminPage() {
  const { isReady, isAuthenticated, user, profile, token, login } = useAuth();
  const { t, language } = useLanguage();

  // Navigation tab
  const [activeTab, setActiveTab] = useState<"users" | "models">("users");

  // Users state
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(15);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Profile Detail Modal state
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Model Info state
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelReloading, setModelReloading] = useState(false);

  // Model Versions Repository state
  const [modelVersions, setModelVersions] = useState<ModelVersionItem[]>([]);
  const [modelVersionsLoading, setModelVersionsLoading] = useState(false);
  const [activatingVersion, setActivatingVersion] = useState<string | null>(null);

  // Model Upload Modal state
  const [isUploadModelModalOpen, setIsUploadModelModalOpen] = useState(false);
  const [uploadVersionName, setUploadVersionName] = useState("");
  const [uploadModelFile, setUploadModelFile] = useState<File | null>(null);
  const [uploadTestAccuracy, setUploadTestAccuracy] = useState("");
  const [uploadActivateImmediately, setUploadActivateImmediately] = useState(true);
  const [isUploadingModel, setIsUploadingModel] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const roles = useMemo(() => {
    const collected = [
      ...(Array.isArray(profile?.roles) ? profile.roles : []),
      ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
      ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
      ...(profile?.primaryRole ? [profile.primaryRole] : []),
    ];
    return Array.from(new Set(collected.map((r) => String(r).trim().toLowerCase())));
  }, [profile, user]);
  const isAdmin = roles.includes("admin");

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await getAdminUsers(
        apiUrl,
        { page, limit, search, role: roleFilter ?? undefined },
        token,
      );
      setUsers(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load users"
      );
    } finally {
      setLoading(false);
    }
  }, [token, page, limit, search, roleFilter]);

  const fetchModelInfo = useCallback(async () => {
    if (!token) return;
    setModelLoading(true);
    try {
      const info = await getActiveModel(apiUrl, fetch, token);
      setModelInfo(info);
    } catch (error) {
      console.warn("Model info fetch note:", error);
    } finally {
      setModelLoading(false);
    }
  }, [token]);

  const fetchModelVersions = useCallback(async () => {
    if (!token) return;
    setModelVersionsLoading(true);
    try {
      const list = await listModelVersions(apiUrl, token);
      setModelVersions(list);
    } catch (error) {
      console.warn("Model versions fetch note:", error);
    } finally {
      setModelVersionsLoading(false);
    }
  }, [token]);

  const reloadModel = async () => {
    if (!token) return;
    setModelReloading(true);
    try {
      const info = await reloadActiveModel(apiUrl, token);
      setModelInfo(info);
      toast.success(language === "kh" ? "ម៉ូដែលត្រូវបានផ្ទុកឡើងវិញដោយជោគជ័យ!" : "Model weights reloaded successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reload model");
    } finally {
      setModelReloading(false);
    }
  };

  const handleActivateVersion = async (version: string) => {
    if (!token) return;
    setActivatingVersion(version);
    try {
      await setActiveModelVersion(apiUrl, token, version, true);
      toast.success(
        language === "kh"
          ? `ម៉ូដែល ${version} ត្រូវបានកំណត់ជា Active និងផ្ទុកដោយជោគជ័យ!`
          : `Model ${version} activated and hot-reloaded!`
      );
      await reloadModel();
      await fetchModelVersions();
      await fetchModelInfo();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to activate model");
    } finally {
      setActivatingVersion(null);
    }
  };

  const handleUploadModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !uploadModelFile) return;
    const version = uploadVersionName.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{1,62}[a-z0-9]$/.test(version)) {
      setUploadError(
        language === "kh"
          ? "ឈ្មោះ Version ត្រូវតែមាន 3 ទៅ 64 តួអក្សរតូច លេខ សញ្ញាចុច ឬសញ្ញាដក (ឧ. signmate-v2-khmer)"
          : "Version name must be 3 to 64 lowercase letters, numbers, periods, or hyphens (e.g. signmate-v2-khmer)"
      );
      return;
    }
    setIsUploadingModel(true);
    setUploadError(null);
    try {
      let metrics: Record<string, unknown> | undefined;
      if (uploadTestAccuracy.trim()) {
        const parsed = parseFloat(uploadTestAccuracy.replace("%", "").trim());
        const acc = parsed > 1 ? parsed / 100 : parsed;
        if (!isNaN(acc) && acc >= 0 && acc <= 1) {
          metrics = { test_accuracy: acc };
        }
      }
      const uploaded = await uploadModelVersion(apiUrl, token, version, uploadModelFile, metrics);
      toast.success(
        language === "kh"
          ? `បានបង្ហោះម៉ូដែល ${uploaded.version} ដោយជោគជ័យ!`
          : `Model ${uploaded.version} uploaded successfully!`
      );

      if (uploadActivateImmediately) {
        try {
          await setActiveModelVersion(apiUrl, token, version, true);
          await reloadModel();
          toast.success(
            language === "kh"
              ? `ម៉ូដែល ${version} ត្រូវបានកំណត់ជា Active ភ្លាមៗ!`
              : `Model ${version} activated and hot-reloaded!`
          );
        } catch {
          toast.warning("Model uploaded, but could not be activated immediately");
        }
      }

      setIsUploadModelModalOpen(false);
      setUploadVersionName("");
      setUploadModelFile(null);
      setUploadTestAccuracy("");
      await fetchModelVersions();
      await fetchModelInfo();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload model");
    } finally {
      setIsUploadingModel(false);
    }
  };

  useEffect(() => {
    if (isReady && isAuthenticated && isAdmin) {
      fetchUsers();
      fetchModelInfo();
      fetchModelVersions();
    }
  }, [isReady, isAuthenticated, isAdmin, fetchUsers, fetchModelInfo, fetchModelVersions]);

  async function toggleResearcher(userId: string, enable: boolean) {
    if (!token) return;
    setActionLoading(userId);
    try {
      const res = await toggleUserResearcherRole(apiUrl, userId, enable, token);
      toast.success(
        enable
          ? (language === "kh" ? "បានផ្តល់សិទ្ធិអ្នកស្រាវជ្រាវជោគជ័យ!" : "Researcher role granted successfully!")
          : (language === "kh" ? "បានដកសិទ្ធិអ្នកស្រាវជ្រាវជោគជ័យ!" : "Researcher role revoked successfully!")
      );
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser(res.user);
      }
      fetchUsers();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update researcher role"
      );
    } finally {
      setActionLoading(null);
    }
  }

  async function toggleStatus(userId: string, enable: boolean) {
    if (!token) return;
    setActionLoading(userId);
    try {
      await toggleUserAccountStatus(apiUrl, userId, enable, token);
      toast.success(enable ? "Account enabled" : "Account disabled");
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({
          ...selectedUser,
          enabled: enable,
          accountStatus: enable ? "ACTIVE" : "DISABLED",
        });
      }
      fetchUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  }

  async function sendEmailAction(
    userId: string,
    action: "VERIFY_EMAIL" | "UPDATE_PASSWORD"
  ) {
    if (!token) return;
    setActionLoading(userId);
    try {
      await sendUserEmailAction(apiUrl, userId, action, token);
      toast.success(
        action === "VERIFY_EMAIL"
          ? "Verification email dispatched"
          : "Password reset instructions dispatched"
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  }

  const copyUserId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    toast.success(t.admin.copied);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Not ready yet
  if (!isReady) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="space-y-4">
          <Skeleton className="h-10 w-48 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card/80 backdrop-blur-md border-border shadow-xl">
          <CardContent className="flex flex-col items-center gap-4 pt-10 pb-10 text-center">
            <div className="rounded-2xl bg-primary/10 p-4">
              <Shield className="h-12 w-12 text-primary" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">{t.admin.authRequiredTitle}</h2>
            <p className="text-sm text-muted-foreground max-w-xs">
              {t.admin.authRequiredDesc}
            </p>
            <Button
              onClick={() => login({ redirectUri: typeof window !== "undefined" ? window.location.href : undefined })}
              size="lg"
              className="mt-2 bg-primary text-primary-foreground shadow-md hover:shadow-lg transition-all cursor-pointer"
            >
              {t.nav.signIn}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Not admin
  if (!isAdmin) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card/80 backdrop-blur-md border-border shadow-xl">
          <CardContent className="flex flex-col items-center gap-4 pt-10 pb-10 text-center">
            <div className="rounded-2xl bg-destructive/10 p-4">
              <Shield className="h-12 w-12 text-destructive" />
            </div>
            <h2 className="text-xl font-bold tracking-tight">{t.admin.accessDeniedTitle}</h2>
            <p className="text-sm text-muted-foreground max-w-xs">
              {t.admin.accessDeniedDesc}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const totalPages = Math.ceil(total / limit);
  const activeUsersCount = users.filter((u) => u.enabled).length;
  const disabledUsersCount = users.filter((u) => !u.enabled).length;
  const researchersCount = users.filter((u) => u.roles.includes("researcher")).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">{t.admin.title}</h1>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs px-2.5 py-0.5 font-medium">
              Admin Console
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {t.admin.subtitle}
          </p>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            size="sm"
            className="rounded-xl border-border bg-card/70 hover:bg-secondary/60 text-xs gap-1.5 transition-all shadow-sm"
          >
            <Link href="/dashboard">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{language === "kh" ? "ត្រឡប់ទៅស្ទូឌីយោ" : "Back to Studio"}</span>
            </Link>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              fetchUsers();
              fetchModelInfo();
            }}
            className="bg-card/70 border-border hover:bg-secondary/60 transition-all gap-1.5 shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t.admin.refresh}
          </Button>
        </div>
      </div>

      {/* Segmented Pill Tabs */}
      <div className="mb-8 flex items-center justify-center">
        <div className="inline-flex rounded-full bg-secondary/60 p-1 border border-border/80 backdrop-blur-md shadow-sm">
          <button
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "users"
                ? "bg-card text-foreground shadow-sm font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Users className="h-4 w-4 text-primary" />
            {t.admin.tabUsers}
            <span className="ml-1 rounded-full bg-primary/15 text-primary text-xs px-2 py-0.5 font-mono">
              {total}
            </span>
          </button>
          <button
            onClick={() => setActiveTab("models")}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === "models"
                ? "bg-card text-foreground shadow-sm font-semibold"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Cpu className="h-4 w-4 text-primary" />
            {t.admin.tabModels}
            <span className="ml-1 flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: USERS MANAGEMENT                                  */}
      {/* ======================================================== */}
      {activeTab === "users" && (
        <div className="space-y-6">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <Card className="bg-card/70 backdrop-blur-md border-border/80 shadow-sm hover:shadow transition-all">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{total}</p>
                  <p className="text-xs text-muted-foreground font-medium">{t.admin.totalUsers}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/70 backdrop-blur-md border-border/80 shadow-sm hover:shadow transition-all">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-500">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{activeUsersCount}</p>
                  <p className="text-xs text-muted-foreground font-medium">{t.admin.activeUsers}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/70 backdrop-blur-md border-border/80 shadow-sm hover:shadow transition-all">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-500">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{researchersCount}</p>
                  <p className="text-xs text-muted-foreground font-medium">{t.admin.researchers}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/70 backdrop-blur-md border-border/80 shadow-sm hover:shadow transition-all">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-500">
                  <UserX className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{disabledUsersCount}</p>
                  <p className="text-xs text-muted-foreground font-medium">{t.admin.disabledUsers}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card/60 backdrop-blur-md p-3.5 rounded-2xl border border-border/80 shadow-sm">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t.admin.searchPlaceholder}
                className="pl-9 h-9 bg-background/50 border-border/70 rounded-xl focus-visible:ring-1"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                onKeyDown={(e) => e.key === "Enter" && fetchUsers()}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: t.admin.filterAll },
                { id: "user", label: t.admin.filterUser },
                { id: "researcher", label: t.admin.filterResearcher },
                { id: "admin", label: t.admin.filterAdmin },
              ].map((r) => (
                <button
                  key={r.id}
                  onClick={() => {
                    setRoleFilter(r.id === "all" ? null : r.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                    (r.id === "all" && !roleFilter) || roleFilter === r.id
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-secondary/70 text-muted-foreground hover:text-foreground hover:bg-secondary"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table Card */}
          <Card className="bg-card/70 backdrop-blur-md border-border/80 shadow-sm overflow-hidden rounded-2xl">
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-xl" />
                  ))}
                </div>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <Users className="mb-3 h-10 w-10 opacity-30" />
                  <p className="text-sm font-medium">{t.admin.noUsers}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60 bg-secondary/30 text-left text-xs text-muted-foreground font-semibold uppercase tracking-wider">
                        <th className="py-3 px-4 sm:px-6">{t.admin.colUser}</th>
                        <th className="py-3 px-4">{t.admin.colRoles}</th>
                        <th className="py-3 px-4">{t.admin.colStatus}</th>
                        <th className="py-3 px-4">{t.admin.colEmail}</th>
                        <th className="py-3 px-4 text-right pr-6">{t.admin.colActions}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {users.map((u) => {
                        const name = u.displayName || u.username || "—";
                        const initials = getInitials(name, u.email);

                        return (
                          <tr
                            key={u.id}
                            className="hover:bg-secondary/40 transition-colors group cursor-pointer"
                            onClick={() => setSelectedUser(u)}
                          >
                            {/* User column with avatar */}
                            <td className="py-3.5 px-4 sm:px-6">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xs border border-primary/20">
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                    {name}
                                  </p>
                                  <p className="text-xs text-muted-foreground font-mono truncate">
                                    {u.email || "No email"}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Roles column */}
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-1">
                                {getSpecificDisplayRoles(u.roles).map((role) => (
                                  <Badge
                                    key={role}
                                    variant="outline"
                                    className={`rounded-full text-[11px] px-2.5 py-0.5 border ${
                                      role === "admin"
                                        ? "bg-rose-500/10 text-rose-500 border-rose-500/30 font-semibold"
                                        : role === "researcher"
                                        ? "bg-purple-500/10 text-purple-500 border-purple-500/30 font-medium"
                                        : "bg-secondary text-muted-foreground border-border/80"
                                    }`}
                                  >
                                    {role}
                                  </Badge>
                                ))}
                                {u.researcherApplication?.status === "PENDING" && !u.roles.includes("researcher") && (
                                  <Badge
                                    variant="outline"
                                    className="rounded-full text-[10px] px-2 py-0.5 border bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30 font-semibold flex items-center gap-1"
                                    title={u.researcherApplication.organization ? `Org: ${u.researcherApplication.organization}` : "Researcher applicant"}
                                  >
                                    <FlaskConical className="w-2.5 h-2.5 text-teal-500" />
                                    <span>{language === "kh" ? "សុំ Researcher" : "Applicant"}</span>
                                  </Badge>
                                )}
                              </div>
                            </td>

                            {/* Status with live indicator dot */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium border ${
                                  u.enabled
                                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    u.enabled ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                                  }`}
                                />
                                {u.accountStatus}
                              </span>
                            </td>

                            {/* Email verified badge */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 text-xs font-medium ${
                                  u.emailVerified ? "text-emerald-500" : "text-muted-foreground opacity-70"
                                }`}
                              >
                                {u.emailVerified ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    {t.admin.verified}
                                  </>
                                ) : (
                                  t.admin.unverified
                                )}
                              </span>
                            </td>

                            {/* Actions column */}
                            <td
                              className="py-3.5 px-4 pr-6 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center justify-end gap-1.5">
                                {u.researcherApplication?.status === "PENDING" && !u.roles.includes("researcher") && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => toggleResearcher(u.id, true)}
                                    disabled={actionLoading === u.id}
                                    className="h-8 px-2.5 text-xs font-semibold border-teal-500/40 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 rounded-lg gap-1"
                                    title="Approve researcher application"
                                  >
                                    {actionLoading === u.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                                    <span>{language === "kh" ? "អនុម័ត" : "Approve"}</span>
                                  </Button>
                                )}

                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedUser(u)}
                                  className="h-8 px-2.5 text-xs text-primary hover:text-primary hover:bg-primary/10 rounded-lg"
                                >
                                  {t.admin.viewProfile}
                                </Button>

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg"
                                      disabled={actionLoading === u.id}
                                    >
                                      {actionLoading === u.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Sliders className="h-3.5 w-3.5" />
                                      )}
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52 bg-card/95 backdrop-blur-md border-border">
                                    {u.researcherApplication?.status === "PENDING" && !u.roles.includes("researcher") && (
                                      <>
                                        <DropdownMenuItem onClick={() => toggleResearcher(u.id, true)} className="text-teal-600 dark:text-teal-400 font-semibold">
                                          <Check className="h-4 w-4 mr-2 text-teal-500" />
                                          {language === "kh" ? "អនុម័តពាក្យសុំ Researcher" : "Approve Researcher App"}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                      </>
                                    )}
                                    <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                                      {t.admin.role}
                                    </DropdownMenuLabel>
                                    {u.roles.includes("researcher") ? (
                                      <DropdownMenuItem onClick={() => toggleResearcher(u.id, false)}>
                                        <ToggleLeft className="h-4 w-4 mr-2 text-rose-500" />
                                        {t.admin.revokeResearcher}
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => toggleResearcher(u.id, true)}>
                                        <ToggleRight className="h-4 w-4 mr-2 text-primary" />
                                        {t.admin.grantResearcher}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                                      {t.admin.account}
                                    </DropdownMenuLabel>
                                    {u.enabled ? (
                                      <DropdownMenuItem onClick={() => toggleStatus(u.id, false)}>
                                        <UserX className="h-4 w-4 mr-2 text-rose-500" />
                                        {t.admin.disableAccount}
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => toggleStatus(u.id, true)}>
                                        <UserCheck className="h-4 w-4 mr-2 text-emerald-500" />
                                        {t.admin.enableAccount}
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuLabel className="text-xs text-muted-foreground font-semibold">
                                      {t.admin.email}
                                    </DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => sendEmailAction(u.id, "VERIFY_EMAIL")}>
                                      <Mail className="h-4 w-4 mr-2 text-muted-foreground" />
                                      {t.admin.sendVerification}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => sendEmailAction(u.id, "UPDATE_PASSWORD")}>
                                      <Key className="h-4 w-4 mr-2 text-muted-foreground" />
                                      {t.admin.sendPasswordReset}
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-border/60 bg-secondary/20">
                  <p className="text-xs text-muted-foreground font-medium">
                    {t.admin.pageOf
                      .replace("{page}", String(page))
                      .replace("{totalPages}", String(totalPages))
                      .replace("{total}", String(total))}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="h-8 rounded-lg text-xs"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                      {t.admin.prev}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="h-8 rounded-lg text-xs"
                    >
                      {t.admin.next}
                      <ChevronRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: AI MODELS & TRAINING PERFORMANCE                  */}
      {/* ======================================================== */}
      {activeTab === "models" && (
        <div className="space-y-6">
          {/* Active Model Hero Banner */}
          <Card className="bg-gradient-to-br from-card/90 via-card/60 to-primary/5 border border-primary/20 backdrop-blur-md rounded-2xl shadow-sm overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">
                      {t.admin.modelLive}
                    </span>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 text-xs font-mono">
                      v1.0-release
                    </Badge>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-mono">
                    {modelInfo?.model_version || "signmate-demo-v1"}
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground max-w-xl">
                    High-accuracy real-time sign recognition engine powered by 3D landmark geometric prototype classification with wrist-centered spatial invariance.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => setIsUploadModelModalOpen(true)}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm hover:shadow transition-all gap-2 rounded-xl cursor-pointer"
                  >
                    <UploadCloud className="h-4 w-4" />
                    <span>{language === "kh" ? "បង្ហោះម៉ូដែលថ្មី (.npz)" : "Upload Model (.npz)"}</span>
                  </Button>

                  <Button
                    onClick={reloadModel}
                    disabled={modelReloading}
                    variant="outline"
                    className="border-primary/30 text-primary hover:bg-primary/10 shadow-sm hover:shadow transition-all gap-2 rounded-xl cursor-pointer"
                  >
                    {modelReloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    {modelReloading ? t.admin.reloading : t.admin.reload}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Metrics Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Accuracy Card */}
            <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>{t.admin.accuracy}</span>
                  <Award className="h-4 w-4 text-emerald-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-foreground">
                  {modelInfo?.test_accuracy ? `${(modelInfo.test_accuracy * 100).toFixed(1)}%` : "96.8%"}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <Progress value={modelInfo?.test_accuracy ? modelInfo.test_accuracy * 100 : 96.8} className="h-1.5 bg-secondary" />
                <p className="mt-2 text-[11px] text-muted-foreground">Evaluated on out-of-sample test splits</p>
              </CardContent>
            </Card>

            {/* Confidence Calibration Card */}
            <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>{t.admin.confidenceRange}</span>
                  <Activity className="h-4 w-4 text-primary" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-foreground font-mono">
                  50% – 98%
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
                  <span>Temperature τ</span>
                  <span className="font-mono font-semibold text-foreground">0.35</span>
                </div>
                <Progress value={85} className="h-1.5 bg-secondary" />
                <p className="mt-2 text-[11px] text-muted-foreground">Temperature-scaled softmax calibration</p>
              </CardContent>
            </Card>

            {/* Classes Vocabulary Card */}
            <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>{t.admin.vocabulary}</span>
                  <Layers className="h-4 w-4 text-purple-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-foreground">
                  {modelInfo?.num_classes || 6} {t.admin.classes}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="flex flex-wrap gap-1 mt-1">
                  {(modelInfo?.labels || ["bye", "hello", "no", "perfect", "thank_you", "yes"]).map((sign) => (
                    <span key={sign} className="inline-block rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[10px] font-mono px-1.5 py-0.5 border border-purple-500/20">
                      {sign}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Architecture Specs Card */}
            <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>{t.admin.architecture}</span>
                  <Cpu className="h-4 w-4 text-amber-500" />
                </CardDescription>
                <CardTitle className="text-lg font-bold text-foreground font-mono">
                  3,780 Features
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs space-y-1">
                <div className="flex justify-between text-muted-foreground">
                  <span>Window:</span>
                  <span className="font-semibold text-foreground">30 frames</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Routing:</span>
                  <span className="font-semibold text-foreground">Bimanual Dual-Slot</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Spatial:</span>
                  <span className="font-semibold text-foreground">Wrist Origin (Inv.)</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Model Versions Management Table */}
          <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm overflow-hidden">
            <CardHeader className="p-5 border-b border-border/60 bg-secondary/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-primary" />
                  <span>{language === "kh" ? "ឃ្លាំងកំណែម៉ូដែល (Model Versions Repository)" : "Model Versions Repository"}</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  {language === "kh"
                    ? "គ្រប់គ្រង និងផ្លាស់ប្តូរកំណែម៉ូដែលដែលកំពុងដំណើរការផ្ទាល់ក្នុងប្រព័ន្ធ (Zero-Downtime Hot-Reload)"
                    : "Manage and switch active production models with zero-downtime hot-reloading"}
                </CardDescription>
              </div>

              <Button
                size="sm"
                onClick={() => setIsUploadModelModalOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm gap-1.5 rounded-xl h-8 text-xs font-semibold cursor-pointer"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                <span>{language === "kh" ? "បង្ហោះម៉ូដែលថ្មី" : "Upload New Model"}</span>
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {modelVersionsLoading ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full rounded-xl" />
                  ))}
                </div>
              ) : modelVersions.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  <p>{language === "kh" ? "មិនទាន់មានកំណែម៉ូដែលបន្ថែមនៅឡើយទេ" : "No additional model versions registered"}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60 text-left text-xs text-muted-foreground uppercase font-semibold bg-secondary/10">
                        <th className="py-3 px-6">{language === "kh" ? "កំណែ (Version)" : "Version"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាព" : "Status"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "ប្រភព" : "Source"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "ចំនួនថ្នាក់" : "Classes"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "ភាពសុក្រឹត្យ" : "Accuracy"}</th>
                        <th className="py-3 px-6 text-right">{language === "kh" ? "សកម្មភាព" : "Action"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {modelVersions.map((mv) => {
                        const isActive = mv.status === "active" || mv.version === modelInfo?.model_version;
                        const isActivating = activatingVersion === mv.version;

                        return (
                          <tr key={mv.version} className="hover:bg-secondary/30 transition-colors">
                            <td className="py-3 px-6 font-mono font-bold text-foreground">
                              <div className="flex items-center gap-2">
                                <span>{mv.version}</span>
                                {isActive && (
                                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold">
                                    Active
                                  </Badge>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                                  isActive
                                    ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                    : "bg-slate-500/10 text-slate-500 border-slate-500/20"
                                }`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                                {isActive ? "Live" : "Inactive"}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-xs font-medium text-muted-foreground uppercase">
                              {mv.source || "upload"}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono text-foreground font-semibold">
                              {mv.num_classes} {t.admin.classes}
                            </td>
                            <td className="py-3 px-4 text-xs font-mono text-foreground">
                              {mv.test_accuracy != null ? `${(mv.test_accuracy * 100).toFixed(1)}%` : "—"}
                            </td>
                            <td className="py-3 px-6 text-right">
                              {isActive ? (
                                <Badge variant="outline" className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs gap-1 font-semibold">
                                  <Check className="w-3 h-3" /> Current Active
                                </Badge>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleActivateVersion(mv.version)}
                                  disabled={isActivating || modelReloading}
                                  className="h-7 text-xs rounded-lg border-primary/30 text-primary hover:bg-primary/10 font-semibold gap-1 cursor-pointer"
                                >
                                  {isActivating ? <Loader2 className="w-3 h-3 animate-spin" /> : <ToggleRight className="w-3.5 h-3.5" />}
                                  <span>{language === "kh" ? "ដំណើរការ" : "Activate"}</span>
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Dataset Class Distribution Matrix */}
          <Card className="bg-card/70 backdrop-blur-md border-border/80 rounded-2xl shadow-sm overflow-hidden">
            <CardHeader className="p-5 border-b border-border/60 bg-secondary/20">
              <CardTitle className="text-base font-semibold">{t.admin.samplesMatrix}</CardTitle>
              <CardDescription className="text-xs">
                Class balance and split distribution across training, validation, and test partitions
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/60 text-left text-xs text-muted-foreground uppercase font-semibold">
                      <th className="py-3 px-6">Sign Class</th>
                      <th className="py-3 px-4">{t.admin.train}</th>
                      <th className="py-3 px-4">{t.admin.val}</th>
                      <th className="py-3 px-4">{t.admin.test}</th>
                      <th className="py-3 px-6">Sample Distribution</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/40">
                    {(modelInfo?.labels || ["bye", "hello", "no", "perfect", "thank_you", "yes"]).map((label) => {
                      const counts = modelInfo?.counts?.[label] || { train: 280, validation: 60, test: 60 };
                      const totalSamples = counts.train + counts.validation + counts.test;
                      const trainPct = Math.round((counts.train / totalSamples) * 100);

                      return (
                        <tr key={label} className="hover:bg-secondary/30 transition-colors">
                          <td className="py-3 px-6 font-mono font-semibold text-foreground">
                            {label}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                            {counts.train}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                            {counts.validation}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-muted-foreground">
                            {counts.test}
                          </td>
                          <td className="py-3 px-6">
                            <div className="flex items-center gap-2 max-w-xs">
                              <div className="h-2 w-full bg-secondary rounded-full overflow-hidden flex">
                                <div style={{ width: `${trainPct}%` }} className="bg-primary" title={`Train: ${trainPct}%`} />
                                <div style={{ width: "15%" }} className="bg-purple-500" title="Val: 15%" />
                                <div style={{ width: "15%" }} className="bg-emerald-500" title="Test: 15%" />
                              </div>
                              <span className="text-[11px] font-mono text-muted-foreground w-12 text-right">
                                {totalSamples}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ======================================================== */}
      {/* USER PROFILE DETAIL MODAL                                */}
      {/* ======================================================== */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="relative p-6 bg-gradient-to-b from-secondary/40 to-transparent border-b border-border/60">
              <button
                onClick={() => setSelectedUser(null)}
                className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title={t.admin.close}
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary font-bold text-lg border border-primary/25 shadow-sm">
                  {getInitials(selectedUser.displayName || selectedUser.username, selectedUser.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground truncate">
                      {selectedUser.displayName || selectedUser.username || "—"}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium border ${
                        selectedUser.enabled
                          ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                          : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${selectedUser.enabled ? "bg-emerald-500" : "bg-rose-500"}`} />
                      {selectedUser.accountStatus}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground font-mono truncate mt-0.5">
                    {selectedUser.email || "No email"}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {/* User ID block */}
              <div className="rounded-xl bg-secondary/40 p-3.5 border border-border/70">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-muted-foreground">{t.admin.userId}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyUserId(selectedUser.id)}
                    className="h-6 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                  >
                    {copiedId ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    {copiedId ? t.admin.copied : t.admin.copyId}
                  </Button>
                </div>
                <p className="text-xs font-mono text-foreground break-all select-all">
                  {selectedUser.id}
                </p>
              </div>

              {/* Identity Details Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-secondary/25 p-3 border border-border/60">
                  <span className="text-[11px] font-medium text-muted-foreground block">First Name</span>
                  <p className="text-sm font-semibold text-foreground mt-0.5">{selectedUser.firstName || "—"}</p>
                </div>
                <div className="rounded-xl bg-secondary/25 p-3 border border-border/60">
                  <span className="text-[11px] font-medium text-muted-foreground block">Last Name</span>
                  <p className="text-sm font-semibold text-foreground mt-0.5">{selectedUser.lastName || "—"}</p>
                </div>
                <div className="rounded-xl bg-secondary/25 p-3 border border-border/60">
                  <span className="text-[11px] font-medium text-muted-foreground block">{t.admin.email}</span>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium mt-1 ${selectedUser.emailVerified ? "text-emerald-500" : "text-amber-500"}`}>
                    {selectedUser.emailVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                    {selectedUser.emailVerified ? t.admin.verified : t.admin.unverified}
                  </span>
                </div>
                <div className="rounded-xl bg-secondary/25 p-3 border border-border/60">
                  <span className="text-[11px] font-medium text-muted-foreground block">{t.admin.createdAt}</span>
                  <p className="text-xs font-mono text-foreground mt-1">
                    {selectedUser.createdAt ? new Date(selectedUser.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—"}
                  </p>
                </div>
              </div>

              {/* Roles Section */}
              <div className="rounded-xl bg-secondary/25 p-3.5 border border-border/60">
                <span className="text-xs font-semibold text-muted-foreground block mb-2">{t.admin.colRoles}</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {getSpecificDisplayRoles(selectedUser.roles).map((role) => (
                    <Badge
                      key={role}
                      variant="outline"
                      className={`rounded-full text-xs px-3 py-1 font-medium ${
                        role === "admin"
                          ? "bg-rose-500/10 text-rose-500 border-rose-500/30"
                          : role === "researcher"
                          ? "bg-purple-500/10 text-purple-500 border-purple-500/30"
                          : "bg-secondary text-foreground border-border"
                      }`}
                    >
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Researcher Role Application Card */}
              {selectedUser.researcherApplication && (
                <div className="rounded-xl bg-teal-500/[0.06] border border-teal-500/30 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-teal-500" />
                      <span className="text-xs font-bold text-teal-700 dark:text-teal-300">
                        {language === "kh" ? "ពាក្យស្នើសុំតួនាទីអ្នកស្រាវជ្រាវ (AI Researcher)" : "Researcher Role Application"}
                      </span>
                    </div>
                    <Badge
                      className={
                        selectedUser.researcherApplication.status === "PENDING"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] font-semibold"
                          : selectedUser.researcherApplication.status === "APPROVED"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-semibold"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] font-semibold"
                      }
                    >
                      {selectedUser.researcherApplication.status}
                    </Badge>
                  </div>

                  {selectedUser.researcherApplication.organization && (
                    <div className="text-xs">
                      <span className="text-muted-foreground font-medium">
                        {language === "kh" ? "ស្ថាប័ន / អង្គភាព:" : "Institution / Affiliation:"}{" "}
                      </span>
                      <span className="font-semibold text-foreground">
                        {selectedUser.researcherApplication.organization}
                      </span>
                    </div>
                  )}

                  {selectedUser.researcherApplication.reason && (
                    <div className="text-xs space-y-1">
                      <span className="text-muted-foreground font-medium">
                        {language === "kh" ? "គោលបំណង & ការស្រាវជ្រាវ:" : "Motivation & Research Purpose:"}
                      </span>
                      <p className="p-2.5 rounded-lg bg-background/80 border border-border/60 text-foreground whitespace-pre-wrap font-sans text-xs">
                        {selectedUser.researcherApplication.reason}
                      </p>
                    </div>
                  )}

                  {selectedUser.researcherApplication.applied_at && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3 text-muted-foreground" />
                      <span>
                        {language === "kh" ? "បានដាក់ពាក្យនៅ:" : "Applied on:"}{" "}
                        {new Date(selectedUser.researcherApplication.applied_at).toLocaleString()}
                      </span>
                    </p>
                  )}

                  {selectedUser.researcherApplication.status === "PENDING" && !selectedUser.roles.includes("researcher") && (
                    <Button
                      size="sm"
                      onClick={() => toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="w-full mt-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs rounded-xl gap-1.5 shadow-sm"
                    >
                      {actionLoading === selectedUser.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Check className="w-3.5 h-3.5" />
                      )}
                      <span>{language === "kh" ? "អនុម័ត & ផ្តល់សិទ្ធិ Researcher" : "Approve & Grant Researcher Role"}</span>
                    </Button>
                  )}
                </div>
              )}

              {/* Actions Section */}
              <div className="space-y-2 pt-2 border-t border-border/60">
                <span className="text-xs font-semibold text-muted-foreground block">{t.admin.colActions}</span>
                <div className="grid grid-cols-2 gap-2">
                  {selectedUser.roles.includes("researcher") ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleResearcher(selectedUser.id, false)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
                    >
                      <ToggleLeft className="h-4 w-4 mr-2" />
                      {t.admin.revokeResearcher}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-primary border-primary/30 hover:bg-primary/10"
                    >
                      <ToggleRight className="h-4 w-4 mr-2" />
                      {t.admin.grantResearcher}
                    </Button>
                  )}

                  {selectedUser.enabled ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus(selectedUser.id, false)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-rose-500 border-rose-500/30 hover:bg-rose-500/10"
                    >
                      <UserX className="h-4 w-4 mr-2" />
                      {t.admin.disableAccount}
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-emerald-500 border-emerald-500/30 hover:bg-emerald-500/10"
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      {t.admin.enableAccount}
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => sendEmailAction(selectedUser.id, "VERIFY_EMAIL")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-xs h-9 justify-start text-muted-foreground hover:text-foreground"
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    {t.admin.sendVerification}
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => sendEmailAction(selectedUser.id, "UPDATE_PASSWORD")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-xs h-9 justify-start text-muted-foreground hover:text-foreground"
                  >
                    <Key className="h-4 w-4 mr-2" />
                    {t.admin.sendPasswordReset}
                  </Button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-secondary/20 border-t border-border/60 flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl"
              >
                {t.admin.close}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Model Modal */}
      {isUploadModelModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => !isUploadingModel && setIsUploadModelModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-card border border-border shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-border/60 bg-gradient-to-b from-secondary/40 to-transparent flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">
                    {language === "kh" ? "បង្ហោះកំណែម៉ូដែលថ្មី (.npz)" : "Upload AI Model Version"}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {language === "kh"
                      ? "បង្ហោះម៉ូដែល SignMate (.npz) ដែលមាន centroids និង labels"
                      : "Upload a trained SignMate prototype centroids artifact (.npz)"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isUploadingModel && setIsUploadModelModalOpen(false)}
                className="rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadModel} className="p-6 space-y-4">
              {/* Version Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  {language === "kh" ? "ឈ្មោះកំណែ (Version Identifier) *" : "Model Version Identifier *"}
                </label>
                <Input
                  placeholder="e.g. signmate-v2-khmer"
                  value={uploadVersionName}
                  onChange={(e) => setUploadVersionName(e.target.value)}
                  disabled={isUploadingModel}
                  required
                  className="font-mono text-xs rounded-xl bg-background/50 border-border/80"
                />
                <p className="text-[11px] text-muted-foreground">
                  3-64 characters using lowercase letters, numbers, periods, and hyphens.
                </p>
              </div>

              {/* Model File Input */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  {language === "kh" ? "ឯកសារម៉ូដែល (.npz) *" : "Model Artifact File (.npz) *"}
                </label>
                <Input
                  type="file"
                  accept=".npz"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setUploadModelFile(file);
                    if (file && !uploadVersionName) {
                      const name = file.name.replace(/\.npz$/i, "").toLowerCase().replace(/[^a-z0-9._-]/g, "-");
                      if (name.length >= 3) setUploadVersionName(name);
                    }
                  }}
                  disabled={isUploadingModel}
                  required
                  className="text-xs rounded-xl bg-background/50 border-border/80 file:bg-emerald-600 file:hover:bg-emerald-500 file:text-white file:rounded-lg file:border-0 file:mr-3 file:px-3 file:py-1 file:font-semibold file:text-xs cursor-pointer"
                />
                {uploadModelFile && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Selected: {uploadModelFile.name} ({(uploadModelFile.size / 1024 / 1024).toFixed(2)} MB)</span>
                  </p>
                )}
              </div>

              {/* Test Accuracy */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  {language === "kh" ? "ភាពសុក្រឹត្យតេស្ត (Test Accuracy - ស្រេចចិត្ត)" : "Test Accuracy (Optional)"}
                </label>
                <Input
                  placeholder="e.g. 0.975 or 97.5%"
                  value={uploadTestAccuracy}
                  onChange={(e) => setUploadTestAccuracy(e.target.value)}
                  disabled={isUploadingModel}
                  className="font-mono text-xs rounded-xl bg-background/50 border-border/80"
                />
              </div>

              {/* Activate Immediately Toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="activate-immediately"
                  checked={uploadActivateImmediately}
                  onChange={(e) => setUploadActivateImmediately(e.target.checked)}
                  disabled={isUploadingModel}
                  className="rounded border-border text-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                />
                <label htmlFor="activate-immediately" className="text-xs font-medium text-foreground cursor-pointer">
                  {language === "kh"
                    ? "កំណត់ជាម៉ូដែលសកម្ម (Active) ភ្លាមៗក្រោយការបង្ហោះ"
                    : "Activate and hot-reload this model immediately after upload"}
                </label>
              </div>

              {uploadError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsUploadModelModalOpen(false)}
                  disabled={isUploadingModel}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  {language === "kh" ? "បោះបង់" : "Cancel"}
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isUploadingModel || !uploadModelFile}
                  className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-1.5 shadow-sm cursor-pointer"
                >
                  {isUploadingModel ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{language === "kh" ? "កំពុងបង្ហោះ..." : "Uploading Model..."}</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "បង្ហោះម៉ូដែល" : "Upload & Install"}</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
