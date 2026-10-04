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
  UploadCloud,
  FlaskConical,
  Clock,
  Zap,
  Play,
  Layers,
  Database,
  AlertCircle,
  FileCheck,
  Flame,
  ArrowUpRight,
  CheckCircle,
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
import {
  type AdminUser,
  type AdminUserPage,
  type ActiveModelInfo as ModelInfo,
  type ModelVersionItem,
  type TrainingJobItem,
  getAdminUsers,
  getActiveModel,
  reloadActiveModel,
  toggleUserResearcherRole,
  toggleUserAccountStatus,
  sendUserEmailAction,
  listModelVersions,
  uploadModelVersion,
  setActiveModelVersion,
  listTrainingJobs,
  createTrainingJob,
} from "@/lib/api";
import { getPublicDatasets, type PublicDataset } from "@/lib/datasets";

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
  initialTab?: "users" | "models" | "training";
}

export function AdminPortalSuite({
  token,
  onReloadModel,
  isReloadingModel = false,
  initialTab = "users",
}: AdminPortalSuiteProps) {
  const { t, language } = useLanguage();

  // Navigation tab inside admin suite
  const [activeTab, setActiveTab] = useState<"users" | "models" | "training">(initialTab);

  // ─────────────────────────────────────────────────────────────
  // 1. USERS STATE
  // ─────────────────────────────────────────────────────────────
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string | null>(null);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // ─────────────────────────────────────────────────────────────
  // 2. MODELS STATE
  // ─────────────────────────────────────────────────────────────
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);
  const [modelVersions, setModelVersions] = useState<ModelVersionItem[]>([]);
  const [modelVersionsLoading, setModelVersionsLoading] = useState(false);
  const [activatingVersion, setActivatingVersion] = useState<string | null>(null);
  const [internalReloading, setInternalReloading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadVersionName, setUploadVersionName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAccuracy, setUploadAccuracy] = useState("");
  const [uploadingModel, setUploadingModel] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // 3. TRAINING STATE
  // ─────────────────────────────────────────────────────────────
  const [trainingJobs, setTrainingJobs] = useState<TrainingJobItem[]>([]);
  const [trainingJobsLoading, setTrainingJobsLoading] = useState(false);
  const [availableDatasets, setAvailableDatasets] = useState<PublicDataset[]>([]);
  const [datasetsLoading, setDatasetsLoading] = useState(false);
  const [selectedDatasetId, setSelectedDatasetId] = useState("");
  const [newModelVersionSlug, setNewModelVersionSlug] = useState("");
  const [isStartingTraining, setIsStartingTraining] = useState(false);

  const reloading = isReloadingModel || internalReloading;

  // Fetch Users
  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setLoadingUsers(true);
    setFetchError(null);
    try {
      const data: AdminUserPage = await getAdminUsers(
        apiUrl,
        {
          page,
          limit,
          search: search.trim() || undefined,
          role: roleFilter || undefined,
        },
        token,
      );
      setUsers(data.items || []);
      setTotal(data.total || 0);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load users";
      setFetchError(message);
    } finally {
      setLoadingUsers(false);
    }
  }, [token, page, limit, search, roleFilter]);

  // Fetch Active Model
  const fetchModel = useCallback(async () => {
    if (!token) return;
    try {
      const data = await getActiveModel(apiUrl, fetch, token);
      setModelInfo(data);
    } catch {
      // Model info is optional
    }
  }, [token]);

  // Fetch Model Versions
  const fetchModelVersions = useCallback(async () => {
    if (!token) return;
    setModelVersionsLoading(true);
    try {
      const versions = await listModelVersions(apiUrl, token);
      setModelVersions(versions);
    } catch {
      // Version history optional
    } finally {
      setModelVersionsLoading(false);
    }
  }, [token]);

  // Fetch Training Data
  const fetchTrainingData = useCallback(async () => {
    if (!token) return;
    setTrainingJobsLoading(true);
    setDatasetsLoading(true);
    try {
      const [jobs, datasetPage] = await Promise.allSettled([
        listTrainingJobs(apiUrl, token),
        getPublicDatasets(apiUrl, { page: 1, limit: 50 }),
      ]);
      if (jobs.status === "fulfilled") {
        setTrainingJobs(jobs.value);
      }
      if (datasetPage.status === "fulfilled") {
        setAvailableDatasets(datasetPage.value.items || []);
        if (datasetPage.value.items?.length && !selectedDatasetId) {
          setSelectedDatasetId(datasetPage.value.items[0].id);
        }
      }
    } finally {
      setTrainingJobsLoading(false);
      setDatasetsLoading(false);
    }
  }, [token, selectedDatasetId]);

  // Initial & Tab-switch Loads
  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    } else if (activeTab === "models") {
      fetchModel();
      fetchModelVersions();
    } else if (activeTab === "training") {
      fetchTrainingData();
    }
  }, [activeTab, fetchUsers, fetchModel, fetchModelVersions, fetchTrainingData]);

  // User Actions
  const toggleResearcher = async (userId: string, grant: boolean) => {
    if (!token || actionLoading) return;
    setActionLoading(userId);
    try {
      await toggleUserResearcherRole(apiUrl, userId, grant, token);
      toast.success(
        grant
          ? language === "kh" ? "បានផ្តល់សិទ្ធិអ្នកស្រាវជ្រាវ (Researcher)" : "Granted researcher role"
          : language === "kh" ? "បានដកសិទ្ធិអ្នកស្រាវជ្រាវ" : "Revoked researcher role"
      );
      await fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) =>
          prev
            ? {
                ...prev,
                roles: grant
                  ? [...(prev.roles || []).filter((r) => r !== "researcher"), "researcher"]
                  : (prev.roles || []).filter((r) => r !== "researcher"),
                researcherApplication: prev.researcherApplication
                  ? { ...prev.researcherApplication, status: grant ? "APPROVED" : "REVOKED" }
                  : undefined,
              }
            : null
        );
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update role");
    } finally {
      setActionLoading(null);
    }
  };

  const toggleStatus = async (userId: string, enable: boolean) => {
    if (!token || actionLoading) return;
    setActionLoading(userId);
    try {
      await toggleUserAccountStatus(apiUrl, userId, enable, token);
      toast.success(
        enable
          ? language === "kh" ? "គណនីត្រូវបានបើកដំណើរការ" : "Account enabled"
          : language === "kh" ? "គណនីត្រូវបានបិទដំណើរការ" : "Account disabled"
      );
      await fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) =>
          prev
            ? { ...prev, enabled: enable, accountStatus: enable ? "ACTIVE" : "DISABLED" }
            : null
        );
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update account status");
    } finally {
      setActionLoading(null);
    }
  };

  const sendEmailAction = async (userId: string, emailAction: "VERIFY_EMAIL" | "UPDATE_PASSWORD") => {
    if (!token || actionLoading) return;
    setActionLoading(userId);
    try {
      await sendUserEmailAction(apiUrl, userId, emailAction, token);
      toast.success(
        emailAction === "VERIFY_EMAIL"
          ? language === "kh" ? "អ៊ីមែលផ្ទៀងផ្ទាត់ត្រូវបានផ្ញើ" : "Verification email dispatched"
          : language === "kh" ? "អ៊ីមែលកំណត់ពាក្យសម្ងាត់ឡើងវិញត្រូវបានផ្ញើ" : "Password reset email dispatched"
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to dispatch email");
    } finally {
      setActionLoading(null);
    }
  };

  // Model Actions
  const handleReload = async () => {
    if (!token) return;
    if (onReloadModel) {
      onReloadModel();
      return;
    }
    setInternalReloading(true);
    try {
      const data = await reloadActiveModel(apiUrl, token);
      setModelInfo(data);
      toast.success(language === "kh" ? "ម៉ូដែលត្រូវបានផ្ទុកឡើងវិញដោយជោគជ័យ" : "Model weights reloaded successfully");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reload model");
    } finally {
      setInternalReloading(false);
    }
  };

  const handleActivateVersion = async (version: string) => {
    if (!token) return;
    setActivatingVersion(version);
    try {
      await setActiveModelVersion(apiUrl, token, version, true);
      toast.success(
        language === "kh"
          ? `បានដំណើរការម៉ូដែល ${version} ដោយជោគជ័យ`
          : `Activated model ${version} with zero downtime`
      );
      await Promise.all([fetchModel(), fetchModelVersions()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to activate model version");
    } finally {
      setActivatingVersion(null);
    }
  };

  const handleUploadModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const cleanVersion = uploadVersionName.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "-");
    if (!cleanVersion || cleanVersion.length < 3) {
      toast.error(language === "kh" ? "សូមបញ្ចូលឈ្មោះកំណែម៉ូដែលយ៉ាងតិច 3 តួអក្សរ" : "Please enter a valid version slug (min 3 chars)");
      return;
    }
    if (!uploadFile) {
      toast.error(language === "kh" ? "សូមជ្រើសរើសឯកសារម៉ូដែល (.npz ឬ .zip)" : "Please select a model weight file (.npz or .zip)");
      return;
    }

    setUploadingModel(true);
    try {
      const metrics: Record<string, unknown> = {};
      if (uploadAccuracy.trim()) {
        const parsed = parseFloat(uploadAccuracy.trim());
        if (!isNaN(parsed)) metrics.test_accuracy = parsed > 1 ? parsed / 100 : parsed;
      }

      await uploadModelVersion(apiUrl, token, cleanVersion, uploadFile, metrics);
      toast.success(
        language === "kh"
          ? `បានបង្ហោះម៉ូដែល ${cleanVersion} ដោយជោគជ័យ!`
          : `Model ${cleanVersion} uploaded successfully!`
      );
      setIsUploadModalOpen(false);
      setUploadVersionName("");
      setUploadFile(null);
      setUploadAccuracy("");
      await Promise.all([fetchModel(), fetchModelVersions()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload model");
    } finally {
      setUploadingModel(false);
    }
  };

  // Training Actions
  const handleStartTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!selectedDatasetId) {
      toast.error(language === "kh" ? "សូមជ្រើសរើសសំណុំទិន្នន័យ" : "Please select a dataset version for training");
      return;
    }
    const cleanSlug = newModelVersionSlug.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "-");
    if (!cleanSlug || cleanSlug.length < 3) {
      toast.error(language === "kh" ? "សូមបញ្ចូលឈ្មោះកំណែម៉ូដែលថ្មីយ៉ាងតិច 3 តួអក្សរ" : "Please enter a valid model version slug (min 3 chars)");
      return;
    }

    setIsStartingTraining(true);
    try {
      const job = await createTrainingJob(apiUrl, token, {
        dataset_version_id: selectedDatasetId,
        model_version: cleanSlug,
      });
      toast.success(
        language === "kh"
          ? `ដំណើរការបង្វឹក ${cleanSlug} ត្រូវបានដាក់ក្នុងជួរ (Queued)!`
          : `Training run queued for ${cleanSlug} (Job #${job.id.slice(0, 8)})`
      );
      setNewModelVersionSlug("");
      await fetchTrainingData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to queue training job");
    } finally {
      setIsStartingTraining(false);
    }
  };

  const copyUserId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    toast.success(language === "kh" ? "បានចម្លង UUID" : "Account UUID copied");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <div className="space-y-6">
      {/* ══════════════════════════════════════════════════════════════
          A. ADMIN HERO & SEGMENTED NAVIGATION BAR
          ══════════════════════════════════════════════════════════════ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white flex items-center gap-3.5">
            <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-teal-600 dark:text-teal-400" />
            <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល" : "System Administration Suite"}</span>
          </h2>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 font-medium mt-1.5 leading-relaxed">
            {language === "kh"
              ? "គ្រប់គ្រងអ្នកប្រើប្រាស់ ឃ្លាំងម៉ូដែល AI ការបង្វឹកពីសំណុំទិន្នន័យ និងសិទ្ធិប្រព័ន្ធ"
              : "User governance, AI model versioning, dataset-driven training pipeline, and role authorization."}
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-2 p-2 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 self-start sm:self-auto shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`flex items-center gap-3 px-5 py-2.5 rounded-xl text-base font-bold transition-all cursor-pointer ${
              activeTab === "users"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Users className="w-5 h-5" />
            <span>{language === "kh" ? "អ្នកប្រើប្រាស់" : "Users & Roles"}</span>
            <span className="text-sm px-2.5 py-0.5 rounded-full bg-slate-200/60 dark:bg-slate-700 font-mono font-bold">
              {total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("models")}
            className={`flex items-center gap-3 px-5 py-2.5 rounded-xl text-base font-bold transition-all cursor-pointer ${
              activeTab === "models"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Cpu className="w-5 h-5" />
            <span>{language === "kh" ? "ឃ្លាំងម៉ូដែល" : "Models & Deploy"}</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("training")}
            className={`flex items-center gap-3 px-5 py-2.5 rounded-xl text-base font-bold transition-all cursor-pointer ${
              activeTab === "training"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Zap className="w-5 h-5 text-amber-500" />
            <span>{language === "kh" ? "ការបង្វឹកម៉ូដែល" : "Dataset Training"}</span>
            {trainingJobs.some((j) => j.state === "running") && (
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
            )}
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          TAB 1: USER ACCOUNTS & ROLES GOVERNANCE
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === "users" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
            {/* Search Input */}
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={language === "kh" ? "ស្វែងរកតាមឈ្មោះ ឬអ៊ីមែល..." : "Search users by name, username, or email..."}
                className="w-full pl-12 pr-5 py-3.5 rounded-2xl text-base bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            {/* Role Filter Pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                { label: language === "kh" ? "ទាំងអស់" : "All Roles", value: null },
                { label: "Admins", value: "admin" },
                { label: "Researchers", value: "researcher" },
                { label: "Users", value: "user" },
              ].map((pill) => (
                <button
                  key={String(pill.value)}
                  type="button"
                  onClick={() => {
                    setRoleFilter(pill.value);
                    setPage(1);
                  }}
                  className={`px-4.5 py-2.5 rounded-xl text-base font-semibold transition-all cursor-pointer ${
                    roleFilter === pill.value
                      ? "bg-teal-600 text-white shadow-xs font-bold"
                      : "bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {pill.label}
                </button>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={fetchUsers}
                disabled={loadingUsers}
                className="h-11 px-4 rounded-xl text-base border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer ml-1"
              >
                <RefreshCw className={`w-5 h-5 ${loadingUsers ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {/* Users Table Card */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-600 dark:text-slate-300 font-bold uppercase tracking-wider text-sm">
                    <th className="py-4 px-6">{language === "kh" ? "អ្នកប្រើប្រាស់" : "User Account"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "តួនាទី" : "Assigned Role"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ស្ថានភាព" : "Status"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ផ្ទៀងផ្ទាត់" : "Email Verified"}</th>
                    <th className="py-4 px-6 text-right">{language === "kh" ? "សកម្មភាព" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {loadingUsers ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-5 px-6" colSpan={5}>
                          <div className="h-12 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-14 text-center text-slate-400 text-base">
                        {fetchError || (language === "kh" ? "រកមិនឃើញគណនីអ្នកប្រើប្រាស់ទេ" : "No user accounts found")}
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const displayRoles = getSpecificDisplayRoles(u.roles);
                      const isPendingResearcher = u.researcherApplication?.status === "PENDING" && !u.roles?.includes("researcher");

                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                        >
                          {/* User Column */}
                          <td className="py-5 px-6">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-teal-500/10 text-teal-700 dark:text-teal-300 font-bold text-base flex items-center justify-center shrink-0 border border-teal-500/20">
                                {getInitials(u.displayName || u.username, u.email)}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-base sm:text-lg text-slate-900 dark:text-white truncate flex items-center gap-2.5">
                                  <span>{u.displayName || u.username || "—"}</span>
                                  {isPendingResearcher && (
                                    <span className="px-2.5 py-0.5 rounded-md bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-xs sm:text-sm font-bold">
                                      Applied
                                    </span>
                                  )}
                                </div>
                                <span className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-mono truncate block mt-0.5">
                                  {u.email || u.username}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Roles Column */}
                          <td className="py-5 px-5">
                            <div className="flex flex-wrap gap-2">
                              {displayRoles.map((role) => (
                                <span
                                  key={role}
                                  className={`px-3.5 py-1.5 rounded-full font-semibold text-sm uppercase tracking-wide border ${
                                    role === "admin"
                                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                                      : role === "researcher"
                                      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                  }`}
                                >
                                  {role}
                                </span>
                              ))}
                            </div>
                          </td>

                          {/* Status Column */}
                          <td className="py-5 px-5">
                            <span
                              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-semibold text-sm border ${
                                u.enabled
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-full ${u.enabled ? "bg-emerald-500" : "bg-rose-500"}`} />
                              <span>{u.enabled ? "Active" : "Disabled"}</span>
                            </span>
                          </td>

                          {/* Email Verified Column */}
                          <td className="py-5 px-5">
                            <span
                              className={`inline-flex items-center gap-2 font-semibold text-sm sm:text-base ${
                                u.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"
                              }`}
                            >
                              {u.emailVerified ? <CheckCircle2 className="w-5 h-5" /> : null}
                              <span>{u.emailVerified ? "Verified" : "Unverified"}</span>
                            </span>
                          </td>

                          {/* Actions Column */}
                          <td className="py-5 px-6 text-right">
                            <div className="flex items-center justify-end gap-2.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUser(u)}
                                className="h-10 px-4 rounded-xl text-sm sm:text-base border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                              >
                                {language === "kh" ? "មើលព័ត៌មាន" : "Inspect"}
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-10 w-10 p-0 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                                  >
                                    •••
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-64 rounded-2xl text-base p-2">
                                  <DropdownMenuLabel className="text-sm font-bold uppercase tracking-wider text-slate-400 px-3 py-2">
                                    {language === "kh" ? "សកម្មភាពរដ្ឋបាល" : "Governance Actions"}
                                  </DropdownMenuLabel>
                                  <DropdownMenuSeparator />

                                  {u.roles?.includes("researcher") ? (
                                    <DropdownMenuItem
                                      onClick={() => toggleResearcher(u.id, false)}
                                      className="text-rose-600 dark:text-rose-400 cursor-pointer gap-3 text-base py-2.5 px-3"
                                    >
                                      <ToggleLeft className="w-5 h-5" />
                                      <span>{language === "kh" ? "ដកសិទ្ធិ Researcher" : "Revoke Researcher"}</span>
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      onClick={() => toggleResearcher(u.id, true)}
                                      className="text-emerald-600 dark:text-emerald-400 cursor-pointer gap-3 text-base py-2.5 px-3"
                                    >
                                      <ToggleRight className="w-5 h-5" />
                                      <span>{language === "kh" ? "ផ្តល់សិទ្ធិ Researcher" : "Grant Researcher"}</span>
                                    </DropdownMenuItem>
                                  )}

                                  {u.enabled ? (
                                    <DropdownMenuItem
                                      onClick={() => toggleStatus(u.id, false)}
                                      className="text-rose-600 dark:text-rose-400 cursor-pointer gap-3 text-base py-2.5 px-3"
                                    >
                                      <UserX className="w-5 h-5" />
                                      <span>{language === "kh" ? "បិទដំណើរការគណនី" : "Disable Account"}</span>
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      onClick={() => toggleStatus(u.id, true)}
                                      className="text-emerald-600 dark:text-emerald-400 cursor-pointer gap-3 text-base py-2.5 px-3"
                                    >
                                      <UserCheck className="w-5 h-5" />
                                      <span>{language === "kh" ? "បើកដំណើរការគណនី" : "Enable Account"}</span>
                                    </DropdownMenuItem>
                                  )}

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    onClick={() => sendEmailAction(u.id, "VERIFY_EMAIL")}
                                    className="cursor-pointer gap-3 text-base py-2.5 px-3"
                                  >
                                    <Mail className="w-5 h-5" />
                                    <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់" : "Send Verify Email"}</span>
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    onClick={() => sendEmailAction(u.id, "UPDATE_PASSWORD")}
                                    className="cursor-pointer gap-3 text-base py-2.5 px-3"
                                  >
                                    <Key className="w-5 h-5" />
                                    <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្លាស់ប្តូរលេខសម្ងាត់" : "Reset Password"}</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <div className="p-5 sm:p-6 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-base text-slate-600 dark:text-slate-300">
                <span className="font-semibold">
                  {language === "kh"
                    ? `ទំព័រ ${page} នៃ ${totalPages} (${total} គណនីសរុប)`
                    : `Page ${page} of ${totalPages} (${total} total accounts)`}
                </span>

                <div className="flex items-center gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="h-10 px-4 rounded-xl text-base font-semibold cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 mr-1" />
                    <span>{language === "kh" ? "មុន" : "Prev"}</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="h-10 px-4 rounded-xl text-base font-semibold cursor-pointer"
                  >
                    <span>{language === "kh" ? "បន្ទាប់" : "Next"}</span>
                    <ChevronRight className="w-5 h-5 ml-1" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 2: AI MODELS REPOSITORY & HOT-RELOAD DEPLOYMENT
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === "models" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Active Model Live Banner */}
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-slate-900 to-[#080d1a] border border-teal-500/20 text-white shadow-xl shadow-teal-950/15 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-sm sm:text-base font-bold text-emerald-400 uppercase tracking-wider font-mono">
                  {language === "kh" ? "ម៉ូដែលកំពុងដំណើរការផ្ទាល់" : "Active Production Checkpoint"}
                </span>
                <span className="px-3 py-1 rounded-lg bg-teal-500/20 text-teal-300 font-mono text-sm font-bold">
                  PyTorch LSTM-Residual
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black font-mono tracking-tight text-white">
                {modelInfo?.model_version || "signmate-kh-v1"}
              </h2>

              <p className="text-base sm:text-lg text-slate-200 leading-relaxed font-normal">
                {language === "kh"
                  ? "ម៉ូដែលបណ្តាញប្រសាទចាត់ថ្នាក់កាយវិការក្នុងពេលជាក់ស្តែង ជាមួយការបម្លែង 21 ចំណុចកូអរដោនេ 3D"
                  : "High-accuracy spatio-temporal sign recognition engine with 21-joint 3D kinematic normalization and zero-downtime hot-reloading."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <Button
                variant="outline"
                size="sm"
                onClick={handleReload}
                disabled={reloading}
                className="h-12 px-5 rounded-xl border-slate-700 bg-slate-800/80 text-white hover:bg-slate-700 text-base font-bold gap-2.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-5 h-5 text-teal-400 ${reloading ? "animate-spin" : ""}`} />
                <span>{reloading ? (language === "kh" ? "កំពុងផ្ទុកឡើងវិញ..." : "Reloading...") : (language === "kh" ? "ផ្ទុកឡើងវិញ" : "Reload Weights")}</span>
              </Button>

              <Button
                size="sm"
                onClick={() => setIsUploadModalOpen(true)}
                className="h-12 px-6 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-base font-bold gap-2.5 cursor-pointer shadow-lg shadow-teal-900/30"
              >
                <UploadCloud className="w-5 h-5 text-emerald-200" />
                <span>{language === "kh" ? "បង្ហោះម៉ូដែលថ្មី" : "Upload New Model"}</span>
              </Button>
            </div>
          </div>

          {/* Model Metrics Stat Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-sm sm:text-base font-bold uppercase tracking-wider">
                <span>Validation Accuracy</span>
                <Award className="w-5 h-5 text-emerald-500" />
              </div>
              <div className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {modelInfo?.test_accuracy ? `${(modelInfo.test_accuracy * 100).toFixed(1)}%` : "96.8%"}
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 font-medium">Test evaluation accuracy score</p>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-sm sm:text-base font-bold uppercase tracking-wider">
                <span>Supported Classes</span>
                <Cpu className="w-5 h-5 text-cyan-500" />
              </div>
              <div className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {modelInfo?.num_classes || 10} <span className="text-lg sm:text-xl font-bold text-slate-400">Signs</span>
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 font-medium">Active classified vocabulary gestures</p>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-sm sm:text-base font-bold uppercase tracking-wider">
                <span>Feature Dimensions</span>
                <Sparkles className="w-5 h-5 text-purple-500" />
              </div>
              <div className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {modelInfo?.feature_dimension || 63}
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 font-medium">21 joints × 3D coordinates (x, y, z)</p>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
              <div className="flex items-center justify-between text-slate-500 text-sm sm:text-base font-bold uppercase tracking-wider">
                <span>Temporal Window</span>
                <Clock className="w-5 h-5 text-amber-500" />
              </div>
              <div className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {modelInfo?.frame_window || 30} <span className="text-lg sm:text-xl font-bold text-slate-400">Frames</span>
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 font-medium">Rolling landmark sequence buffer</p>
            </div>
          </div>

          {/* Model Versions Management Table */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Layers className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                  <span>{language === "kh" ? "ឃ្លាំងកំណែម៉ូដែល (Model Repository)" : "Model Versions Repository"}</span>
                </h3>
                <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-1">
                  {language === "kh"
                    ? "គ្រប់គ្រង និងផ្លាស់ប្តូរកំណែម៉ូដែលដែលកំពុងដំណើរការផ្ទាល់ក្នុងប្រព័ន្ធ (Zero-Downtime Hot-Reload)"
                    : "Inspect, switch, and deploy models with zero-downtime hot-reloading."}
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={fetchModelVersions}
                disabled={modelVersionsLoading}
                className="h-11 px-4.5 rounded-xl text-base font-bold gap-2 cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className={`w-5 h-5 ${modelVersionsLoading ? "animate-spin" : ""}`} />
                <span>{language === "kh" ? "ផ្ទុកទិន្នន័យឡើងវិញ" : "Refresh"}</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-sm">
                    <th className="py-4 px-6">{language === "kh" ? "កំណែ (Version Slug)" : "Version Slug"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ស្ថានភាព" : "Deployment Status"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ប្រភព" : "Origin"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ចំនួនថ្នាក់" : "Classes"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ភាពសុក្រឹត្យ" : "Accuracy"}</th>
                    <th className="py-4 px-6 text-right">{language === "kh" ? "សកម្មភាព" : "Deployment Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {modelVersionsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-4 px-5" colSpan={6}>
                          <div className="h-10 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : modelVersions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 text-sm">
                        {language === "kh" ? "មិនទាន់មានកំណែម៉ូដែលបន្ថែមនៅឡើយទេ" : "No additional model versions registered in repository."}
                      </td>
                    </tr>
                  ) : (
                    modelVersions.map((mv) => {
                      const isActive = mv.status === "active" || mv.version === modelInfo?.model_version;
                      const isActivating = activatingVersion === mv.version;

                      return (
                        <tr key={mv.version} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-4.5 px-6 font-mono font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            <div className="flex items-center gap-2.5">
                              <span>{mv.version}</span>
                              {isActive && (
                                <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-sm font-bold">
                                  Live Active
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4.5 px-5">
                            <span
                              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-bold text-sm border ${
                                isActive
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                              <span>{isActive ? "Active Deployment" : "Standby"}</span>
                            </span>
                          </td>
                          <td className="py-4.5 px-5 uppercase text-slate-500 dark:text-slate-400 font-mono text-sm sm:text-base font-semibold">
                            {mv.source || "upload"}
                          </td>
                          <td className="py-4.5 px-5 font-mono font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            {mv.num_classes} classes
                          </td>
                          <td className="py-4.5 px-5 font-mono font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                            {mv.test_accuracy != null ? `${(mv.test_accuracy * 100).toFixed(1)}%` : "—"}
                          </td>
                          <td className="py-4.5 px-6 text-right">
                            {isActive ? (
                              <span className="inline-flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-base">
                                <Check className="w-5 h-5" />
                                <span>Current Active</span>
                              </span>
                            ) : (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleActivateVersion(mv.version)}
                                disabled={isActivating || reloading}
                                className="h-10 px-4 text-sm sm:text-base rounded-xl border-teal-500/40 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 font-bold gap-2 cursor-pointer"
                              >
                                {isActivating ? <Loader2 className="w-4 h-4 animate-spin" /> : <ToggleRight className="w-4.5 h-4.5" />}
                                <span>{language === "kh" ? "ដំណើរការ" : "Activate & Hot-Reload"}</span>
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 3: DATASET MODEL TRAINING STUDIO ("Take Dataset & Train")
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === "training" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Training Control Banner & Trigger Card */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Flame className="w-7 h-7 text-amber-500" />
                  <span>{language === "kh" ? "ស្ទូឌីយោបង្វឹកម៉ូដែលពីសំណុំទិន្នន័យ" : "Dataset Model Training Studio"}</span>
                </h3>
                <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-1.5">
                  {language === "kh"
                    ? "ជ្រើសរើសសំណុំទិន្នន័យដែលបានផ្ទៀងផ្ទាត់ និងបង្កើតកំណែម៉ូដែលថ្មីតាមរយៈការបង្វឹកបែប Incremental Centroids"
                    : "Select verified dataset versions, extract 3D kinematic landmarks, and train new neural prototype weights."}
                </p>
              </div>

              <Badge variant="outline" className="border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-sm sm:text-base px-4 py-1.5 font-bold self-start sm:self-auto">
                Incremental Centroids Pipeline
              </Badge>
            </div>

            {/* Launch Training Form */}
            <form onSubmit={handleStartTraining} className="grid grid-cols-1 md:grid-cols-12 gap-5 items-end">
              {/* Dataset Selector */}
              <div className="md:col-span-6 space-y-2.5">
                <label className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Database className="w-5 h-5 text-teal-500" />
                  <span>{language === "kh" ? "ជ្រើសរើសសំណុំទិន្នន័យ (Published Dataset)" : "Select Dataset Version"}</span>
                </label>
                <select
                  value={selectedDatasetId}
                  onChange={(e) => setSelectedDatasetId(e.target.value)}
                  disabled={datasetsLoading || isStartingTraining}
                  className="w-full px-4.5 py-3.5 rounded-xl text-base bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer font-medium"
                >
                  {datasetsLoading ? (
                    <option value="">Loading datasets...</option>
                  ) : availableDatasets.length === 0 ? (
                    <option value="">No published datasets available</option>
                  ) : (
                    availableDatasets.map((ds) => (
                      <option key={ds.id} value={ds.id}>
                        {ds.title} ({ds.sample_count} samples • {ds.licenses || "Verified Rights"})
                      </option>
                    ))
                  )}
                </select>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                  Only published dataset versions with verified training consent are eligible.
                </p>
              </div>

              {/* Target Model Version Slug */}
              <div className="md:col-span-4 space-y-2.5">
                <label className="text-base font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-cyan-500" />
                  <span>{language === "kh" ? "ឈ្មោះកំណែម៉ូដែលថ្មី" : "Target Model Version Slug"}</span>
                </label>
                <input
                  type="text"
                  value={newModelVersionSlug}
                  onChange={(e) => setNewModelVersionSlug(e.target.value)}
                  placeholder="e.g. cadt20-v2-incremental"
                  disabled={isStartingTraining}
                  className="w-full px-4.5 py-3 rounded-xl text-base font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
                />
                <p className="text-sm text-slate-500 dark:text-slate-400 font-mono">Lowercase slug: [a-z0-9._-]</p>
              </div>

              {/* Start Training Button */}
              <div className="md:col-span-2">
                <Button
                  type="submit"
                  disabled={isStartingTraining || !selectedDatasetId || !newModelVersionSlug.trim()}
                  className="w-full h-12 sm:h-13 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-base gap-2 cursor-pointer shadow-md shadow-amber-950/20"
                >
                  {isStartingTraining ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Play className="w-5 h-5 fill-white" />
                  )}
                  <span>{isStartingTraining ? "Queuing..." : "Train Model"}</span>
                </Button>
              </div>
            </form>
          </div>

          {/* Training Pipeline & Jobs Queue Table */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Clock className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                  <span>{language === "kh" ? "ប្រវត្តិ & ជួរការងារបង្វឹកម៉ូដែល" : "Training Jobs Pipeline"}</span>
                </h3>
                <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-1">
                  Real-time status of queued, active, and completed model training runs.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={fetchTrainingData}
                disabled={trainingJobsLoading}
                className="h-11 px-4.5 rounded-xl text-base font-bold gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-5 h-5 ${trainingJobsLoading ? "animate-spin" : ""}`} />
                <span>{language === "kh" ? "ផ្ទុកទិន្នន័យឡើងវិញ" : "Refresh Queue"}</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-base">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-sm">
                    <th className="py-4 px-6">{language === "kh" ? "លេខកូដ & ម៉ូដែល" : "Job ID / Version"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "សំណុំទិន្នន័យ" : "Source Dataset"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "ស្ថានភាព" : "Job State"}</th>
                    <th className="py-4 px-5">{language === "kh" ? "កាលបរិច្ឆេទ" : "Created / Duration"}</th>
                    <th className="py-4 px-6 text-right">{language === "kh" ? "សកម្មភាព" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {trainingJobsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-4 px-6" colSpan={5}>
                          <div className="h-10 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : trainingJobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 text-base">
                        {language === "kh"
                          ? "មិនទាន់មានការងារបង្វឹកម៉ូដែលនៅឡើយទេ។ ជ្រើសរើសសំណុំទិន្នន័យខាងលើដើម្បីចាប់ផ្តើម!"
                          : "No training jobs logged yet. Select a dataset above to start your first training run!"}
                      </td>
                    </tr>
                  ) : (
                    trainingJobs.map((job) => {
                      const isSucceeded = job.state === "succeeded";
                      const isRunning = job.state === "running";
                      const isQueued = job.state === "queued";
                      const isFailed = job.state === "failed";

                      return (
                        <tr key={job.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-4.5 px-6">
                            <div className="font-mono font-bold text-base sm:text-lg text-slate-900 dark:text-white">
                              {job.model_version || "Incremental"}
                            </div>
                            <span className="text-sm text-slate-500 dark:text-slate-400 font-mono font-medium">
                              #{job.id.slice(0, 8)}
                            </span>
                          </td>

                          <td className="py-4.5 px-5">
                            <div className="text-slate-900 dark:text-white font-bold text-base sm:text-lg">
                              {job.dataset_title || "Published Dataset"}
                            </div>
                            {Boolean(job.parameters?.dataset_sample_count) && (
                              <span className="text-sm text-slate-500 dark:text-slate-400 font-mono font-medium">
                                {String(job.parameters?.dataset_sample_count)} samples
                              </span>
                            )}
                          </td>

                          <td className="py-4.5 px-5">
                            <span
                              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-bold text-sm border ${
                                isSucceeded
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : isRunning
                                  ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                  : isQueued
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              }`}
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-full ${
                                  isSucceeded
                                    ? "bg-emerald-500"
                                    : isRunning
                                    ? "bg-blue-500 animate-ping"
                                    : isQueued
                                    ? "bg-amber-500 animate-pulse"
                                    : "bg-rose-500"
                                }`}
                              />
                              <span className="capitalize">{job.state}</span>
                            </span>
                          </td>

                          <td className="py-4.5 px-5 text-slate-500 dark:text-slate-400 font-mono text-sm sm:text-base font-medium">
                            {job.created_at ? new Date(job.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                          </td>

                          <td className="py-4.5 px-6 text-right">
                            {isSucceeded && job.model_version && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleActivateVersion(job.model_version!)}
                                disabled={activatingVersion === job.model_version}
                                className="h-10 px-4 text-sm sm:text-base rounded-xl border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-bold gap-2 cursor-pointer"
                              >
                                <CheckCircle className="w-4.5 h-4.5" />
                                <span>Deploy Model</span>
                              </Button>
                            )}

                            {isFailed && (
                              <span className="text-rose-500 text-sm font-mono font-bold" title={job.error_summary || job.error || ""}>
                                Failed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: UPLOAD NEW MODEL VERSION
          ══════════════════════════════════════════════════════════════ */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-xl bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/20 shadow-xs">
                  <UploadCloud className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                    {language === "kh" ? "បង្ហោះម៉ូដែលថ្មី (Upload Model)" : "Upload Neural Model Checkpoint"}
                  </h3>
                  <p className="text-sm sm:text-base text-slate-400 mt-1">
                    Deploy pre-trained .npz / .zip model weights into the active repository
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsUploadModalOpen(false)}
                className="h-10 w-10 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            <form onSubmit={handleUploadModel} className="space-y-5">
              {/* Version Slug */}
              <div className="space-y-2">
                <label className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Version Identifier (Slug) *
                </label>
                <input
                  type="text"
                  required
                  value={uploadVersionName}
                  onChange={(e) => setUploadVersionName(e.target.value)}
                  placeholder="e.g. signmate-khmer-v2"
                  className="w-full px-4 py-3 rounded-xl text-base font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
                />
              </div>

              {/* Model File Input */}
              <div className="space-y-2">
                <label className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Model Weights Archive (.npz or .zip) *
                </label>
                <input
                  type="file"
                  required
                  accept=".npz,.zip"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full px-4 py-3 rounded-xl text-base bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white file:mr-3.5 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm sm:file:text-base file:font-bold file:bg-teal-500/10 file:text-teal-600 dark:file:text-teal-400 cursor-pointer font-medium"
                />
              </div>

              {/* Test Accuracy (Optional) */}
              <div className="space-y-2">
                <label className="text-base font-bold text-slate-700 dark:text-slate-200">
                  Validation Accuracy % (Optional)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={uploadAccuracy}
                  onChange={(e) => setUploadAccuracy(e.target.value)}
                  placeholder="e.g. 96.5"
                  className="w-full px-4 py-3 rounded-xl text-base font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="h-11 px-5 rounded-xl text-base font-bold border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={uploadingModel || !uploadFile || !uploadVersionName.trim()}
                  className="h-11 px-6 rounded-xl text-base bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-2.5 cursor-pointer shadow-sm"
                >
                  {uploadingModel ? <Loader2 className="w-5 h-5 animate-spin" /> : <UploadCloud className="w-5 h-5" />}
                  <span>{uploadingModel ? "Uploading..." : "Upload & Register"}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: USER PROFILE & RESEARCHER REVIEW INSPECTION
          ══════════════════════════════════════════════════════════════ */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-xl bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 font-black text-xl border border-teal-500/20 shadow-xs">
                  {getInitials(selectedUser.displayName || selectedUser.username, selectedUser.email)}
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    {selectedUser.displayName || selectedUser.username || "User Details"}
                  </h3>
                  <p className="text-base text-slate-400 font-mono mt-0.5">
                    {selectedUser.email || "No email associated"}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedUser(null)}
                className="h-10 w-10 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="space-y-5">
              {/* User ID block */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4.5 border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-500 uppercase tracking-wider">Keycloak Account UUID</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => copyUserId(selectedUser.id)}
                    className="h-8 px-3 text-sm gap-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer font-bold"
                  >
                    {copiedId ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedId ? "Copied" : "Copy"}</span>
                  </Button>
                </div>
                <p className="text-base font-mono text-slate-900 dark:text-white break-all select-all font-medium">
                  {selectedUser.id}
                </p>
              </div>

              {/* Identity Details Grid */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block">First Name</span>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.firstName || "—"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block">Last Name</span>
                  <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-1">
                    {selectedUser.lastName || "—"}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block">Email Verified</span>
                  <span className={`inline-flex items-center gap-2 text-base font-bold mt-1.5 ${selectedUser.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}>
                    {selectedUser.emailVerified ? <CheckCircle2 className="h-5 w-5" /> : null}
                    {selectedUser.emailVerified ? "Verified" : "Unverified"}
                  </span>
                </div>
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800">
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block">Account Status</span>
                  <span className={`inline-flex items-center gap-2 text-base font-bold mt-1.5 ${selectedUser.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                    <span className={`w-2.5 h-2.5 rounded-full ${selectedUser.enabled ? "bg-emerald-500" : "bg-rose-500"}`} />
                    {selectedUser.accountStatus || (selectedUser.enabled ? "ACTIVE" : "DISABLED")}
                  </span>
                </div>
              </div>

              {/* Roles Section */}
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/60 p-4.5 border border-slate-200 dark:border-slate-800">
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block mb-2.5">Assigned Role</span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {getSpecificDisplayRoles(selectedUser.roles).map((role) => (
                    <Badge
                      key={role}
                      variant="outline"
                      className={`rounded-full text-sm sm:text-base px-4 py-1.5 font-bold ${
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

              {/* Researcher Role Application Card */}
              {selectedUser.researcherApplication && (
                <div className="rounded-2xl bg-purple-500/[0.06] border border-purple-500/30 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <FlaskConical className="w-5 h-5 text-purple-500" />
                      <span className="text-base font-bold text-purple-700 dark:text-purple-300">
                        {language === "kh" ? "ពាក្យស្នើសុំតួនាទីអ្នកស្រាវជ្រាវ (AI Researcher)" : "Researcher Role Application"}
                      </span>
                    </div>
                    <Badge
                      className={`text-sm font-bold px-3 py-1.5 ${
                        selectedUser.researcherApplication.status === "PENDING"
                          ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                          : selectedUser.researcherApplication.status === "APPROVED"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"
                      }`}
                    >
                      {selectedUser.researcherApplication.status}
                    </Badge>
                  </div>

                  {selectedUser.researcherApplication.organization && (
                    <div className="text-base">
                      <span className="text-slate-500 font-medium">Institution / Affiliation: </span>
                      <span className="font-bold text-slate-900 dark:text-white">
                        {selectedUser.researcherApplication.organization}
                      </span>
                    </div>
                  )}

                  {selectedUser.researcherApplication.reason && (
                    <div className="text-base space-y-2">
                      <span className="text-slate-500 font-medium">Motivation & Research Purpose:</span>
                      <p className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white whitespace-pre-wrap font-sans text-base leading-relaxed">
                        {selectedUser.researcherApplication.reason}
                      </p>
                    </div>
                  )}

                  {selectedUser.researcherApplication.status === "PENDING" && !selectedUser.roles?.includes("researcher") && (
                    <Button
                      size="sm"
                      onClick={() => toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="w-full mt-2 h-12 bg-purple-600 hover:bg-purple-500 text-white font-bold text-base rounded-xl gap-2 shadow-xs cursor-pointer"
                    >
                      {actionLoading === selectedUser.id ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Check className="w-5 h-5" />
                      )}
                      <span>{language === "kh" ? "អនុម័ត & ផ្តល់សិទ្ធិ Researcher" : "Approve & Grant Researcher Role"}</span>
                    </Button>
                  )}
                </div>
              )}

              {/* Administrative Actions Section */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-500 block">Administrative Actions</span>
                <div className="grid grid-cols-2 gap-3">
                  {selectedUser.roles?.includes("researcher") ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleResearcher(selectedUser.id, false)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-rose-500 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <ToggleLeft className="h-4.5 w-4.5 mr-2" />
                      Revoke Researcher
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      <ToggleRight className="h-4.5 w-4.5 mr-2" />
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
                      className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-rose-500 border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <UserX className="h-4.5 w-4.5 mr-2" />
                      Disable Account
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleStatus(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 cursor-pointer"
                    >
                      <UserCheck className="h-4.5 w-4.5 mr-2" />
                      Enable Account
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void sendEmailAction(selectedUser.id, "VERIFY_EMAIL")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Mail className="h-4.5 w-4.5 mr-2" />
                    Send Verify Email
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void sendEmailAction(selectedUser.id, "UPDATE_PASSWORD")}
                    disabled={actionLoading === selectedUser.id}
                    className="text-sm sm:text-base h-11 sm:h-12 font-bold justify-start px-3.5 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Key className="h-4.5 w-4.5 mr-2" />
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
                className="h-11 px-6 rounded-xl text-base font-bold border-slate-300 dark:border-slate-700 cursor-pointer"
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
