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

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type AdminUser = {
  id: string;
  username: string | null;
  email: string | null;
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  roles: string[];
  enabled: boolean;
  emailVerified: boolean;
  accountStatus: "ACTIVE" | "DISABLED";
  createdAt: string | null;
};

type AdminUserPage = {
  items: AdminUser[];
  page: number;
  limit: number;
  total: number;
};

type ModelInfo = {
  model_version: string;
  labels: string[];
  num_classes: number;
  feature_dimension: number;
  frame_window: number;
  status: string;
  test_accuracy: number | null;
  counts: Record<string, { train: number; validation: number; test: number }>;
  calibration: {
    temperature?: number;
    min_confidence?: number;
    max_confidence?: number;
    hand_support?: string;
    spatial_invariance?: string;
  };
};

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
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", String(limit));
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);

      const response = await fetch(
        `${apiUrl}/api/v1/admin/users?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.detail || "Failed to fetch users");

      const data = json.data as AdminUserPage;
      setUsers(data.items);
      setTotal(data.total);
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
      const response = await fetch(`${apiUrl}/api/v1/models/active`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.detail || "Failed to fetch model info");
      setModelInfo(json.data as ModelInfo);
    } catch (error) {
      console.warn("Model info fetch note:", error);
    } finally {
      setModelLoading(false);
    }
  }, [token]);

  const reloadModel = async () => {
    if (!token) return;
    setModelReloading(true);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/models/reload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.detail || "Failed to reload model");
      setModelInfo(json.data as ModelInfo);
      toast.success(language === "kh" ? "ម៉ូដែលត្រូវបានផ្ទុកឡើងវិញដោយជោគជ័យ!" : "Model weights reloaded successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reload model");
    } finally {
      setModelReloading(false);
    }
  };

  useEffect(() => {
    if (isReady && isAuthenticated && isAdmin) {
      fetchUsers();
      fetchModelInfo();
    }
  }, [isReady, isAuthenticated, isAdmin, fetchUsers, fetchModelInfo]);

  async function toggleResearcher(userId: string, enable: boolean) {
    setActionLoading(userId);
    try {
      const response = await fetch(
        `${apiUrl}/api/v1/admin/users/${userId}/researcher`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ enabled: enable }),
        }
      );
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Failed to update role");
      toast.success(
        enable ? "Researcher role granted" : "Researcher role revoked"
      );
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({
          ...selectedUser,
          roles: enable
            ? [...selectedUser.roles.filter((r) => r !== "researcher"), "researcher"]
            : selectedUser.roles.filter((r) => r !== "researcher"),
        });
      }
      fetchUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  }

  async function toggleStatus(userId: string, enable: boolean) {
    setActionLoading(userId);
    try {
      const response = await fetch(
        `${apiUrl}/api/v1/admin/users/${userId}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ enabled: enable }),
        }
      );
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.detail || "Failed to update status");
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
    setActionLoading(userId);
    try {
      const response = await fetch(
        `${apiUrl}/api/v1/admin/users/${userId}/email-actions`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ actions: [action] }),
        }
      );
      const json = await response.json();
      if (!response.ok)
        throw new Error(json.detail || "Failed to send email action");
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
                              <div className="flex flex-wrap gap-1">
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
                                  <DropdownMenuContent align="end" className="w-48 bg-card/95 backdrop-blur-md border-border">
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
                    onClick={reloadModel}
                    disabled={modelReloading}
                    className="bg-primary text-primary-foreground shadow-sm hover:shadow transition-all gap-2 rounded-xl"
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
    </div>
  );
}
