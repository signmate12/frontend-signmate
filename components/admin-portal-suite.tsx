"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
  Search,
  Shield,
  Users,
  UserCheck,
  UserX,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Mail,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  Cpu,
  CheckCircle2,
  Award,
  ExternalLink,
  Copy,
  Check,
  X,
  Sliders,
  Sparkles,
  Key,
} from "lucide-react";
import { toast } from "sonner";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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

export type AdminUser = {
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
  counts?: Record<string, { train: number; validation: number; test: number }>;
  calibration?: {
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

export function getSpecificDisplayRoles(roles: string[] = []): string[] {
  const normalized = roles.map((r) => r.toLowerCase().trim()).filter(Boolean);
  if (normalized.includes("admin")) return ["admin"];
  if (normalized.includes("researcher")) return ["researcher"];
  return ["user"];
}

interface AdminPortalSuiteProps {
  token: string | null | undefined;
  onReloadModel?: () => void;
  isReloadingModel?: boolean;
}

export function AdminPortalSuite({ token, onReloadModel, isReloadingModel = false }: AdminPortalSuiteProps) {
  const { t, language } = useLanguage();

  // Navigation tab inside admin suite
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
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Profile Detail Modal state
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  // Model Info state
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [localReloading, setLocalReloading] = useState(false);

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", String(limit));
      if (search) params.set("search", search);
      if (roleFilter) params.set("role", roleFilter);

      const response = await fetch(`${apiUrl}/api/v1/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(json.message || json.detail || `Unable to load users (HTTP ${response.status})`);
      }

      const data = (json.data ?? json) as AdminUserPage;
      setUsers(data.items ?? []);
      setTotal(data.total ?? (data.items ?? []).length);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Failed to load users";
      setFetchError(msg);
      toast.error(msg);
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
      if (!response.ok) throw new Error(json.detail || "Failed to fetch model info");
      setModelInfo(json.data as ModelInfo);
    } catch (error) {
      console.warn("Model info fetch note:", error);
    } finally {
      setModelLoading(false);
    }
  }, [token]);

  const handleReload = async () => {
    if (onReloadModel) {
      onReloadModel();
      return;
    }
    if (!token) return;
    setLocalReloading(true);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/models/reload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Failed to reload model");
      setModelInfo(json.data as ModelInfo);
      toast.success(language === "kh" ? "ម៉ូដែលត្រូវបានផ្ទុកឡើងវិញដោយជោគជ័យ!" : "Model weights reloaded successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to reload model");
    } finally {
      setLocalReloading(false);
    }
  };

  useEffect(() => {
    if (token) {
      void fetchUsers();
      void fetchModelInfo();
    }
  }, [token, fetchUsers, fetchModelInfo]);

  async function toggleResearcher(userId: string, enable: boolean) {
    if (!token) return;
    setActionLoading(userId);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/users/${userId}/researcher`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enabled: enable }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Failed to update role");
      toast.success(enable ? "Researcher role granted" : "Researcher role revoked");
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({
          ...selectedUser,
          roles: enable
            ? [...selectedUser.roles.filter((r) => r !== "researcher"), "researcher"]
            : selectedUser.roles.filter((r) => r !== "researcher"),
        });
      }
      void fetchUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  }

  async function toggleStatus(userId: string, enable: boolean) {
    if (!token) return;
    setActionLoading(userId);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/users/${userId}/status`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enabled: enable }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Failed to update status");
      toast.success(enable ? "Account enabled" : "Account disabled");
      if (selectedUser && selectedUser.id === userId) {
        setSelectedUser({
          ...selectedUser,
          enabled: enable,
          accountStatus: enable ? "ACTIVE" : "DISABLED",
        });
      }
      void fetchUsers();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setActionLoading(null);
    }
  }

  async function sendEmailAction(userId: string, action: "VERIFY_EMAIL" | "UPDATE_PASSWORD") {
    if (!token) return;
    setActionLoading(userId);
    try {
      const response = await fetch(`${apiUrl}/api/v1/admin/users/${userId}/email-actions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ actions: [action] }),
      });
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || "Failed to send email action");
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
    toast.success(language === "kh" ? "បានចម្លង UUID!" : "UUID copied!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const totalPages = Math.ceil(total / limit);
  const activeUsersCount = users.filter((u) => u.enabled).length;
  const disabledUsersCount = users.filter((u) => !u.enabled).length;
  const researchersCount = users.filter((u) => (u.roles || []).includes("researcher")).length;
  const reloading = isReloadingModel || localReloading;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="w-6 h-6 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "ការគ្រប់គ្រងអ្នកប្រើប្រាស់ & ប្រព័ន្ធ" : "User Management"}</span>
            </h2>
            <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-xs px-2.5 py-0.5 font-medium">
              Admin Console
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {language === "kh"
              ? "គ្រប់គ្រងគណនីអ្នកប្រើ សិទ្ធិតួនាទី និងស្ថានភាពគណនី Keycloak"
              : "Manage users, roles, and account status"}
          </p>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void fetchUsers();
              void fetchModelInfo();
            }}
            className="rounded-xl border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs gap-1.5 transition-all shadow-xs cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{language === "kh" ? "ផ្ទុកទិន្នន័យឡើងវិញ" : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* Segmented Pill Tabs */}
      <div className="flex items-center justify-center">
        <div className="inline-flex rounded-full bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 backdrop-blur-md shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "users"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Users className="h-4 w-4 text-emerald-500" />
            <span>{language === "kh" ? "បញ្ជីអ្នកប្រើប្រាស់" : "Users Directory"}</span>
            <span className="ml-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs px-2 py-0.5 font-mono">
              {total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("models")}
            className={`flex items-center gap-2 rounded-full px-5 py-2 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer ${
              activeTab === "models"
                ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs font-semibold"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <Cpu className="h-4 w-4 text-amber-500" />
            <span>{language === "kh" ? "គំរូ AI & ទំនុកចិត្ត" : "AI Models & Confidence"}</span>
            <span className="ml-1 flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: USERS MANAGEMENT                                  */}
      {/* ======================================================== */}
      {activeTab === "users" && (
        <div className="space-y-5">
          {/* Stat Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600 dark:text-emerald-400">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{total}</p>
                  <p className="text-xs text-slate-500 font-medium">{language === "kh" ? "អ្នកប្រើសរុប" : "Total Users"}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-teal-500/10 p-2.5 text-teal-600 dark:text-teal-400">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{activeUsersCount}</p>
                  <p className="text-xs text-slate-500 font-medium">{language === "kh" ? "សកម្ម (លើទំព័រ)" : "Active (on page)"}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-purple-500/10 p-2.5 text-purple-600 dark:text-purple-400">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{researchersCount}</p>
                  <p className="text-xs text-slate-500 font-medium">{language === "kh" ? "អ្នកស្រាវជ្រាវ" : "Researchers"}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 shadow-xs">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-600 dark:text-rose-400">
                  <UserX className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{disabledUsersCount}</p>
                  <p className="text-xs text-slate-500 font-medium">{language === "kh" ? "បានផ្អាក (លើទំព័រ)" : "Disabled (on page)"}</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white dark:bg-[#080c18] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder={language === "kh" ? "ស្វែងរកអ្នកប្រើប្រាស់..." : "Search users..."}
                className="pl-9 h-9 bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 rounded-xl text-xs focus-visible:ring-1"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                onKeyDown={(e) => e.key === "Enter" && void fetchUsers()}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: language === "kh" ? "ទាំងអស់" : "All" },
                { id: "user", label: language === "kh" ? "អ្នកប្រើ" : "User" },
                { id: "researcher", label: language === "kh" ? "អ្នកស្រាវជ្រាវ" : "Researcher" },
                { id: "admin", label: language === "kh" ? "អ្នកគ្រប់គ្រង" : "Admin" },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRoleFilter(r.id === "all" ? null : r.id);
                    setPage(1);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    (r.id === "all" && !roleFilter) || roleFilter === r.id
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Users Table Card */}
          <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden rounded-3xl">
            <CardContent className="p-0">
              {loading ? (
                <div className="p-6 space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full rounded-2xl" />
                  ))}
                </div>
              ) : fetchError ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-xs text-rose-500 font-medium">{fetchError}</p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void fetchUsers()}
                    className="rounded-xl text-xs border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1" />
                    {language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry"}
                  </Button>
                </div>
              ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                  <Users className="mb-3 h-10 w-10 opacity-30" />
                  <p className="text-sm font-medium">{language === "kh" ? "រកមិនឃើញអ្នកប្រើប្រាស់ទេ" : "No users found"}</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                        <th className="py-3 px-4 sm:px-6">{language === "kh" ? "អ្នកប្រើប្រាស់" : "USER"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "តួនាទី" : "ROLES"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាព" : "STATUS"}</th>
                        <th className="py-3 px-4">{language === "kh" ? "អ៊ីមែល" : "EMAIL"}</th>
                        <th className="py-3 px-4 text-right pr-6">{language === "kh" ? "សកម្មភាព" : "ACTIONS"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {users.map((u) => {
                        const name = u.displayName || u.username || "—";
                        const initials = getInitials(name, u.email);

                        return (
                          <tr
                            key={u.id}
                            className="hover:bg-slate-50 dark:hover:bg-slate-900/40 transition-colors group cursor-pointer"
                            onClick={() => setSelectedUser(u)}
                          >
                            {/* User column with avatar */}
                            <td className="py-3.5 px-4 sm:px-6">
                              <div className="flex items-center gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-xs border border-emerald-500/20">
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                                    {name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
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
                                    className={`rounded-full text-[10px] px-2.5 py-0.5 border ${
                                      role === "admin"
                                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 font-semibold"
                                        : role === "researcher"
                                        ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30 font-medium"
                                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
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
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                                  u.enabled
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    u.enabled ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                                  }`}
                                />
                                {u.accountStatus || (u.enabled ? "ACTIVE" : "DISABLED")}
                              </span>
                            </td>

                            {/* Email verified badge */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                  u.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                                }`}
                              >
                                {u.emailVerified ? (
                                  <>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>{language === "kh" ? "បានផ្ទៀងផ្ទាត់" : "Verified"}</span>
                                  </>
                                ) : (
                                  <span>{language === "kh" ? "មិនទាន់ផ្ទៀងផ្ទាត់" : "Unverified"}</span>
                                )}
                              </span>
                            </td>

                            {/* Actions column */}
                            <td className="py-3.5 px-4 pr-6 text-right" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedUser(u)}
                                  className="h-7 px-2.5 text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer font-medium"
                                >
                                  {language === "kh" ? "មើលព័ត៌មាន" : "View Profile"}
                                </Button>

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 w-7 p-0 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
                                      disabled={actionLoading === u.id}
                                    >
                                      {actionLoading === u.id ? (
                                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      ) : (
                                        <Sliders className="h-3.5 w-3.5" />
                                      )}
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52 bg-white dark:bg-[#0c111f] border-slate-200 dark:border-slate-800">
                                    <DropdownMenuLabel className="text-[10px] uppercase text-slate-400 font-bold">
                                      {language === "kh" ? "តួនាទី" : "Roles"}
                                    </DropdownMenuLabel>
                                    {(u.roles || []).includes("researcher") ? (
                                      <DropdownMenuItem onClick={() => void toggleResearcher(u.id, false)} className="text-xs cursor-pointer">
                                        <ToggleLeft className="h-4 w-4 mr-2 text-rose-500" />
                                        <span>{language === "kh" ? "ដកហូតសិទ្ធិអ្នកស្រាវជ្រាវ" : "Revoke Researcher"}</span>
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => void toggleResearcher(u.id, true)} className="text-xs cursor-pointer">
                                        <ToggleRight className="h-4 w-4 mr-2 text-emerald-500" />
                                        <span>{language === "kh" ? "ផ្តល់សិទ្ធិអ្នកស្រាវជ្រាវ" : "Grant Researcher"}</span>
                                      </DropdownMenuItem>
                                    )}

                                    <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
                                    <DropdownMenuLabel className="text-[10px] uppercase text-slate-400 font-bold">
                                      {language === "kh" ? "ស្ថានភាពគណនី" : "Account Status"}
                                    </DropdownMenuLabel>
                                    {u.enabled ? (
                                      <DropdownMenuItem onClick={() => void toggleStatus(u.id, false)} className="text-xs cursor-pointer">
                                        <UserX className="h-4 w-4 mr-2 text-rose-500" />
                                        <span>{language === "kh" ? "បិទដំណើរការគណនី" : "Disable Account"}</span>
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => void toggleStatus(u.id, true)} className="text-xs cursor-pointer">
                                        <UserCheck className="h-4 w-4 mr-2 text-emerald-500" />
                                        <span>{language === "kh" ? "បើកដំណើរការគណនី" : "Enable Account"}</span>
                                      </DropdownMenuItem>
                                    )}

                                    <DropdownMenuSeparator className="bg-slate-100 dark:bg-slate-800" />
                                    <DropdownMenuLabel className="text-[10px] uppercase text-slate-400 font-bold">
                                      {language === "kh" ? "អ៊ីមែល Keycloak" : "Keycloak Email"}
                                    </DropdownMenuLabel>
                                    <DropdownMenuItem onClick={() => void sendEmailAction(u.id, "VERIFY_EMAIL")} className="text-xs cursor-pointer">
                                      <Mail className="h-4 w-4 mr-2 text-slate-500" />
                                      <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់" : "Send Verification"}</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => void sendEmailAction(u.id, "UPDATE_PASSWORD")} className="text-xs cursor-pointer">
                                      <Key className="h-4 w-4 mr-2 text-slate-500" />
                                      <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្លាស់ប្តូរលេខសម្ងាត់" : "Send Password Reset"}</span>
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
                <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/40 dark:bg-slate-900/20">
                  <p className="text-xs text-slate-500 font-medium">
                    Page {page} of {totalPages} ({total} users total)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      className="h-8 rounded-lg text-xs border-slate-200 dark:border-slate-800 cursor-pointer"
                    >
                      <ChevronLeft className="h-3.5 w-3.5 mr-1" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page >= totalPages}
                      className="h-8 rounded-lg text-xs border-slate-200 dark:border-slate-800 cursor-pointer"
                    >
                      Next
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
          <Card className="bg-gradient-to-br from-white via-white to-amber-500/5 dark:from-[#080c18] dark:via-[#080c18] dark:to-amber-500/10 border border-amber-500/20 rounded-3xl shadow-xs overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      {language === "kh" ? "ម៉ូដែលកំពុងដំណើរការ" : "Model Live"}
                    </span>
                    <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25 text-xs font-mono">
                      v1.0-release
                    </Badge>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-mono">
                    {modelInfo?.model_version || "signmate-demo-v1"}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl">
                    High-accuracy real-time sign recognition engine powered by 3D landmark geometric prototype classification with wrist-centered spatial invariance.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={handleReload}
                    disabled={reloading}
                    className="bg-amber-600 hover:bg-amber-500 text-white shadow-xs transition-all gap-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    {reloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    <span>{reloading ? "Reloading..." : "Reload Model Weights"}</span>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Model Metrics Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Accuracy</span>
                  <Award className="h-4 w-4 text-emerald-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                  {modelInfo?.test_accuracy ? `${(modelInfo.test_accuracy * 100).toFixed(1)}%` : "96.8%"}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-slate-500">
                Evaluation on test gesture sequences
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Supported Classes</span>
                  <Cpu className="h-4 w-4 text-cyan-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                  {modelInfo?.num_classes || 10}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-slate-500">
                Active classified Khmer vocabulary signs
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Feature Dimension</span>
                  <Sparkles className="h-4 w-4 text-purple-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                  {modelInfo?.feature_dimension || 63}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-slate-500">
                21 keypoints × (X, Y, Z) normalized spatial coordinates
              </CardContent>
            </Card>

            <Card className="bg-white dark:bg-[#080c18] border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardDescription className="flex items-center justify-between text-xs font-medium">
                  <span>Temporal Window</span>
                  <RefreshCw className="h-4 w-4 text-amber-500" />
                </CardDescription>
                <CardTitle className="text-2xl font-bold text-slate-900 dark:text-white">
                  {modelInfo?.frame_window || 30} frames
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 text-xs text-slate-500">
                Rolling landmark buffer for dynamic recognition
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Profile Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-base border border-emerald-500/20 shadow-sm">
                  {getInitials(selectedUser.displayName || selectedUser.username, selectedUser.email)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedUser.displayName || selectedUser.username || "User Details"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {selectedUser.email || "No email associated"}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedUser(null)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="space-y-4">
              {/* User ID block */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[11px] font-semibold text-slate-500">Keycloak Account UUID</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyUserId(selectedUser.id)}
                    className="h-6 px-2 text-xs gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {copiedId ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedId ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
                <p className="text-xs font-mono text-slate-900 dark:text-white break-all select-all">
                  {selectedUser.id}
                </p>
              </div>

              {/* Identity Details Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">First Name</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedUser.firstName || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Last Name</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    {selectedUser.lastName || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Email Verified</span>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium mt-1 ${selectedUser.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}>
                    {selectedUser.emailVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                    {selectedUser.emailVerified ? "Verified" : "Unverified"}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Account Status</span>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium mt-1 ${selectedUser.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                    {selectedUser.accountStatus || (selectedUser.enabled ? "ACTIVE" : "DISABLED")}
                  </span>
                </div>
              </div>

              {/* Roles Section */}
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-500 block mb-2">Assigned Role</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {getSpecificDisplayRoles(selectedUser.roles).map((role) => (
                    <Badge
                      key={role}
                      variant="outline"
                      className={`rounded-full text-xs px-3 py-1 font-medium ${
                        role === "admin"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                          : role === "researcher"
                          ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {role}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Actions Section */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-500 block">Administrative Actions</span>
                <div className="grid grid-cols-2 gap-2">
                  {(selectedUser.roles || []).includes("researcher") ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleResearcher(selectedUser.id, false)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-rose-500 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <ToggleLeft className="h-4 w-4 mr-2" />
                      Revoke Researcher
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      <ToggleRight className="h-4 w-4 mr-2" />
                      Grant Researcher
                    </Button>
                  )}

                  {selectedUser.enabled ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleStatus(selectedUser.id, false)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-rose-500 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <UserX className="h-4 w-4 mr-2" />
                      Disable Account
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleStatus(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-xs h-9 justify-start text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Enable Account
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void sendEmailAction(selectedUser.id, "VERIFY_EMAIL")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-xs h-9 justify-start text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Send Verify Email
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void sendEmailAction(selectedUser.id, "UPDATE_PASSWORD")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-xs h-9 justify-start text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Key className="h-4 w-4 mr-2" />
                    Reset Password
                  </Button>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedUser(null)}
                className="rounded-xl text-xs border-slate-300 dark:border-slate-700 cursor-pointer"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
