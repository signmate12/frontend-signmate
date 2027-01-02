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
  Phone,
  Building2,
  Globe,
  RotateCcw,
  Terminal,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Archive,
  History,
  Inbox,
  MessageSquare,
  Send,
  Bell,
  Camera,
  Download,
} from "lucide-react";
import { LiveModelTestingModal, type ModelOption } from "./live-model-testing-modal";
import { ModelBenchmarkModal } from "./model-benchmark-modal";
import { EvaluationMatrixVisuals } from "./evaluation-matrix-visuals";
import { PredictionFeedbackTriageCard } from "./prediction-feedback-triage-card";
import { ModelDriftHealthCard } from "./model-drift-health-card";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type AdminUser,
  type AdminUserPage,
  type ActiveModelInfo as ModelInfo,
  type ModelVersionItem,
  type TrainingJobItem,
  type TrainingJobEvaluation,
  type TrainingJobEvent,
  type ModelCandidate,
  type Cadt38PromotionReport,
  type ModelReleaseItem,
  type ModelReleaseEvent,
  getAdminUsers,
  getActiveModel,
  reloadActiveModel,
  toggleUserResearcherRole,
  toggleUserAccountStatus,
  suspendUserAccount,
  sendUserEmailAction,
  listModelVersions,
  uploadModelVersion,
  setActiveModelVersion,
  deleteModelVersion,
  rollbackModelVersion,
  listModelReleases,
  getModelRelease,
  retireModelRelease,
  getModelReleaseEvents,
  listTrainingJobs,
  createTrainingJob,
  cancelTrainingJob,
  getTrainingJobEvaluation,
  getTrainingJobEvents,
  getModelCandidates,
  approveModelCandidate,
  rejectModelCandidate,
  getCadt38PromotionReport,
  type AdminContactMessage,
  getAdminContactMessages,
  deleteAdminContactMessage,
  replyToAdminContactMessage,
  sendTestNotification,
} from "@/lib/api";
import { getPublicDatasets, getAdminDatasetAlerts, type PublicDataset, type DatasetAlertItem } from "@/lib/datasets";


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

export function hasActiveUploadedModel(modelInfo: ModelInfo | null): boolean {
  return Boolean(
    modelInfo &&
      modelInfo.status === "active" &&
      modelInfo.model_version &&
      modelInfo.num_classes > 0
  );
}

export interface AdminPortalSuiteProps {
  token: string | null | undefined;
  onReloadModel?: () => void;
  isReloadingModel?: boolean;
  initialTab?: "users" | "models" | "training" | "messages";
  onTabChange?: (tab: "users" | "models" | "training" | "messages") => void;
  targetDatasetId?: string | null;
}

export function AdminPortalSuite({
  token,
  onReloadModel,
  isReloadingModel = false,
  initialTab = "users",
  onTabChange,
  targetDatasetId,
}: AdminPortalSuiteProps) {
  const { t, language } = useLanguage();

  // Navigation tab inside admin suite
  const [activeTab, setActiveTab] = useState<"users" | "models" | "training" | "messages">(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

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
  const [suspendDuration, setSuspendDuration] = useState("60");
  const [suspendReason, setSuspendReason] = useState("");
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
  const [deletingVersion, setDeletingVersion] = useState<string | null>(null);
  const [internalReloading, setInternalReloading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadVersionName, setUploadVersionName] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadAccuracy, setUploadAccuracy] = useState("");
  const [uploadingModel, setUploadingModel] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);

  const previousModel = useMemo(() => modelVersions.find((m) => m.is_previous), [modelVersions]);
  const hasActiveModel = useMemo(() => hasActiveUploadedModel(modelInfo), [modelInfo]);

  // Model Release History & Audited Retirement State
  const [modelReleases, setModelReleases] = useState<ModelReleaseItem[]>([]);
  const [modelReleasesLoading, setModelReleasesLoading] = useState(false);
  const [releaseFilter, setReleaseFilter] = useState<string>("all");
  const [selectedReleaseForEvents, setSelectedReleaseForEvents] = useState<ModelReleaseItem | null>(null);
  const [releaseEvents, setReleaseEvents] = useState<ModelReleaseEvent[] | null>(null);
  const [isReleaseEventsLoading, setIsReleaseEventsLoading] = useState(false);
  const [isReleaseEventsModalOpen, setIsReleaseEventsModalOpen] = useState(false);
  const [retiringRelease, setRetiringRelease] = useState<ModelReleaseItem | null>(null);
  const [retirementReason, setRetirementReason] = useState("");
  const [isSubmittingRetirement, setIsSubmittingRetirement] = useState(false);
  const [isRetireModalOpen, setIsRetireModalOpen] = useState(false);

  // ─────────────────────────────────────────────────────────────
  // 3. TRAINING STATE
  // ─────────────────────────────────────────────────────────────
  const [trainingJobs, setTrainingJobs] = useState<TrainingJobItem[]>([]);
  const [trainingJobsLoading, setTrainingJobsLoading] = useState(false);
  const [availableDatasets, setAvailableDatasets] = useState<PublicDataset[]>([]);
  const [datasetsLoading, setDatasetsLoading] = useState(false);
  const [selectedDatasetId, setSelectedDatasetId] = useState(targetDatasetId || "");
  const [trainingScope, setTrainingScope] = useState<"all" | "single">("all");
  const [datasetAlerts, setDatasetAlerts] = useState<DatasetAlertItem[]>([]);

  const totalCombinedSamples = useMemo(
    () => availableDatasets.reduce((sum, d) => sum + (d.sample_count || 0), 0),
    [availableDatasets]
  );
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("signmate_dismissed_dataset_alerts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const untrainedAlerts = useMemo(() => {
    const trainedIds = new Set(trainingJobs.map((j) => j.dataset_version_id).filter(Boolean));
    return datasetAlerts.filter(
      (alert) => !trainedIds.has(alert.id) && !dismissedAlertIds.includes(alert.id)
    );
  }, [datasetAlerts, trainingJobs, dismissedAlertIds]);

  const [newModelVersionSlug, setNewModelVersionSlug] = useState("");
  const [isStartingTraining, setIsStartingTraining] = useState(false);
  const [cancellingJobId, setCancellingJobId] = useState<string | null>(null);
  const [evaluatingJobId, setEvaluatingJobId] = useState<string | null>(null);
  const [evaluationData, setEvaluationData] = useState<TrainingJobEvaluation | null>(null);
  const [isEvaluationLoading, setIsEvaluationLoading] = useState(false);
  const [isEvaluationModalOpen, setIsEvaluationModalOpen] = useState(false);
  const [eventsJobId, setEventsJobId] = useState<string | null>(null);
  const [eventsData, setEventsData] = useState<TrainingJobEvent[] | null>(null);
  const [isEventsLoading, setIsEventsLoading] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [isSendingTestEmail, setIsSendingTestEmail] = useState(false);

  // Candidate Approval Queue & CADT38 Review State
  const [candidates, setCandidates] = useState<ModelCandidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidateFilter, setCandidateFilter] = useState<string>("all");
  const [approvingCandidateId, setApprovingCandidateId] = useState<string | null>(null);
  const [rejectingCandidate, setRejectingCandidate] = useState<ModelCandidate | null>(null);
  const [benchmarkingCandidate, setBenchmarkingCandidate] = useState<ModelCandidate | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmittingRejection, setIsSubmittingRejection] = useState(false);

  const [cadt38Report, setCadt38Report] = useState<Cadt38PromotionReport | null>(null);
  const [isCadt38ModalOpen, setIsCadt38ModalOpen] = useState(false);
  const [isCadt38Loading, setIsCadt38Loading] = useState(false);

  // Live Model Testing Playground State
  const [isLiveTesterOpen, setIsLiveTesterOpen] = useState(false);
  const [liveTesterModelVersion, setLiveTesterModelVersion] = useState<string>("");

  const availableTestingModels: ModelOption[] = useMemo(() => {
    const list: ModelOption[] = [];
    if (hasActiveModel && modelInfo?.model_version) {
      list.push({
        version: modelInfo.model_version,
        badge: "Active",
        accuracy: modelInfo.test_accuracy,
      });
    }
    candidates.forEach((c) => {
      if (c.model_version && !list.some((m) => m.version === c.model_version)) {
        list.push({
          version: c.model_version,
          badge: "Candidate",
          accuracy: (c.metrics as Record<string, unknown> | undefined)?.test_accuracy as number | undefined,
        });
      }
    });
    modelVersions.forEach((v) => {
      if (v.version && !list.some((m) => m.version === v.version)) {
        list.push({
          version: v.version,
          badge: hasActiveModel && v.version === modelInfo?.model_version ? "Active" : "Archived",
          accuracy: v.test_accuracy,
        });
      }
    });
    return list;
  }, [hasActiveModel, modelInfo, candidates, modelVersions]);

  const openLiveTester = (version?: string) => {
    setLiveTesterModelVersion(version || modelInfo?.model_version || "");
    setIsLiveTesterOpen(true);
  };

  // ─────────────────────────────────────────────────────────────
  // 4. CONTACT MESSAGES STATE
  // ─────────────────────────────────────────────────────────────
  const [contactMessages, setContactMessages] = useState<AdminContactMessage[]>([]);
  const [contactMessagesTotal, setContactMessagesTotal] = useState(0);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<AdminContactMessage | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  useEffect(() => {
    setReplyText("");
  }, [selectedMessage?.id]);

  const filteredMessages = useMemo(() => {
    const q = messageSearch.trim().toLowerCase();
    if (!q) return contactMessages;
    return contactMessages.filter((msg) =>
      (msg.sender_name || "").toLowerCase().includes(q) ||
      (msg.sender_email || "").toLowerCase().includes(q) ||
      (msg.subject || "").toLowerCase().includes(q) ||
      (msg.message || "").toLowerCase().includes(q)
    );
  }, [contactMessages, messageSearch]);


  useEffect(() => {
    if (targetDatasetId) {
      setSelectedDatasetId(targetDatasetId);
    }
  }, [targetDatasetId]);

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

  // Fetch Model Releases
  const fetchModelReleases = useCallback(async () => {
    if (!token) return;
    setModelReleasesLoading(true);
    try {
      const stateParam = releaseFilter === "all" ? undefined : releaseFilter;
      const releases = await listModelReleases(apiUrl, token, stateParam);
      setModelReleases(releases);
    } catch {
      // Model releases optional
    } finally {
      setModelReleasesLoading(false);
    }
  }, [token, releaseFilter]);

  // Fetch Training Data
  const fetchTrainingData = useCallback(async () => {
    if (!token) return;
    setTrainingJobsLoading(true);
    setDatasetsLoading(true);
    try {
      const [jobs, datasetPage, alerts] = await Promise.allSettled([
        listTrainingJobs(apiUrl, token),
        getPublicDatasets(apiUrl, { page: 1, limit: 50 }),
        getAdminDatasetAlerts(apiUrl, token),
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
      if (alerts.status === "fulfilled") {
        setDatasetAlerts(alerts.value.items || []);
      }
    } finally {
      setTrainingJobsLoading(false);
      setDatasetsLoading(false);
    }
  }, [token, selectedDatasetId]);

  // Candidates operations
  const fetchCandidates = useCallback(async () => {
    if (!token) return;
    setCandidatesLoading(true);
    try {
      const data = await getModelCandidates(apiUrl, token, candidateFilter === "all" ? undefined : candidateFilter);
      setCandidates(data);
    } catch (err: unknown) {
      console.warn("Failed to load candidates (upstream training service may be starting or offline):", err);
      setCandidates([]);
    } finally {
      setCandidatesLoading(false);
    }
  }, [token, candidateFilter]);

  const handleApproveCandidate = async (candidateId: string) => {
    if (!token || approvingCandidateId) return;
    setApprovingCandidateId(candidateId);
    try {
      await approveModelCandidate(apiUrl, token, candidateId);
      toast.success(
        language === "kh"
          ? "បានអនុម័តបេក្ខជនម៉ូដែលដោយជោគជ័យ!"
          : "Model candidate approved successfully with SHA-256 verified!"
      );
      await fetchCandidates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to approve candidate");
    } finally {
      setApprovingCandidateId(null);
    }
  };

  const handleRejectCandidate = async () => {
    if (!token || !rejectingCandidate || !rejectionReason.trim()) return;
    setIsSubmittingRejection(true);
    try {
      await rejectModelCandidate(apiUrl, token, rejectingCandidate.id, rejectionReason.trim());
      toast.success(
        language === "kh"
          ? "បានបដិសេធបេក្ខជនម៉ូដែល"
          : "Model candidate rejected"
      );
      setRejectingCandidate(null);
      setRejectionReason("");
      await fetchCandidates();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reject candidate");
    } finally {
      setIsSubmittingRejection(false);
    }
  };

  const handleOpenCadt38Report = async () => {
    if (!token) return;
    setIsCadt38ModalOpen(true);
    setIsCadt38Loading(true);
    try {
      const report = await getCadt38PromotionReport(apiUrl, token);
      setCadt38Report(report);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to fetch CADT38 promotion report");
    } finally {
      setIsCadt38Loading(false);
    }
  };

  // Contact Messages operations
  const fetchContactMessages = useCallback(async () => {
    if (!token) return;
    setMessagesLoading(true);
    try {
      const data = await getAdminContactMessages(apiUrl, { page: 1, limit: 100 }, token);
      setContactMessages(data.items || []);
      setContactMessagesTotal(data.total ?? (data.items || []).length);
    } catch (err: unknown) {
      console.warn("Failed to load contact messages", err);
    } finally {
      setMessagesLoading(false);
    }
  }, [token]);

  const handleDeleteContactMessage = async (messageId: string) => {
    if (!token || deletingMessageId) return;
    setDeletingMessageId(messageId);
    try {
      await deleteAdminContactMessage(apiUrl, messageId, token);
      toast.success(language === "kh" ? "បានលុបសារដោយជោគជ័យ" : "Contact message deleted successfully");
      setContactMessages((prev) => prev.filter((m) => m.id !== messageId));
      setContactMessagesTotal((prev) => Math.max(0, prev - 1));
      if (selectedMessage?.id === messageId) {
        setSelectedMessage(null);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete contact message");
    } finally {
      setDeletingMessageId(null);
    }
  };

  const handleSendReply = async () => {
    const text = replyText.trim();
    if (!token || !selectedMessage || !text || replying) return;
    setReplying(true);
    try {
      const result = await replyToAdminContactMessage(apiUrl, selectedMessage.id, text, token);
      const updated = { ...selectedMessage, reply_message: result.reply_message, replied_at: result.replied_at };
      setContactMessages((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setSelectedMessage(updated);
      setReplyText("");
      toast.success(
        language === "kh"
          ? `បានផ្ញើការឆ្លើយតបទៅ ${selectedMessage.sender_email}`
          : `Reply emailed to ${selectedMessage.sender_email}`,
      );
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setReplying(false);
    }
  };

  // Initial & Tab-switch Loads

  useEffect(() => {
    if (token) {
      fetchContactMessages();
      getAdminDatasetAlerts(apiUrl, token)
        .then((res) => {
          if (res?.items) setDatasetAlerts(res.items);
        })
        .catch(() => {});
      listTrainingJobs(apiUrl, token)
        .then((jobs) => {
          if (jobs) setTrainingJobs(jobs);
        })
        .catch(() => {});
    }
  }, [token, fetchContactMessages]);

  const hasActiveTrainingJobs = useMemo(
    () => trainingJobs.some((j) => j.state === "queued" || j.state === "running"),
    [trainingJobs]
  );

  useEffect(() => {
    if (!token || !hasActiveTrainingJobs) return;
    const interval = setInterval(async () => {
      try {
        const freshJobs = await listTrainingJobs(apiUrl, token);
        setTrainingJobs((prevJobs) => {
          let hasNewSuccess = false;
          freshJobs.forEach((newJob) => {
            const prev = prevJobs.find((p) => p.id === newJob.id);
            if (prev && (prev.state === "queued" || prev.state === "running") && newJob.state === "succeeded") {
              hasNewSuccess = true;
              toast.success(
                language === "kh"
                  ? `ការបង្វឹកម៉ូដែល ${newJob.model_version || ""} បានបញ្ចប់ដោយជោគជ័យ!`
                  : `Model training run ${newJob.model_version || ""} completed successfully!`
              );
            } else if (prev && (prev.state === "queued" || prev.state === "running") && newJob.state === "failed") {
              toast.error(
                language === "kh"
                  ? `ការបង្វឹកម៉ូដែល ${newJob.model_version || ""} បានបរាជ័យ`
                  : `Model training run ${newJob.model_version || ""} failed: ${newJob.error || newJob.error_summary || "Unknown error"}`
              );
            }
          });
          if (hasNewSuccess) {
            void fetchCandidates();
          }
          return freshJobs;
        });
      } catch {
        // silent polling catch
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [token, hasActiveTrainingJobs, language, fetchCandidates]);

  useEffect(() => {
    if (activeTab === "users") {
      fetchUsers();
    } else if (activeTab === "models") {
      fetchModel();
      fetchModelVersions();
      fetchModelReleases();
    } else if (activeTab === "training") {
      fetchTrainingData();
      fetchCandidates();
    } else if (activeTab === "messages") {
      fetchContactMessages();
    }
  }, [activeTab, fetchUsers, fetchModel, fetchModelVersions, fetchModelReleases, fetchTrainingData, fetchCandidates, fetchContactMessages]);

  useEffect(() => {
    if (activeTab === "models") {
      fetchModelReleases();
    }
  }, [activeTab, releaseFilter, fetchModelReleases]);

  useEffect(() => {
    if (activeTab === "training") {
      fetchCandidates();
    }
  }, [activeTab, candidateFilter, fetchCandidates]);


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

  const suspendStatus = async (userId: string, durationSeconds: number | null, reason?: string | null) => {
    if (!token || actionLoading) return;
    setActionLoading(userId);
    try {
      await suspendUserAccount(apiUrl, userId, durationSeconds, token, reason);
      toast.success(
        durationSeconds
          ? `Account suspended for ${durationSeconds >= 60 ? `${Math.round(durationSeconds / 60)} min` : `${durationSeconds} sec`}`
          : "Account suspended until you unsuspend it",
      );
      setSuspendReason("");
      await fetchUsers();
      if (selectedUser?.id === userId) {
        setSelectedUser((prev) => (prev ? { ...prev, enabled: false, accountStatus: "SUSPENDED", suspensionReason: reason || null } : null));
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to suspend account");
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
      await Promise.all([fetchModel(), fetchModelVersions(), fetchModelReleases()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to activate model version");
    } finally {
      setActivatingVersion(null);
    }
  };

  const handleDeleteVersion = async (version: string) => {
    if (!token) return;
    const confirmMsg =
      language === "kh"
        ? `តើអ្នកពិតជាចង់លុបកំណែម៉ូដែល "${version}" មែនទេ? សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។`
        : `Are you sure you want to delete model version "${version}"? This action cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;

    setDeletingVersion(version);
    try {
      await deleteModelVersion(apiUrl, token, version);
      toast.success(
        language === "kh"
          ? `បានលុបម៉ូដែល ${version} ដោយជោគជ័យ`
          : `Model version ${version} deleted successfully`
      );
      await Promise.all([fetchModelVersions(), fetchModelReleases()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to delete model version");
    } finally {
      setDeletingVersion(null);
    }
  };

  const handleRollbackModel = async () => {
    if (!token) return;
    const targetName = previousModel ? ` "${previousModel.version}"` : "";
    const confirmMsg =
      language === "kh"
        ? `តើអ្នកពិតជាចង់ត្រឡប់ម៉ូដែលទៅកាន់កំណែមុន${targetName}មែនទេ? ប្រព័ន្ធនឹងប្តូរម៉ូដែលផ្ទាល់ភ្លាមៗ (Zero Downtime)។`
        : `Are you sure you want to rollback to the previous model version${targetName}? The active model will be hot-reloaded immediately with zero downtime.`;
    if (!window.confirm(confirmMsg)) return;

    setRollingBack(true);
    try {
      const res = await rollbackModelVersion(apiUrl, token);
      toast.success(
        language === "kh"
          ? `បានត្រឡប់ទៅកាន់ម៉ូដែល ${res.data.version} ដោយជោគជ័យ!`
          : res.message || `Successfully rolled back to model ${res.data.version}!`
      );
      await Promise.all([fetchModel(), fetchModelVersions(), fetchModelReleases()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to rollback model");
    } finally {
      setRollingBack(false);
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
      toast.error(language === "kh" ? "សូមជ្រើសរើសឯកសារម៉ូដែល (.npz ឬ .onnx)" : "Please select a model weight file (.npz or .onnx)");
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
      await Promise.all([fetchModel(), fetchModelVersions(), fetchModelReleases()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to upload model");
    } finally {
      setUploadingModel(false);
    }
  };

  const handleOpenReleaseEvents = async (rel: ModelReleaseItem) => {
    setSelectedReleaseForEvents(rel);
    setIsReleaseEventsModalOpen(true);
    setIsReleaseEventsLoading(true);
    setReleaseEvents(null);
    try {
      const events = await getModelReleaseEvents(apiUrl, rel.id, token || undefined);
      setReleaseEvents(events);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load release audit events");
    } finally {
      setIsReleaseEventsLoading(false);
    }
  };

  const handleOpenRetireModal = (rel: ModelReleaseItem) => {
    setRetiringRelease(rel);
    setRetirementReason("");
    setIsRetireModalOpen(true);
  };

  const handleRetireRelease = async () => {
    if (!retiringRelease || !token) return;
    const trimmed = retirementReason.trim();
    if (!trimmed) {
      toast.error(language === "kh" ? "សូមបញ្ចូលមូលហេតុនៃការចូលនិវត្តន៍" : "Please provide a retirement reason");
      return;
    }
    setIsSubmittingRetirement(true);
    try {
      const res = await retireModelRelease(apiUrl, token, retiringRelease.id, { reason: trimmed });
      toast.success(res.message || (language === "kh" ? "បានដាក់ឱ្យចូលនិវត្តន៍ដោយជោគជ័យ" : "Model release retired successfully"));
      setIsRetireModalOpen(false);
      setRetiringRelease(null);
      setRetirementReason("");
      await Promise.all([fetchModelReleases(), fetchModelVersions()]);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to retire model release");
    } finally {
      setIsSubmittingRetirement(false);
    }
  };

  // Training Actions
  const handleStartTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (trainingScope === "single" && !selectedDatasetId) {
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
      const payload = trainingScope === "all"
        ? {
            train_all: true,
            dataset_version_ids: availableDatasets.map((d) => d.id),
            model_version: cleanSlug,
          }
        : {
            dataset_version_id: selectedDatasetId,
            model_version: cleanSlug,
          };
      const job = await createTrainingJob(apiUrl, token, payload);
      toast.success(
        language === "kh"
          ? `ដំណើរការបង្វឹក ${cleanSlug} (${trainingScope === "all" ? "សំណុំទិន្នន័យទាំងអស់" : "សំណុំទិន្នន័យតែមួយ"}) ត្រូវបានដាក់ក្នុងជួរ (Queued)!`
          : `Training run queued for ${cleanSlug} (${trainingScope === "all" ? "All Datasets" : "Single Dataset"} • Job #${job.id.slice(0, 8)})`
      );
      setNewModelVersionSlug("");
      await fetchTrainingData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to queue training job");
    } finally {
      setIsStartingTraining(false);
    }
  };

  const handleCancelTraining = async (jobId: string) => {
    if (!token || cancellingJobId) return;
    setCancellingJobId(jobId);
    try {
      await cancelTrainingJob(apiUrl, token, jobId);
      toast.success(
        language === "kh"
          ? "ការងារបង្វឹកត្រូវបានបោះបង់ដោយជោគជ័យ!"
          : "Training job cancelled successfully!"
      );
      await fetchTrainingData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel training job");
    } finally {
      setCancellingJobId(null);
    }
  };

  const handleOpenEvaluation = async (jobId: string) => {
    if (!token) return;
    setEvaluatingJobId(jobId);
    setIsEvaluationLoading(true);
    setIsEvaluationModalOpen(true);
    setEvaluationData(null);
    try {
      const data = await getTrainingJobEvaluation(apiUrl, token, jobId);
      setEvaluationData(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load evaluation");
      setIsEvaluationModalOpen(false);
    } finally {
      setIsEvaluationLoading(false);
      setEvaluatingJobId(null);
    }
  };

  const handleOpenEvents = async (jobId: string) => {
    if (!token) return;
    setEventsJobId(jobId);
    setIsEventsLoading(true);
    setIsEventsModalOpen(true);
    setEventsData(null);
    try {
      const data = await getTrainingJobEvents(apiUrl, token, jobId);
      setEventsData(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load job events");
    } finally {
      setIsEventsLoading(false);
    }
  };

  const handleRefreshEvents = async () => {
    if (!token || !eventsJobId) return;
    setIsEventsLoading(true);
    try {
      const data = await getTrainingJobEvents(apiUrl, token, eventsJobId);
      setEventsData(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh job events");
    } finally {
      setIsEventsLoading(false);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-teal-600 dark:text-teal-400" />
            <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងរដ្ឋបាល" : "System Administration Suite"}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {language === "kh"
              ? "គ្រប់គ្រងអ្នកប្រើប្រាស់ ឃ្លាំងម៉ូដែល AI ការបង្វឹកពីសំណុំទិន្នន័យ និងសិទ្ធិប្រព័ន្ធ"
              : "User governance, AI model versioning, dataset-driven training pipeline, and role authorization."}
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setActiveTab("users");
              onTabChange?.("users");
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "users"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "អ្នកប្រើប្រាស់" : "Users & Roles"}</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200/60 dark:bg-slate-700 font-mono">
              {total}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("models");
              onTabChange?.("models");
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "models"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ឃ្លាំងម៉ូដែល" : "Models & Deploy"}</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("training");
              onTabChange?.("training");
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "training"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            <span>{language === "kh" ? "ការបង្វឹកម៉ូដែល" : "Dataset Training"}</span>
            {untrainedAlerts.length > 0 ? (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-500 text-white font-mono font-bold animate-pulse">
                NEW
              </span>
            ) : trainingJobs.some((j) => j.state === "running") ? (
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("messages");
              onTabChange?.("messages");
            }}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === "messages"
                ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs border border-slate-200/60 dark:border-slate-700/60"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-teal-500" />
            <span>{language === "kh" ? "សារពីអ្នកប្រើ" : "Direct Messages"}</span>
            {contactMessagesTotal > 0 && (
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-teal-100 dark:bg-teal-900/60 text-teal-700 dark:text-teal-300 font-mono font-bold">
                {contactMessagesTotal}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          ADMIN IN-APP ALERT FOR NEW DATASETS
          ───────────────────────────────────────────────────────────── */}
      {untrainedAlerts.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-transparent flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  {language === "kh" ? "សំណុំទិន្នន័យថ្មីត្រូវបានផ្ទុកឡើង" : "New Training-Ready Dataset Available"}
                </span>
                <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20 font-bold">
                  {untrainedAlerts.length} {untrainedAlerts.length === 1 ? "New" : "New Datasets"}
                </Badge>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5">
                <span className="font-semibold text-slate-900 dark:text-white">{untrainedAlerts[0].title}</span>
                {" "}({untrainedAlerts[0].sample_count} {language === "kh" ? "គំរូ" : "samples"} • {language === "kh" ? "បានផ្ទៀងផ្ទាត់រួចរាល់" : "Verified by"} {untrainedAlerts[0].contributor}) {language === "kh" ? "គឺរួចរាល់សម្រាប់ការបង្វឹកម៉ូដែលថ្មី។" : "is validated and ready to train a new model version."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
            <Button
              size="sm"
              onClick={() => {
                setSelectedDatasetId(untrainedAlerts[0].id);
                if (!newModelVersionSlug) {
                  setNewModelVersionSlug(`cadt20-${untrainedAlerts[0].title.toLowerCase().replace(/[^a-z0-9]/g, "-").slice(0, 15)}`);
                }
                setActiveTab("training");
                onTabChange?.("training");
              }}
              className="h-8 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-1.5 cursor-pointer shadow-sm"
            >
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>{language === "kh" ? "បង្វឹកឥឡូវនេះ" : "Train Model Now"}</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={isSendingTestEmail}
              onClick={async () => {
                if (!token) return;
                setIsSendingTestEmail(true);
                try {
                  const res = await sendTestNotification(apiUrl, token, "dataset");
                  if (res.delivered) {
                    toast.success(
                      language === "kh"
                        ? "អ៊ីមែលជូនដំណឹងសាកល្បងត្រូវបានបញ្ជូនដោយជោគជ័យ!"
                        : `Test alert email delivered to ${res.recipient}!`
                    );
                  } else {
                    toast.info(
                      language === "kh"
                        ? "មិនទាន់បានកំណត់រចនាសម្ព័ន្ធម៉ាស៊ីនបម្រើ SMTP នៅឡើយទេ។"
                        : "SMTP host not configured on backend; check SMTP settings."
                    );
                  }
                } catch (err: unknown) {
                  toast.error((err instanceof Error ? err.message : "") || "Failed to dispatch test alert email");
                } finally {
                  setIsSendingTestEmail(false);
                }
              }}
              className="h-8 px-2.5 rounded-xl border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 text-xs font-semibold gap-1.5 cursor-pointer"
              title={language === "kh" ? "សាកល្បងផ្ញើអ៊ីមែលជូនដំណឹង" : "Test automated email alert dispatch"}
            >
              {isSendingTestEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{language === "kh" ? "សាកល្បងអ៊ីមែល" : "Test Email"}</span>
            </Button>
            <button
              type="button"
              onClick={() => {
                const newDismissed = [...dismissedAlertIds, untrainedAlerts[0].id];
                setDismissedAlertIds(newDismissed);
                try {
                  localStorage.setItem("signmate_dismissed_dataset_alerts", JSON.stringify(newDismissed));
                } catch {}
              }}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              title={language === "kh" ? "បិទការជូនដំណឹង" : "Dismiss alert"}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 1: USER ACCOUNTS & ROLES GOVERNANCE
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === "users" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={language === "kh" ? "ស្វែងរកតាមឈ្មោះ ឬអ៊ីមែល..." : "Search users by name, username, or email..."}
                className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            {/* Role Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    roleFilter === pill.value
                      ? "bg-teal-600 text-white shadow-xs"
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
                className="h-8 px-2.5 rounded-xl text-xs border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer ml-1"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingUsers ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {/* Users Table Card */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">{language === "kh" ? "អ្នកប្រើប្រាស់" : "User Account"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "តួនាទី" : "Assigned Role"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាព" : "Status"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ផ្ទៀងផ្ទាត់" : "Email Verified"}</th>
                    <th className="py-3 px-5 text-right">{language === "kh" ? "សកម្មភាព" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {loadingUsers ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3 px-5" colSpan={5}>
                          <div className="h-9 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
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
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-300 font-bold text-xs flex items-center justify-center shrink-0 border border-teal-500/20 overflow-hidden">
                                {u.imageUrl ? (
                                  <img src={u.imageUrl} alt={u.displayName || "User"} className="w-full h-full object-cover" />
                                ) : (
                                  getInitials(u.displayName || u.username, u.email)
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                                  <span>{u.displayName || u.username || "—"}</span>
                                  {u.publicUsername && (
                                    <span className="text-[11px] font-normal text-emerald-600 dark:text-emerald-400 font-mono">
                                      @{u.publicUsername}
                                    </span>
                                  )}
                                  {isPendingResearcher && (
                                    <span className="px-1.5 py-0.2 rounded-md bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-[10px] font-bold">
                                      Applied
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
                                  <span className="font-mono">{u.email || u.username}</span>
                                  {(u.organization || u.phoneNumber) && (
                                    <>
                                      <span>·</span>
                                      <span className="truncate">{u.organization || u.phoneNumber}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Roles Column */}
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {displayRoles.map((role) => (
                                <span
                                  key={role}
                                  className={`px-2.5 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-wide border ${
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
                          <td className="py-3.5 px-4">
                            <span
                              title={u.accountStatus === "SUSPENDED" && u.suspensionReason ? `Reason: ${u.suspensionReason}` : undefined}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] border ${
                                u.accountStatus === "SUSPENDED"
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                  : u.enabled
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  u.accountStatus === "SUSPENDED"
                                    ? "bg-amber-500 animate-pulse"
                                    : u.enabled
                                    ? "bg-emerald-500"
                                    : "bg-rose-500"
                                }`}
                              />
                              <span>
                                {u.accountStatus === "SUSPENDED"
                                  ? "Suspended"
                                  : u.enabled
                                  ? "Active"
                                  : "Disabled"}
                              </span>
                            </span>
                          </td>

                          {/* Email Verified Column */}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1 font-medium text-[11px] ${
                                u.emailVerified ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"
                              }`}
                            >
                              {u.emailVerified ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                              <span>{u.emailVerified ? "Verified" : "Unverified"}</span>
                            </span>
                          </td>

                          {/* Actions Column */}
                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setSelectedUser(u)}
                                className="h-7 px-2.5 rounded-xl text-xs border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 cursor-pointer"
                              >
                                {language === "kh" ? "មើលព័ត៌មាន" : "Inspect"}
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 w-7 p-0 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                                  >
                                    •••
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48 rounded-2xl text-xs">
                                  <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {language === "kh" ? "សកម្មភាពរដ្ឋបាល" : "Governance Actions"}
                                  </DropdownMenuLabel>
                                  <DropdownMenuSeparator />

                                  {u.roles?.includes("researcher") ? (
                                    <DropdownMenuItem
                                      onClick={() => toggleResearcher(u.id, false)}
                                      className="text-rose-600 dark:text-rose-400 cursor-pointer gap-2"
                                    >
                                      <ToggleLeft className="w-3.5 h-3.5" />
                                      <span>{language === "kh" ? "ដកសិទ្ធិ Researcher" : "Revoke Researcher"}</span>
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      onClick={() => toggleResearcher(u.id, true)}
                                      className="text-emerald-600 dark:text-emerald-400 cursor-pointer gap-2"
                                    >
                                      <ToggleRight className="w-3.5 h-3.5" />
                                      <span>{language === "kh" ? "ផ្តល់សិទ្ធិ Researcher" : "Grant Researcher"}</span>
                                    </DropdownMenuItem>
                                  )}

                                  {u.enabled ? (
                                    <DropdownMenuItem
                                      onClick={() => toggleStatus(u.id, false)}
                                      className="text-rose-600 dark:text-rose-400 cursor-pointer gap-2"
                                    >
                                      <UserX className="w-3.5 h-3.5" />
                                      <span>{language === "kh" ? "បិទដំណើរការគណនី" : "Disable Account"}</span>
                                    </DropdownMenuItem>
                                  ) : (
                                    <DropdownMenuItem
                                      onClick={() => toggleStatus(u.id, true)}
                                      className="text-emerald-600 dark:text-emerald-400 cursor-pointer gap-2"
                                    >
                                      <UserCheck className="w-3.5 h-3.5" />
                                      <span>{language === "kh" ? "បើកដំណើរការគណនី" : "Enable Account"}</span>
                                    </DropdownMenuItem>
                                  )}

                                  <DropdownMenuSeparator />

                                  <DropdownMenuItem
                                    onClick={() => sendEmailAction(u.id, "VERIFY_EMAIL")}
                                    className="cursor-pointer gap-2"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                    <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់" : "Send Verify Email"}</span>
                                  </DropdownMenuItem>

                                  <DropdownMenuItem
                                    onClick={() => sendEmailAction(u.id, "UPDATE_PASSWORD")}
                                    className="cursor-pointer gap-2"
                                  >
                                    <Key className="w-3.5 h-3.5" />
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
              <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span>
                  {language === "kh"
                    ? `ទំព័រ ${page} នៃ ${totalPages} (${total} គណនីសរុប)`
                    : `Page ${page} of ${totalPages} (${total} total accounts)`}
                </span>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="h-8 px-2.5 rounded-xl text-xs cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 mr-1" />
                    <span>{language === "kh" ? "មុន" : "Prev"}</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="h-8 px-2.5 rounded-xl text-xs cursor-pointer"
                  >
                    <span>{language === "kh" ? "បន្ទាប់" : "Next"}</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-1" />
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
          <div className="p-6 sm:p-7 rounded-2xl bg-card border border-border text-foreground shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
            {hasActiveModel && modelInfo ? (
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-semibold text-primary uppercase tracking-wider font-mono">
                    {language === "kh" ? "ម៉ូដែលកំពុងដំណើរការផ្ទាល់" : "Active Production Checkpoint"}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 font-mono text-[11px]">
                    Centroid NPZ Classifier (cosine similarity)
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-foreground">
                  {modelInfo.model_version}
                </h2>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {language === "kh"
                    ? "ម៉ូដែលបណ្តាញប្រសាទចាត់ថ្នាក់កាយវិការក្នុងពេលជាក់ស្តែង ជាមួយការបម្លែង 21 ចំណុចកូអរដោនេ 3D"
                    : "High-accuracy spatio-temporal sign recognition engine with 21-joint 3D kinematic normalization and zero-downtime hot-reloading."}
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider font-mono">
                    {language === "kh" ? "មិនទាន់មានម៉ូដែលត្រូវបានបង្ហោះ" : "No Model Uploaded"}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  {language === "kh" ? "មិនទាន់មានម៉ូដែលសកម្មនៅឡើយទេ" : "No Active Model Deployed"}
                </h2>

                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {language === "kh"
                    ? "សូមបង្ហោះឯកសារម៉ូដែល .npz ឬ .onnx ដែលបានបង្វឹករួច ដើម្បីបើកដំណើរការការសម្គាល់កាយវិការផ្ទាល់ ភាពសុក្រឹត្យ និងទិន្នន័យវាស់ស្ទង់ម៉ូដែល។"
                    : "Upload a trained .npz or .onnx model package to enable live sign recognition, validation accuracy, and model metrics."}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {hasActiveModel && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleReload}
                  disabled={reloading}
                  className="h-10 px-4 rounded-xl border-border bg-background text-foreground hover:bg-muted text-xs font-semibold gap-2 cursor-pointer shadow-xs"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-primary ${reloading ? "animate-spin" : ""}`} />
                  <span>{reloading ? (language === "kh" ? "កំពុងផ្ទុកឡើងវិញ..." : "Reloading...") : (language === "kh" ? "ផ្ទុកឡើងវិញ" : "Reload Weights")}</span>
                </Button>
              )}

              <Button
                size="sm"
                onClick={() => setIsUploadModalOpen(true)}
                className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-2 cursor-pointer shadow-xs"
              >
                <UploadCloud className="w-4 h-4" />
                <span>{language === "kh" ? "បង្ហោះម៉ូដែលថ្មី" : "Upload New Model"}</span>
              </Button>

              {hasActiveModel && modelInfo && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openLiveTester(modelInfo.model_version)}
                  className="h-10 px-4 rounded-xl border-primary/30 bg-primary/10 hover:bg-primary/15 text-primary text-xs font-bold gap-2 cursor-pointer shadow-xs"
                >
                  <Camera className="w-4 h-4" />
                  <span>{language === "kh" ? "សាកល្បងផ្ទាល់ជាមួយកាមេរ៉ា" : "Live Camera Test"}</span>
                </Button>
              )}

              {previousModel && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRollbackModel}
                  disabled={rollingBack || reloading}
                  className="h-10 px-4 rounded-xl border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold gap-2 cursor-pointer shadow-xs"
                >
                  {rollingBack ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>
                    {rollingBack
                      ? (language === "kh" ? "កំពុងត្រឡប់..." : "Rolling back...")
                      : (language === "kh" ? `ត្រឡប់ទៅ ${previousModel.version}` : `Rollback to ${previousModel.version}`)}
                  </span>
                </Button>
              )}
            </div>
          </div>

          {/* Model Metrics Stat Grid (only shown when a real model is uploaded & active) */}
          {hasActiveModel && modelInfo && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-card border border-border shadow-xs">
                <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <span>Validation Accuracy</span>
                  <Award className="w-4 h-4 text-primary" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground font-mono">
                  {modelInfo.test_accuracy != null ? `${(modelInfo.test_accuracy * 100).toFixed(1)}%` : "—"}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {modelInfo.test_accuracy != null ? "Test evaluation accuracy score" : "Not reported in model metadata"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-card border border-border shadow-xs">
                <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <span>Supported Classes</span>
                  <Cpu className="w-4 h-4 text-primary" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground font-mono">
                  {modelInfo.num_classes} <span className="text-sm font-medium text-muted-foreground">Signs</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Active classified vocabulary gestures</p>
              </div>

              <div className="p-4 rounded-2xl bg-card border border-border shadow-xs">
                <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <span>Feature Dimensions</span>
                  <Sparkles className="w-4 h-4 text-primary" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground font-mono">
                  {modelInfo.feature_dimension || "—"}
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">21 joints × 3D coordinates (x, y, z)</p>
              </div>

              <div className="p-4 rounded-2xl bg-card border border-border shadow-xs">
                <div className="flex items-center justify-between text-muted-foreground text-[11px] font-semibold uppercase tracking-wider">
                  <span>Temporal Window</span>
                  <Clock className="w-4 h-4 text-primary" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground font-mono">
                  {modelInfo.frame_window || "—"} <span className="text-sm font-medium text-muted-foreground">Frames</span>
                </div>
                <p className="text-[11px] text-muted-foreground mt-0.5">Rolling landmark sequence buffer</p>
              </div>
            </div>
          )}

          {/* Model Versions Management Table */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>{language === "kh" ? "ឃ្លាំងកំណែម៉ូដែល (Model Repository)" : "Model Versions Repository"}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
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
                className="h-8 px-3 rounded-xl text-xs gap-1.5 cursor-pointer self-start sm:self-auto"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${modelVersionsLoading ? "animate-spin" : ""}`} />
                <span>{language === "kh" ? "ផ្ទុកទិន្នន័យឡើងវិញ" : "Refresh"}</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">{language === "kh" ? "កំណែ (Version Slug)" : "Version Slug"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាព" : "Deployment Status"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ប្រភព" : "Origin"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ចំនួនថ្នាក់" : "Classes"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ភាពសុក្រឹត្យ" : "Accuracy"}</th>
                    <th className="py-3 px-5 text-right">{language === "kh" ? "សកម្មភាព" : "Deployment Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {modelVersionsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3 px-5" colSpan={6}>
                          <div className="h-9 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : modelVersions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        {language === "kh" ? "មិនទាន់មានកំណែម៉ូដែលបន្ថែមនៅឡើយទេ" : "No additional model versions registered in repository."}
                      </td>
                    </tr>
                  ) : (
                    modelVersions.map((mv) => {
                      const isActive = mv.status === "active" || mv.version === modelInfo?.model_version;
                      const isActivating = activatingVersion === mv.version;

                      return (
                        <tr key={mv.version} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-3.5 px-5 font-mono font-bold text-slate-900 dark:text-white">
                            <div className="flex items-center gap-2">
                              <span>{mv.version}</span>
                              {isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                  Live Active
                                </span>
                              )}
                              {mv.is_previous && !isActive && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                                  {language === "kh" ? "កំណែមុន (Rollback)" : "Previous Target"}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] border ${
                                isActive
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                              <span>{isActive ? "Active Deployment" : "Standby"}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-4 uppercase text-slate-500 font-mono text-[11px]">
                            {mv.source || "upload"}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-900 dark:text-white">
                            {mv.num_classes} classes
                          </td>
                          <td className="py-3.5 px-4 font-mono text-slate-900 dark:text-white">
                            {mv.test_accuracy != null ? `${(mv.test_accuracy * 100).toFixed(1)}%` : "—"}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {isActive ? (
                              <div className="flex items-center justify-end gap-2">
                                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Current Active</span>
                                </span>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openLiveTester(mv.version)}
                                  className="h-7 text-xs rounded-xl border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-semibold gap-1.5 cursor-pointer"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "សាកល្បង" : "Test Live"}</span>
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openLiveTester(mv.version)}
                                  className="h-7 text-xs rounded-xl border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-semibold gap-1.5 cursor-pointer"
                                  title={language === "kh" ? "សាកល្បងជាមួយកាមេរ៉ា" : "Live Camera Test"}
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "សាកល្បង" : "Test Live"}</span>
                                </Button>

                                {mv.is_previous ? (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={handleRollbackModel}
                                    disabled={rollingBack || reloading || isActivating || deletingVersion === mv.version}
                                    className="h-7 text-xs rounded-xl border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 font-semibold gap-1.5 cursor-pointer"
                                  >
                                    {rollingBack ? <Loader2 className="w-3 h-3 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                                    <span>{language === "kh" ? "ត្រឡប់ទៅវិញ" : "Rollback to This"}</span>
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleActivateVersion(mv.version)}
                                    disabled={isActivating || reloading || deletingVersion === mv.version || rollingBack}
                                    className="h-7 text-xs rounded-xl border-teal-500/40 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 font-semibold gap-1.5 cursor-pointer"
                                  >
                                    {isActivating ? <Loader2 className="w-3 h-3 animate-spin" /> : <ToggleRight className="w-3.5 h-3.5" />}
                                    <span>{language === "kh" ? "ដំណើរការ" : "Activate & Hot-Reload"}</span>
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleDeleteVersion(mv.version)}
                                  disabled={deletingVersion === mv.version || isActivating || reloading || rollingBack}
                                  className="h-7 text-xs rounded-xl border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold gap-1.5 cursor-pointer"
                                  title={language === "kh" ? "លុបកំណែម៉ូដែល" : "Delete model version"}
                                >
                                  {deletingVersion === mv.version ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                  <span>{language === "kh" ? "លុប" : "Delete"}</span>
                                </Button>
                              </div>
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

          {/* Model Release History & Audited Retirement */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>{language === "kh" ? "ប្រវត្តិកំណែម៉ូដែល និងការចូលនិវត្តន៍ (Release Audit Ledger)" : "Model Release History & Audited Retirement"}</span>
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-mono border-slate-300 dark:border-slate-700">
                    Audit Invariant
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === "kh"
                    ? "កត់ត្រាព្រឹត្តិការណ៍ប្តូរកំណែទាំងអស់ (Activated, Superseded, Rolled Back, Retired) និងគោលនយោបាយចូលនិវត្តន៍ដែលមានហេតុផលច្បាស់លាស់។"
                    : "Track immutable model lifecycle milestones (activated, superseded, rolled_back, retired) with retention audit enforcement."}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800 text-[11px]">
                  {(["all", "active", "superseded", "rolled_back", "retired"] as const).map((filterKey) => (
                    <button
                      key={filterKey}
                      type="button"
                      onClick={() => setReleaseFilter(filterKey)}
                      className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                        releaseFilter === filterKey
                          ? "bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs"
                          : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {filterKey === "all"
                        ? "All"
                        : filterKey === "active"
                        ? "Active"
                        : filterKey === "superseded"
                        ? "Superseded"
                        : filterKey === "rolled_back"
                        ? "Rolled Back"
                        : "Retired"}
                    </button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchModelReleases}
                  disabled={modelReleasesLoading}
                  className="h-8 px-2.5 rounded-xl text-xs gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${modelReleasesLoading ? "animate-spin" : ""}`} />
                  <span>{language === "kh" ? "ផ្ទុកឡើងវិញ" : "Refresh"}</span>
                </Button>

                {modelReleases.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const headers = ["id", "model_version", "state", "source", "num_classes", "test_accuracy", "events_count", "created_at", "retirement_reason"];
                      const rows = modelReleases.map((r) => [
                        r.id,
                        r.model_version,
                        r.state,
                        r.source,
                        r.num_classes ?? "",
                        r.test_accuracy ?? "",
                        r.events_count,
                        r.created_at,
                        `"${(r.retirement_reason || "").replace(/"/g, '""')}"`,
                      ]);
                      const csv = "\uFEFF" + [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
                      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "signmate-model-release-audit.csv";
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success(language === "kh" ? "បានទាញយករបាយការណ៍ប្រវត្តិកំណែ CSV" : "Model release audit CSV exported");
                    }}
                    className="h-8 px-2.5 rounded-xl text-xs gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{language === "kh" ? "ទាញយក CSV" : "Export CSV"}</span>
                  </Button>
                )}

              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">{language === "kh" ? "កំណែ និងកូដសម្គាល់" : "Release & ID"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាពវដ្តជីវិត" : "Lifecycle State"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ប្រភព" : "Source"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ភាពសុក្រឹត្យ" : "Accuracy & Classes"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ព្រឹត្តិការណ៍សវនកម្ម" : "Audit Events"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "កាលបរិច្ឆេទ & មូលហេតុ" : "Milestone & Reason"}</th>
                    <th className="py-3 px-5 text-right">{language === "kh" ? "សកម្មភាព" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {modelReleasesLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3.5 px-5" colSpan={7}>
                          <div className="h-9 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : modelReleases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400 text-xs">
                        {language === "kh" ? "មិនទាន់មានកំណែម៉ូដែលនៅក្នុងបញ្ជីនៅឡើយទេ" : "No model releases matching current filter."}
                      </td>
                    </tr>
                  ) : (
                    modelReleases.map((rel) => {
                      const isActive = rel.state === "active";
                      const isRetired = rel.state === "retired";
                      const isRolledBack = rel.state === "rolled_back";

                      return (
                        <tr key={rel.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-3.5 px-5 font-mono">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <span>{rel.model_version}</span>
                                {isActive && (
                                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[9px] font-bold">
                                    Active
                                  </span>
                                )}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                ID: {rel.id.slice(0, 8)}...{rel.id.slice(-4)}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] border ${
                                isActive
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                  : isRetired
                                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                  : isRolledBack
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isActive
                                    ? "bg-emerald-500 animate-pulse"
                                    : isRetired
                                    ? "bg-rose-500"
                                    : isRolledBack
                                    ? "bg-amber-500"
                                    : "bg-slate-400"
                                }`}
                              />
                              <span className="capitalize">{rel.state.replace("_", " ")}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 uppercase text-slate-500 font-mono text-[11px]">
                            {rel.source || "training"}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-slate-900 dark:text-white">
                            <div>{rel.test_accuracy != null ? `${(rel.test_accuracy * 100).toFixed(1)}%` : "—"}</div>
                            <div className="text-[10px] text-slate-400">{rel.num_classes ?? 0} classes</div>
                          </td>

                          <td className="py-3.5 px-4">
                            <Badge variant="secondary" className="text-[10px] font-mono">
                              {rel.events_count ?? 0} {rel.events_count === 1 ? "event" : "events"}
                            </Badge>
                          </td>

                          <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                            {isRetired ? (
                              <div className="space-y-0.5">
                                <div className="text-[10px] text-rose-500 font-medium">
                                  Retired {rel.retired_at ? new Date(rel.retired_at).toLocaleDateString() : ""}
                                </div>
                                <div className="text-[11px] italic truncate" title={rel.retirement_reason || ""}>
                                  &quot;{rel.retirement_reason || "No reason given"}&quot;
                                </div>
                              </div>
                            ) : rel.activated_at ? (
                              <span className="text-[11px] text-slate-500 font-mono">
                                Activated {new Date(rel.activated_at).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400 font-mono">
                                Created {new Date(rel.created_at).toLocaleDateString()}
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenReleaseEvents(rel)}
                                className="h-7 text-xs rounded-xl border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold gap-1.5 cursor-pointer"
                                title="View chronological audit event stream"
                              >
                                <History className="w-3 h-3 text-teal-500" />
                                <span>Audit Events</span>
                              </Button>

                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenRetireModal(rel)}
                                disabled={isActive || isRetired}
                                className={`h-7 text-xs rounded-xl font-semibold gap-1.5 ${
                                  isActive
                                    ? "opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 text-slate-400"
                                    : isRetired
                                    ? "opacity-40 cursor-not-allowed border-slate-200 dark:border-slate-800 text-slate-400"
                                    : "border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                }`}
                                title={
                                  isActive
                                    ? "Active model cannot be retired (409 Conflict policy)"
                                    : isRetired
                                    ? "Model release already retired"
                                    : "Retire this model release under retention policy"
                                }
                              >
                                <Archive className="w-3 h-3 text-rose-500" />
                                <span>{isRetired ? "Retired" : "Retire"}</span>
                              </Button>
                            </div>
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
          <div className="p-6 rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Flame className="w-5 h-5 text-amber-500" />
                  <span>{language === "kh" ? "ស្ទូឌីយោបង្វឹកម៉ូដែលពីសំណុំទិន្នន័យ" : "Dataset Model Training Studio"}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === "kh"
                    ? "ជ្រើសរើសសំណុំទិន្នន័យដែលបានផ្ទៀងផ្ទាត់ និងបង្កើតកំណែម៉ូដែលថ្មីតាមរយៈការបង្វឹកបែប Incremental Centroids"
                    : "Select verified dataset versions, extract 3D kinematic landmarks, and train new neural prototype weights."}
                </p>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSendingTestEmail}
                  onClick={async () => {
                    if (!token) return;
                    setIsSendingTestEmail(true);
                    try {
                      const res = await sendTestNotification(apiUrl, token, "training");
                      if (res.delivered) {
                        toast.success(
                          language === "kh"
                            ? "អ៊ីមែលជូនដំណឹងសាកល្បងត្រូវបានបញ្ជូនដោយជោគជ័យ!"
                            : `Test training notification delivered to ${res.recipient}!`
                        );
                      } else {
                        toast.info(
                          language === "kh"
                            ? "មិនទាន់បានកំណត់រចនាសម្ព័ន្ធម៉ាស៊ីនបម្រើ SMTP នៅឡើយទេ។"
                            : "SMTP host not configured on backend; check backend SMTP settings."
                        );
                      }
                    } catch (err: unknown) {
                      toast.error((err instanceof Error ? err.message : "") || "Failed to dispatch test notification");
                    } finally {
                      setIsSendingTestEmail(false);
                    }
                  }}
                  className="h-7 px-2.5 rounded-xl border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 text-xs font-semibold gap-1.5 cursor-pointer"
                  title={language === "kh" ? "សាកល្បងផ្ញើអ៊ីមែលជូនដំណឹង" : "Test automated training completion email dispatch"}
                >
                  {isSendingTestEmail ? <Loader2 className="w-3 h-3 animate-spin" /> : <Mail className="w-3 h-3" />}
                  <span>{language === "kh" ? "សាកល្បងអ៊ីមែល" : "Test Email"}</span>
                </Button>
                <Badge variant="outline" className="border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 text-xs">
                Incremental Centroids Pipeline
              </Badge>
              </div>
            </div>

            {/* Training Scope Selector: Train All vs Single */}
            <div className="flex items-center gap-2 mb-4 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 w-fit">
              <button
                type="button"
                onClick={() => setTrainingScope("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  trainingScope === "all"
                    ? "bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>
                  {language === "kh"
                    ? `បង្វឹកសំណុំទិន្នន័យទាំងអស់ (${availableDatasets.length} • ${totalCombinedSamples.toLocaleString()} គំរូ)`
                    : `Train All Datasets (${availableDatasets.length} • ${totalCombinedSamples.toLocaleString()} samples)`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTrainingScope("single")}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  trainingScope === "single"
                    ? "bg-white dark:bg-slate-800 text-teal-600 dark:text-teal-400 shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ជ្រើសរើសសំណុំទិន្នន័យតែមួយ" : "Select Single Dataset"}</span>
              </button>
            </div>

            {/* Launch Training Form */}
            <form onSubmit={handleStartTraining} className="space-y-4">
              {trainingScope === "all" ? (
                <div className="rounded-2xl border border-teal-500/20 bg-teal-500/5 dark:bg-teal-500/10 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 text-xs font-bold text-teal-700 dark:text-teal-300">
                      <Sparkles className="w-4 h-4 text-teal-500" />
                      <span>
                        {language === "kh"
                          ? "របៀបបង្វឹកសំណុំទិន្នន័យទាំងអស់រួមគ្នា (All Datasets Aggregation)"
                          : "Unified Multi-Dataset Training Pipeline"}
                      </span>
                    </div>
                    <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-[11px] font-mono">
                      {availableDatasets.length} datasets • {totalCombinedSamples.toLocaleString()} samples
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {language === "kh"
                      ? "សំណុំទិន្នន័យស្រាវជ្រាវដែលបានបោះពុម្ពទាំងអស់ត្រូវបានប្រមូល និងបង្វឹកបញ្ចូលគ្នាទៅក្នុងម៉ូដែលផលិតកម្មតែមួយ។ គំរូស្ទួនត្រូវបានដកចេញដោយស្វ័យប្រវត្តិតាមរយៈ SHA-256។"
                      : "All published research datasets will be compiled and trained together into a single unified production model. Duplicate samples across datasets are automatically deduplicated via SHA-256."}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {availableDatasets.map((ds) => (
                      <span
                        key={ds.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] bg-slate-200/60 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                      >
                        <Database className="w-3 h-3 text-teal-500" />
                        <span>{ds.title}</span>
                        <span className="text-slate-400 font-mono">({ds.sample_count})</span>
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                {/* Dataset Selector (Single mode) */}
                {trainingScope === "single" && (
                  <div className="md:col-span-6 space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Database className="w-3.5 h-3.5 text-teal-500" />
                      <span>{language === "kh" ? "ជ្រើសរើសសំណុំទិន្នន័យ (Published Dataset)" : "Select Dataset Version"}</span>
                    </label>
                    <select
                      value={selectedDatasetId}
                      onChange={(e) => {
                        if (e.target.value === "__all__") {
                          setTrainingScope("all");
                        } else {
                          setSelectedDatasetId(e.target.value);
                        }
                      }}
                      disabled={datasetsLoading || isStartingTraining}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
                    >
                      <option value="__all__">🌐 {language === "kh" ? "បង្វឹកសំណុំទិន្នន័យទាំងអស់រួមគ្នា" : "Train All Datasets Combined"} ({availableDatasets.length} datasets • {totalCombinedSamples} samples)</option>
                      {datasetsLoading ? (
                        <option value="">Loading datasets...</option>
                      ) : availableDatasets.length === 0 ? (
                        <option value="">No published datasets available</option>
                      ) : (
                        availableDatasets.map((ds) => {
                          const isNewAlert = untrainedAlerts.some((a) => a.id === ds.id);
                          return (
                            <option key={ds.id} value={ds.id}>
                              {isNewAlert ? "✨ NEW: " : ""}{ds.title} ({ds.sample_count} samples • {ds.licenses || "Verified Rights"})
                            </option>
                          );
                        })
                      )}
                    </select>
                    <p className="text-[11px] text-slate-400">
                      Only published dataset versions with verified training consent are eligible.
                    </p>
                  </div>
                )}

                {/* Target Model Version Slug */}
                <div className={`${trainingScope === "single" ? "md:col-span-4" : "md:col-span-8"} space-y-1.5`}>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-cyan-500" />
                    <span>{language === "kh" ? "ឈ្មោះកំណែម៉ូដែលថ្មី" : "Target Model Version Slug"}</span>
                  </label>
                  <input
                    type="text"
                    value={newModelVersionSlug}
                    onChange={(e) => setNewModelVersionSlug(e.target.value)}
                    placeholder={trainingScope === "all" ? "e.g. cadt20-unified-all-v1" : "e.g. cadt20-v2-incremental"}
                    disabled={isStartingTraining}
                    className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                  <p className="text-[11px] text-slate-400 font-mono">Lowercase slug: [a-z0-9._-]</p>
                </div>

                {/* Start Training Button */}
                <div className={`${trainingScope === "single" ? "md:col-span-2" : "md:col-span-4"}`}>
                  <Button
                    type="submit"
                    disabled={isStartingTraining || (trainingScope === "single" && !selectedDatasetId) || !newModelVersionSlug.trim()}
                    className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs gap-2 cursor-pointer shadow-sm"
                  >
                    {isStartingTraining ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 fill-white" />
                    )}
                    <span>
                      {isStartingTraining
                        ? "Queuing..."
                        : trainingScope === "all"
                        ? (language === "kh" ? `បង្វឹកទាំងអស់ (${totalCombinedSamples.toLocaleString()} គំរូ)` : `Train All (${totalCombinedSamples.toLocaleString()} Samples)`)
                        : (language === "kh" ? "បង្វឹកម៉ូដែល" : "Train Model")}
                    </span>
                  </Button>
                </div>
              </div>
            </form>
          </div>

          {/* Training Pipeline & Jobs Queue Table */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>{language === "kh" ? "ប្រវត្តិ & ជួរការងារបង្វឹកម៉ូដែល" : "Training Jobs Pipeline"}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Real-time status of queued, active, and completed model training runs.
                </p>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={fetchTrainingData}
                disabled={trainingJobsLoading}
                className="h-8 px-3 rounded-xl text-xs gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${trainingJobsLoading ? "animate-spin" : ""}`} />
                <span>{language === "kh" ? "ផ្ទុកទិន្នន័យឡើងវិញ" : "Refresh Queue"}</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">{language === "kh" ? "លេខកូដ & ម៉ូដែល" : "Job ID / Version"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "សំណុំទិន្នន័យ" : "Source Dataset"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ស្ថានភាព" : "Job State"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "កាលបរិច្ឆេទ" : "Created / Duration"}</th>
                    <th className="py-3 px-5 text-right">{language === "kh" ? "សកម្មភាព" : "Action"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {trainingJobsLoading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-3 px-5" colSpan={5}>
                          <div className="h-9 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : trainingJobs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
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
                      const isCancelled = job.state === "cancelled";

                      return (
                        <tr key={job.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="font-mono font-bold text-slate-900 dark:text-white">
                              {job.model_version || "Incremental"}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] text-slate-400 font-mono">
                                #{job.id.slice(0, 8)}
                              </span>
                              {Boolean(job.metrics?.test_accuracy) && (
                                <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded-md">
                                  {(Number(job.metrics?.test_accuracy) * 100).toFixed(1)}% acc
                                </span>
                              )}
                              {typeof job.metrics?.mae === "number" && (
                                <span className="text-[10px] font-mono font-semibold text-teal-600 dark:text-teal-400 bg-teal-500/10 px-1.5 py-0.2 rounded-md">
                                  MAE {job.metrics.mae.toFixed(4)}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="text-slate-900 dark:text-white font-medium">
                              {job.dataset_title || "Published Dataset"}
                            </div>
                            {Boolean(job.parameters?.dataset_sample_count) && (
                              <span className="text-[10px] text-slate-400 font-mono">
                                {String(job.parameters?.dataset_sample_count)} samples
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 min-w-[200px]">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-semibold text-[10px] border ${
                                    isSucceeded
                                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                      : isRunning
                                      ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                                      : isQueued
                                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                      : isCancelled
                                      ? "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20"
                                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      isSucceeded
                                        ? "bg-emerald-500"
                                        : isRunning
                                        ? "bg-blue-500 animate-ping"
                                        : isQueued
                                        ? "bg-amber-500 animate-pulse"
                                        : isCancelled
                                        ? "bg-slate-400"
                                        : "bg-rose-500"
                                    }`}
                                  />
                                  <span className="capitalize">{job.state}</span>
                                </span>
                                {(isRunning || isQueued || job.progress_percent !== undefined) && (
                                  <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                    {job.progress_percent ?? (isQueued ? 5 : isRunning ? 20 : 100)}%
                                  </span>
                                )}
                              </div>

                              {(isRunning || isQueued || isSucceeded || isFailed) && (
                                <div className="space-y-1">
                                  <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                    <div
                                      className={`h-1.5 transition-all duration-500 rounded-full ${
                                        isSucceeded
                                          ? "bg-emerald-500"
                                          : isFailed
                                          ? "bg-rose-500"
                                          : isRunning
                                          ? "bg-blue-500 animate-pulse"
                                          : "bg-amber-500"
                                      }`}
                                      style={{
                                        width: `${job.progress_percent ?? (isQueued ? 5 : isRunning ? 20 : 100)}%`,
                                      }}
                                    />
                                  </div>
                                  {(job.current_message || job.current_stage) && (
                                    <p
                                      className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[220px]"
                                      title={job.current_message || job.current_stage || ""}
                                    >
                                      {job.current_message || job.current_stage}
                                    </p>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                            {job.created_at ? new Date(job.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                          </td>

                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenEvents(job.id)}
                                disabled={eventsJobId === job.id && isEventsLoading}
                                className="h-7 text-xs rounded-xl border-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-500/10 font-semibold gap-1.5 cursor-pointer"
                                title={language === "kh" ? "មើលកំណត់ហេតុព្រឹត្តិការណ៍" : "View Worker Execution Logs"}
                              >
                                {eventsJobId === job.id && isEventsLoading ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Terminal className="w-3.5 h-3.5 text-teal-500" />
                                )}
                                <span>{language === "kh" ? "កំណត់ហេតុ" : "Logs"}</span>
                              </Button>

                            {isSucceeded && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenEvaluation(job.id)}
                                  disabled={evaluatingJobId === job.id}
                                  className="h-7 text-xs rounded-xl border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 font-semibold gap-1.5 cursor-pointer"
                                  title={language === "kh" ? "មើលការវាយតម្លៃគុណភាព" : "View Quality Gate & Metrics"}
                                >
                                  {evaluatingJobId === job.id ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Award className="w-3.5 h-3.5" />
                                  )}
                                  <span>{language === "kh" ? "ការវាយតម្លៃ" : "Evaluation"}</span>
                                </Button>
                                {job.model_version && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleActivateVersion(job.model_version!)}
                                    disabled={activatingVersion === job.model_version}
                                    className="h-7 text-xs rounded-xl border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-semibold gap-1.5 cursor-pointer"
                                  >
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    <span>{language === "kh" ? "ដាក់ឱ្យប្រើ" : "Deploy Model"}</span>
                                  </Button>
                                )}
                              </>
                            )}

                            {(isQueued || isRunning) && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCancelTraining(job.id)}
                                disabled={cancellingJobId === job.id}
                                className="h-7 text-xs rounded-xl border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold gap-1.5 cursor-pointer"
                              >
                                {cancellingJobId === job.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <X className="w-3.5 h-3.5" />
                                )}
                                <span>{language === "kh" ? "បោះបង់" : "Cancel"}</span>
                              </Button>
                            )}

                            {isCancelled && (
                              <span className="text-slate-400 text-[11px] font-mono">
                                {language === "kh" ? "បានបោះបង់" : "Cancelled"}
                              </span>
                            )}

                            {isFailed && (
                              <span className="text-rose-500 text-[11px] font-mono" title={job.error_summary || job.error || ""}>
                                Failed
                              </span>
                            )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Model Candidate Approval Queue */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>{language === "kh" ? "ជួរអនុម័តបេក្ខជនម៉ូដែល (Approval Queue)" : "Model Candidate Approval Queue"}</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Review neural checkpoint checksums (SHA-256) and approve candidates prior to production promotion.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenCadt38Report}
                  disabled={isCadt38Loading}
                  className="h-8 px-3 rounded-xl text-xs gap-1.5 border-purple-500/30 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10 cursor-pointer font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "ពិនិត្យ CADT38 Staging" : "Review CADT38 Staging"}</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchCandidates}
                  disabled={candidatesLoading}
                  className="h-8 px-3 rounded-xl text-xs gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${candidatesLoading ? "animate-spin" : ""}`} />
                  <span>{language === "kh" ? "ផ្ទុកឡើងវិញ" : "Refresh"}</span>
                </Button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-5 py-2.5 bg-slate-50/50 dark:bg-slate-900/30 border-b border-slate-200 dark:border-slate-800/60 flex items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Status:</span>
              {(["all", "pending_approval", "approved", "rejected"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setCandidateFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                    candidateFilter === st
                      ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {st.replace("_", " ")}
                </button>
              ))}
            </div>

            {/* Candidate Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-[11px] font-bold text-slate-400 border-b border-slate-200 dark:border-slate-800 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-5">Candidate Model / ID</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Dataset</th>
                    <th className="py-3 px-4">Artifact SHA-256</th>
                    <th className="py-3 px-4">Accuracy</th>
                    <th className="py-3 px-4">Completed</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 font-normal">
                  {candidatesLoading && candidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                          <span>Loading candidate approval queue...</span>
                        </div>
                      </td>
                    </tr>
                  ) : candidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        {candidateFilter === "all"
                          ? "No candidate models available in queue."
                          : `No candidates with status '${candidateFilter.replace("_", " ")}'.`}
                      </td>
                    </tr>
                  ) : (
                    candidates.map((cand) => {
                      const isPending = cand.candidate_status === "pending_approval";
                      const isApproved = cand.candidate_status === "approved";
                      const isRejected = cand.candidate_status === "rejected";
                      const candMetrics = cand.metrics as Record<string, unknown> | undefined;
                      const acc = candMetrics?.test_accuracy;
                      const candMae = candMetrics?.mae;
                      const candRmse = candMetrics?.rmse;

                      return (
                        <tr key={cand.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors">
                          <td className="py-3.5 px-5">
                            <div className="font-semibold text-slate-900 dark:text-white font-mono flex items-center gap-1.5">
                              <span>{cand.model_version || "model-candidate"}</span>
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">
                              #{cand.id.slice(0, 8)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                                isApproved
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                  : isPending
                                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20"
                              }`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isApproved
                                    ? "bg-emerald-500"
                                    : isPending
                                    ? "bg-amber-500 animate-pulse"
                                    : "bg-rose-500"
                                }`}
                              />
                              <span className="capitalize">{cand.candidate_status.replace("_", " ")}</span>
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium">
                            {cand.dataset_title || "Published dataset"}
                          </td>

                          <td className="py-3.5 px-4 font-mono text-[11px] text-slate-500">
                            {cand.artifact_sha256 ? (
                              <span title={cand.artifact_sha256} className="bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-md text-[10px]">
                                {cand.artifact_sha256.slice(0, 12)}...
                              </span>
                            ) : (
                              <span className="text-slate-400 italic">Pending hash</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-col gap-0.5">
                              {typeof acc === "number" ? (
                                <span className={`font-mono font-semibold ${acc >= 0.7 ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}>
                                  {(acc * 100).toFixed(1)}%
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                              {(typeof candMae === "number" || typeof candRmse === "number") && (
                                <span className="text-[10px] font-mono text-teal-600 dark:text-teal-400">
                                  {typeof candMae === "number" ? `MAE ${candMae.toFixed(4)}` : ""}
                                  {typeof candMae === "number" && typeof candRmse === "number" ? " • " : ""}
                                  {typeof candRmse === "number" ? `RMSE ${candRmse.toFixed(4)}` : ""}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-slate-500 font-mono text-[11px]">
                            {cand.completed_at
                              ? new Date(cand.completed_at).toLocaleDateString(undefined, {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : "—"}
                          </td>

                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => openLiveTester(cand.model_version || cand.id)}
                                  className="h-7 text-xs rounded-xl border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-semibold gap-1.5 cursor-pointer"
                                >
                                  <Camera className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "សាកល្បង" : "Test Live"}</span>
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setBenchmarkingCandidate(cand)}
                                  className="h-7 text-xs rounded-xl border-teal-500/40 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 font-semibold gap-1.5 cursor-pointer"
                                  title={language === "kh" ? "ការប្រៀបធៀប និងវាយតម្លៃ" : "Benchmark & Compare"}
                                >
                                  <Award className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "ប្រៀបធៀប" : "Benchmark"}</span>
                                </Button>


                              {isPending && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleApproveCandidate(cand.id)}
                                    disabled={approvingCandidateId === cand.id}
                                    className="h-7 text-xs rounded-xl border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-semibold gap-1.5 cursor-pointer"
                                  >
                                    {approvingCandidateId === cand.id ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5" />
                                    )}
                                    <span>{language === "kh" ? "អនុម័ត" : "Approve"}</span>
                                  </Button>

                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setRejectingCandidate(cand);
                                      setRejectionReason("");
                                    }}
                                    className="h-7 text-xs rounded-xl border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold gap-1.5 cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                    <span>{language === "kh" ? "បដិសេធ" : "Reject"}</span>
                                  </Button>
                                </>
                              )}

                              {isApproved && cand.model_version && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleActivateVersion(cand.model_version!)}
                                  disabled={activatingVersion === cand.model_version}
                                  className="h-7 text-xs rounded-xl border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 font-semibold gap-1.5 cursor-pointer"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  <span>{language === "kh" ? "ដាក់ឱ្យប្រើ" : "Deploy"}</span>
                                </Button>
                              )}

                              {isRejected && (
                                <span className="text-rose-500 text-[11px]" title={cand.rejection_reason || ""}>
                                  {cand.rejection_reason ? `Rejected: ${cand.rejection_reason.slice(0, 20)}...` : "Rejected"}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <ModelDriftHealthCard apiUrl={apiUrl} token={token || undefined} />
          <PredictionFeedbackTriageCard apiUrl={apiUrl} token={token || undefined} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TAB 4: DIRECT USER MESSAGES & CONTACT INQUIRIES
          ══════════════════════════════════════════════════════════════ */}
      {activeTab === "messages" && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {/* Search & Actions Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={messageSearch}
                onChange={(e) => setMessageSearch(e.target.value)}
                placeholder={
                  language === "kh"
                    ? "ស្វែងរកតាមឈ្មោះ អ៊ីមែល ប្រធានបទ ឬខ្លឹមសារសារ..."
                    : "Search messages by sender, email, subject, or content..."
                }
                className="w-full pl-10 pr-4 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-mono">
                {language === "kh" ? `សរុប ${contactMessagesTotal} សារ` : `${contactMessagesTotal} total messages`}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={fetchContactMessages}
                disabled={messagesLoading}
                className="h-8 px-2.5 rounded-xl text-xs border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer ml-1"
                title={language === "kh" ? "ផ្ទុកសារឡើងវិញ" : "Refresh messages"}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${messagesLoading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {/* Messages Table Card */}
          <div className="rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800/80 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Mail className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>
                    {language === "kh"
                      ? "ប្រអប់សារផ្ទាល់ និងសំណួរពីអ្នកប្រើប្រាស់ (Direct User Messages)"
                      : "Direct Inquiries & User Messages"}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {language === "kh"
                    ? "សារដែលបានផ្ញើពីទម្រង់ទំនាក់ទំនង (Contact Form) និងសំណួរពីភ្ញៀវ ឬអ្នកប្រើប្រាស់"
                    : "Inquiries submitted through the landing page contact form and direct user outreach."}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-xs">
                  {contactMessages.length} {language === "kh" ? "សារបានផ្ទុក" : "Loaded"}
                </Badge>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">{language === "kh" ? "អ្នកផ្ញើ" : "Sender"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "ប្រធានបទ & ខ្លឹមសារ" : "Subject & Content"}</th>
                    <th className="py-3 px-4">{language === "kh" ? "កាលបរិច្ឆេទ" : "Received At"}</th>
                    <th className="py-3 px-5 text-right">{language === "kh" ? "សកម្មភាព" : "Actions"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {messagesLoading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i} className="animate-pulse">
                        <td className="py-4 px-5" colSpan={4}>
                          <div className="h-10 bg-slate-100 dark:bg-slate-900 rounded-xl" />
                        </td>
                      </tr>
                    ))
                  ) : filteredMessages.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-12 text-center">
                        <div className="flex flex-col items-center justify-center max-w-sm mx-auto text-slate-400 dark:text-slate-500">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800/60 flex items-center justify-center mb-3">
                            <Inbox className="w-6 h-6 text-slate-400" />
                          </div>
                          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                            {messageSearch
                              ? (language === "kh" ? "រកមិនឃើញសារដែលត្រូវនឹងពាក្យស្វែងរកទេ" : "No matching messages found")
                              : (language === "kh" ? "មិនទាន់មានសារពីអ្នកប្រើប្រាស់នៅឡើយទេ" : "No direct messages yet")}
                          </p>
                          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                            {messageSearch
                              ? (language === "kh" ? "សូមសាកល្បងពាក្យគន្លឹះផ្សេងទៀត" : "Try searching with different terms")
                              : (language === "kh" ? "សារដែលបានផ្ញើពីទម្រង់ទំនាក់ទំនងលើទំព័រដើមនឹងបង្ហាញនៅទីនេះ" : "Public inquiries sent through the website contact form will appear here in real-time.")}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredMessages.map((msg) => (
                      <tr
                        key={msg.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-900/40 transition-colors"
                      >
                        {/* Sender info */}
                        <td className="py-3.5 px-5 align-top">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold text-xs border border-teal-500/20">
                              {getInitials(msg.sender_name, msg.sender_email)}
                            </div>
                            <div className="min-w-0 max-w-[200px]">
                              <p className="font-semibold text-slate-900 dark:text-white truncate">
                                {msg.sender_name || (language === "kh" ? "ភ្ញៀវអនាមិក" : "Anonymous Visitor")}
                              </p>
                              {msg.sender_email && (
                                <a
                                  href={`mailto:${msg.sender_email}?subject=Re: ${encodeURIComponent(msg.subject || "SignMate Inquiry")}`}
                                  className="text-[11px] text-teal-600 dark:text-teal-400 hover:underline truncate block font-mono"
                                  title={msg.sender_email}
                                >
                                  {msg.sender_email}
                                </a>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Subject & Message Preview */}
                        <td className="py-3.5 px-4 align-top">
                          <div className="max-w-md space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-900 dark:text-white text-xs">
                                {msg.subject || (language === "kh" ? "គ្មានប្រធានបទ" : "No Subject")}
                              </span>
                              {msg.user_id === "anonymous" && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                                  Public
                                </span>
                              )}
                            </div>
                            <p
                              onClick={() => setSelectedMessage(msg)}
                              className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 cursor-pointer hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                            >
                              {msg.message}
                            </p>
                          </div>
                        </td>

                        {/* Timestamp */}
                        <td className="py-3.5 px-4 align-top font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {msg.created_at
                            ? new Date(msg.created_at).toLocaleString(language === "kh" ? "km-KH" : "en-US", {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "—"}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-5 align-top text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedMessage(msg)}
                              className="h-8 px-2.5 rounded-xl text-xs text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 font-semibold gap-1.5 cursor-pointer"
                              title={language === "kh" ? "អានសារពេញលេញ" : "View message"}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">{language === "kh" ? "មើល" : "View"}</span>
                            </Button>

                            {msg.sender_email && (
                              <button
                                type="button"
                                onClick={() => setSelectedMessage(msg)}
                                className="inline-flex items-center justify-center h-8 px-2.5 rounded-xl text-xs border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold gap-1.5 transition-colors cursor-pointer"
                                title={language === "kh" ? "ឆ្លើយតប" : "Reply"}
                              >
                                <Send className="w-3 h-3 text-teal-500" />
                                <span className="hidden sm:inline">
                                  {msg.replied_at
                                    ? language === "kh" ? "បានឆ្លើយតប" : "Replied"
                                    : language === "kh" ? "ឆ្លើយតប" : "Reply"}
                                </span>
                              </button>
                            )}

                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteContactMessage(msg.id)}
                              disabled={deletingMessageId === msg.id}
                              className="h-8 w-8 p-0 rounded-xl text-rose-500 hover:bg-rose-500/10 hover:text-rose-600 cursor-pointer"
                              title={language === "kh" ? "លុបសារនេះ" : "Delete message"}
                            >
                              {deletingMessageId === msg.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: VIEW FULL CONTACT MESSAGE
          ══════════════════════════════════════════════════════════════ */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/20 font-bold text-sm">
                  {getInitials(selectedMessage.sender_name, selectedMessage.sender_email)}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {selectedMessage.sender_name || (language === "kh" ? "ភ្ញៀវអនាមិក" : "Anonymous Visitor")}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {selectedMessage.sender_email || "No email"}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setSelectedMessage(null)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3.5 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  {language === "kh" ? "ប្រធានបទ (Subject)" : "Subject"}
                </span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {selectedMessage.subject || (language === "kh" ? "គ្មានប្រធានបទ" : "No Subject")}
                </p>
                <span className="text-[11px] text-slate-400 font-mono block pt-1">
                  {selectedMessage.created_at
                    ? new Date(selectedMessage.created_at).toLocaleString(language === "kh" ? "km-KH" : "en-US", {
                        dateStyle: "full",
                        timeStyle: "short",
                      })
                    : ""}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-4 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  {language === "kh" ? "ខ្លឹមសារសារ (Message Body)" : "Message Content"}
                </span>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed select-text">
                  {selectedMessage.message}
                </p>
              </div>

              {selectedMessage.reply_message && (
                <div className="rounded-xl bg-teal-500/5 p-4 border border-teal-500/20 space-y-2">
                  <span className="text-[11px] font-semibold text-teal-600 dark:text-teal-400 uppercase tracking-wider block">
                    {language === "kh" ? "ការឆ្លើយតបដែលបានផ្ញើ" : "Reply sent"}
                    {selectedMessage.replied_at
                      ? ` · ${new Date(selectedMessage.replied_at).toLocaleString(language === "kh" ? "km-KH" : "en-US", { dateStyle: "medium", timeStyle: "short" })}`
                      : ""}
                  </span>
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed select-text">
                    {selectedMessage.reply_message}
                  </p>
                </div>
              )}

              {selectedMessage.sender_email ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-reply"
                    className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block"
                  >
                    {language === "kh" ? "សរសេរការឆ្លើយតប" : "Your reply"}
                    <span className="normal-case font-normal text-slate-400">
                      {` — ${language === "kh" ? "នឹងផ្ញើទៅ" : "will be emailed to"} ${selectedMessage.sender_email}`}
                    </span>
                  </label>
                  <textarea
                    id="contact-reply"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    maxLength={5000}
                    rows={4}
                    disabled={replying}
                    placeholder={language === "kh" ? "វាយការឆ្លើយតបរបស់អ្នកនៅទីនេះ..." : "Type your reply here..."}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-y"
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  {language === "kh" ? "សារនេះមិនមានអ៊ីមែលអ្នកផ្ញើទេ" : "This message has no sender email, so it can't be replied to."}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleDeleteContactMessage(selectedMessage.id)}
                disabled={deletingMessageId === selectedMessage.id}
                className="rounded-xl text-xs border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1.5 cursor-pointer"
              >
                {deletingMessageId === selectedMessage.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{language === "kh" ? "លុបសារនេះ" : "Delete"}</span>
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedMessage(null)}
                  className="rounded-xl text-xs border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  {language === "kh" ? "បិទ" : "Close"}
                </Button>

                {selectedMessage.sender_email && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSendReply}
                    disabled={replying || !replyText.trim()}
                    className="h-8 px-4 rounded-xl text-xs bg-teal-600 hover:bg-teal-500 text-white font-bold gap-1.5 cursor-pointer shadow-xs transition-colors"
                  >
                    {replying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>
                      {language === "kh"
                        ? "ផ្ញើការឆ្លើយតប"
                        : selectedMessage.replied_at
                          ? "Send another reply"
                          : "Send reply"}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MODAL: UPLOAD NEW MODEL VERSION
          ══════════════════════════════════════════════════════════════ */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-500/20">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {language === "kh" ? "បង្ហោះម៉ូដែលថ្មី (Upload Model)" : "Upload Neural Model Checkpoint"}
                  </h3>
                  <p className="text-xs text-slate-400">
                    Deploy pre-trained .npz or .onnx model weights into the active repository
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsUploadModalOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <form onSubmit={handleUploadModel} className="space-y-4">
              {/* Version Slug */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Version Identifier (Slug) *
                </label>
                <input
                  type="text"
                  required
                  value={uploadVersionName}
                  onChange={(e) => setUploadVersionName(e.target.value)}
                  placeholder="e.g. signmate-khmer-v2"
                  className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              {/* Model File Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  Model Weights File (.npz or .onnx) *
                </label>
                <input
                  type="file"
                  required
                  accept=".npz,.onnx"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-500/10 file:text-teal-600 dark:file:text-teal-400 cursor-pointer"
                />
              </div>

              {/* Test Accuracy (Optional) */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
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
                  className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="rounded-xl text-xs border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={uploadingModel || !uploadFile || !uploadVersionName.trim()}
                  className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1.5 cursor-pointer shadow-sm"
                >
                  {uploadingModel ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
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
          <div className="w-full max-w-lg bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold text-base border border-teal-500/20 shadow-xs overflow-hidden">
                  {selectedUser.imageUrl ? (
                    <img src={selectedUser.imageUrl} alt={selectedUser.displayName || "User"} className="w-full h-full object-cover" />
                  ) : (
                    getInitials(selectedUser.displayName || selectedUser.username, selectedUser.email)
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>{selectedUser.displayName || selectedUser.username || "User Details"}</span>
                    {selectedUser.publicUsername && (
                      <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400 font-mono">
                        @{selectedUser.publicUsername}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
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
                  <span className="text-[11px] font-semibold text-slate-500">Account UUID</span>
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
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">First Name</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {selectedUser.firstName || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Last Name</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {selectedUser.lastName || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Public Username</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate font-mono">
                    {selectedUser.publicUsername ? `@${selectedUser.publicUsername}` : "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Phone Number</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {selectedUser.phoneNumber || (selectedUser.profilePreferences?.phoneNumber as string) || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800 sm:col-span-2">
                  <span className="text-[11px] font-medium text-slate-500 block">Organization / Affiliation</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                    {selectedUser.organization || (selectedUser.profilePreferences?.organization as string) || "—"}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 border border-slate-200 dark:border-slate-800">
                  <span className="text-[11px] font-medium text-slate-500 block">Preferred Language</span>
                  <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white mt-0.5 uppercase">
                    {selectedUser.preferredLanguage || (selectedUser.profilePreferences?.preferredLanguage as string) || "en"}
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
                  <span className={`inline-flex items-center gap-1 text-xs font-medium mt-1 ${
                    selectedUser.accountStatus === "SUSPENDED"
                      ? "text-amber-500 font-semibold"
                      : selectedUser.enabled
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-rose-500"
                  }`}>
                    {selectedUser.accountStatus === "SUSPENDED"
                      ? "SUSPENDED (Temp)"
                      : selectedUser.accountStatus || (selectedUser.enabled ? "ACTIVE" : "DISABLED")}
                  </span>
                </div>

                {selectedUser.accountStatus === "SUSPENDED" && selectedUser.suspensionReason && (
                  <div className="col-span-2 rounded-xl bg-amber-500/10 p-3 border border-amber-500/30">
                    <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 block">
                      Suspension Reason
                    </span>
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 break-words">
                      {selectedUser.suspensionReason}
                    </p>
                  </div>
                )}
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

              {/* Researcher Role Application Card */}
              {selectedUser.researcherApplication && (
                <div className="rounded-2xl bg-purple-500/[0.06] border border-purple-500/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FlaskConical className="w-4 h-4 text-purple-500" />
                      <span className="text-xs font-bold text-purple-700 dark:text-purple-300">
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
                      <span className="text-slate-500 font-medium">Institution / Affiliation: </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {selectedUser.researcherApplication.organization}
                      </span>
                    </div>
                  )}

                  {selectedUser.researcherApplication.reason && (
                    <div className="text-xs space-y-1">
                      <span className="text-slate-500 font-medium">Motivation & Research Purpose:</span>
                      <p className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white whitespace-pre-wrap font-sans text-xs">
                        {selectedUser.researcherApplication.reason}
                      </p>
                    </div>
                  )}

                  {selectedUser.researcherApplication.status === "PENDING" && !selectedUser.roles?.includes("researcher") && (
                    <Button
                      size="sm"
                      onClick={() => toggleResearcher(selectedUser.id, true)}
                      disabled={actionLoading === selectedUser.id}
                      className="w-full mt-2 bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs rounded-xl gap-1.5 shadow-xs cursor-pointer"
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

              {/* Administrative Actions Section */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-500 block">Administrative Actions</span>
                <div className="grid grid-cols-2 gap-2">
                  {selectedUser.roles?.includes("researcher") ? (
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

                  {selectedUser.enabled && (
                    <div className="flex flex-col gap-2 sm:col-span-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.04] p-2.5">
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        Temporary Account Suspension
                      </span>
                      <input
                        type="text"
                        value={suspendReason}
                        onChange={(e) => setSuspendReason(e.target.value)}
                        disabled={actionLoading === selectedUser.id}
                        placeholder="Reason for suspension (optional) / មូលហេតុនៃការផ្អាក"
                        className="h-8 w-full rounded-md border border-amber-500/30 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      />
                      <div className="flex items-center gap-2">
                        <select
                          value={suspendDuration}
                          onChange={(e) => setSuspendDuration(e.target.value)}
                          disabled={actionLoading === selectedUser.id}
                          aria-label="Suspension duration"
                          className="h-8 flex-1 rounded-md border border-amber-500/30 bg-white dark:bg-slate-900 px-2 text-xs text-amber-600 dark:text-amber-400 cursor-pointer"
                        >
                          <option value="5">5 seconds</option>
                          <option value="60">1 minute</option>
                          <option value="240">4 minutes</option>
                          <option value="300">5 minutes</option>
                          <option value="3600">1 hour</option>
                          <option value="86400">1 day</option>
                          <option value="0">Until I unsuspend</option>
                        </select>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void suspendStatus(selectedUser.id, Number(suspendDuration) || null, suspendReason)}
                          disabled={actionLoading === selectedUser.id}
                          className="text-xs h-8 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10 cursor-pointer"
                        >
                          <UserX className="h-4 w-4 mr-2" />
                          Suspend
                        </Button>
                      </div>
                    </div>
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

      {/* ─────────────────────────────────────────────────────────────
          TRAINING EVALUATION & QUALITY GATE REPORT DIALOG
          ───────────────────────────────────────────────────────────── */}
      <Dialog open={isEvaluationModalOpen} onOpenChange={setIsEvaluationModalOpen}>
        <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto bg-white dark:bg-[#0c1324] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-indigo-500" />
              <span>{language === "kh" ? "របាយការណ៍វាយតម្លៃគុណភាពម៉ូដែល" : "Model Evaluation & Quality Gate Report"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              {evaluationData?.dataset_title ? `${evaluationData.dataset_title} • ` : ""}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {evaluationData?.model_version || ""}
              </span>
            </DialogDescription>
          </DialogHeader>

          {isEvaluationLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              <p className="text-xs text-slate-500 font-mono">
                {language === "kh" ? "កំពុងទាញយកទិន្នន័យវាយតម្លៃ..." : "Loading evaluation report..."}
              </p>
            </div>
          ) : evaluationData ? (
            <div className="space-y-5 py-2">
              {/* Quality Gate Status Banner */}
              <div
                className={`p-4 rounded-2xl border flex items-center justify-between ${
                  evaluationData.quality_gate.passed
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
                }`}
              >
                <div className="flex items-center gap-3">
                  {evaluationData.quality_gate.passed ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-rose-500 shrink-0" />
                  )}
                  <div>
                    <h4 className="font-bold text-sm">
                      {evaluationData.quality_gate.passed
                        ? language === "kh"
                          ? "បានឆ្លងកាត់ការត្រួតពិនិត្យគុណភាព (Passed)"
                          : "Quality Gate Passed"
                        : language === "kh"
                          ? "មិនបានឆ្លងកាត់ការត្រួតពិនិត្យគុណភាព (Failed)"
                          : "Quality Gate Failed"}
                    </h4>
                    <p className="text-xs opacity-80">
                      {evaluationData.quality_gate.passed
                        ? language === "kh"
                          ? "ម៉ូដែលនេះត្រៀមខ្លួនជាស្រេចដើម្បីដាក់ឱ្យដំណើរការលើ Production"
                          : "This model checkpoint meets all production reliability criteria."
                        : language === "kh"
                          ? "ម៉ូដែលនេះមិនទាន់ឆ្លើយតបនឹងលក្ខណៈវិនិច្ឆ័យគុណភាពអប្បបរមាទេ"
                          : "Model did not meet minimum production accuracy or artifact gates."}
                    </p>
                  </div>
                </div>
                <Badge
                  variant={evaluationData.quality_gate.passed ? "default" : "destructive"}
                  className="uppercase text-[10px] font-mono tracking-wider"
                >
                  {evaluationData.quality_gate.status}
                </Badge>
              </div>

              {/* Quality Checks Breakdown */}
              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {language === "kh" ? "លក្ខខណ្ឌត្រួតពិនិត្យលម្អិត" : "Gate Criteria Evaluation"}
                </h5>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {evaluationData.quality_gate.checks.map((check, idx) => (
                    <div key={idx} className="p-3 bg-white dark:bg-[#080d1a] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {check.passed ? (
                          <Check className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <X className="w-4 h-4 text-rose-500" />
                        )}
                        <span className="font-mono text-slate-800 dark:text-slate-200">
                          {check.name}
                        </span>
                        {check.threshold !== undefined && (
                          <span className="text-[10px] text-slate-400">
                            (Min: {typeof check.threshold === "number" && check.threshold <= 1 ? `${(check.threshold * 100).toFixed(0)}%` : check.threshold})
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {typeof check.observed === "number" && check.observed <= 1 && check.name.includes("accuracy")
                            ? `${(check.observed * 100).toFixed(1)}%`
                            : String(check.observed ?? "—")}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] py-0 h-5 ${
                            check.passed
                              ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                              : "border-rose-500/40 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {check.passed ? "PASS" : "FAIL"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Training Evaluation Matrix Cards */}
              {(() => {
                const em = evaluationData.evaluation_matrix;
                const nested = (evaluationData.metrics.evaluation as Record<string, unknown> | undefined) || {};
                const mae =
                  typeof em?.mae === "number"
                    ? em.mae
                    : typeof evaluationData.metrics.mae === "number"
                      ? evaluationData.metrics.mae
                      : typeof nested.mae === "number"
                        ? nested.mae
                        : null;
                const mse =
                  typeof em?.mse === "number"
                    ? em.mse
                    : typeof evaluationData.metrics.mse === "number"
                      ? evaluationData.metrics.mse
                      : typeof nested.mse === "number"
                        ? nested.mse
                        : null;
                const rmse =
                  typeof em?.rmse === "number"
                    ? em.rmse
                    : typeof evaluationData.metrics.rmse === "number"
                      ? evaluationData.metrics.rmse
                      : typeof nested.rmse === "number"
                        ? nested.rmse
                        : null;
                const macroF1 =
                  typeof em?.macro_f1 === "number"
                    ? em.macro_f1
                    : typeof evaluationData.metrics.macro_f1 === "number"
                      ? evaluationData.metrics.macro_f1
                      : typeof nested.macro_f1 === "number"
                        ? nested.macro_f1
                        : null;
                const macroPrecision =
                  typeof em?.macro_precision === "number"
                    ? em.macro_precision
                    : typeof evaluationData.metrics.macro_precision === "number"
                      ? evaluationData.metrics.macro_precision
                      : typeof nested.macro_precision === "number"
                        ? nested.macro_precision
                        : null;
                const macroRecall =
                  typeof em?.macro_recall === "number"
                    ? em.macro_recall
                    : typeof evaluationData.metrics.macro_recall === "number"
                      ? evaluationData.metrics.macro_recall
                      : typeof nested.macro_recall === "number"
                        ? nested.macro_recall
                        : null;
                const perClass =
                  (em?.per_class && Object.keys(em.per_class).length > 0
                    ? em.per_class
                    : (nested.per_class as Record<string, { precision: number; recall: number; f1: number; support: number }> | undefined)) || {};
                const testedClasses = Object.entries(perClass).filter(([, row]) => row.support > 0);

                const splitSummary =
                  em?.split_summary ||
                  (evaluationData.metrics.split_summary as
                    | { train: number; test: number; validation: number; target_ratios?: { train: number; test: number; validation: number } }
                    | undefined);
                const splitTotal = splitSummary
                  ? splitSummary.train + splitSummary.test + splitSummary.validation
                  : 0;

                return (
                  <div className="space-y-4">
                    {splitSummary && splitTotal > 0 && (
                      <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 uppercase">
                            {language === "kh" ? "ការបែងចែកទិន្នន័យ (70% / 20% / 10%)" : "Dataset Split (70% Train / 20% Test / 10% Val)"}
                          </span>
                          <span className="text-slate-500">{splitTotal} samples</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                          <div className="px-2 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            <div className="text-[10px] uppercase opacity-75">Train</div>
                            <div className="font-bold">
                              {splitSummary.train} ({((splitSummary.train / splitTotal) * 100).toFixed(0)}%)
                            </div>
                          </div>
                          <div className="px-2 py-1.5 rounded-xl bg-teal-500/10 text-teal-700 dark:text-teal-300">
                            <div className="text-[10px] uppercase opacity-75">Test</div>
                            <div className="font-bold">
                              {splitSummary.test} ({((splitSummary.test / splitTotal) * 100).toFixed(0)}%)
                            </div>
                          </div>
                          <div className="px-2 py-1.5 rounded-xl bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            <div className="text-[10px] uppercase opacity-75">Validation</div>
                            <div className="font-bold">
                              {splitSummary.validation} ({((splitSummary.validation / splitTotal) * 100).toFixed(0)}%)
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="space-y-2">
                      <h5 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                        {language === "kh" ? "ម៉ាទ្រីសវាយតម្លៃម៉ូដែល (Evaluation Matrix)" : "Model Evaluation Matrix"}
                      </h5>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Accuracy</div>
                          <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                            {typeof evaluationData.metrics.test_accuracy === "number"
                              ? `${(evaluationData.metrics.test_accuracy * 100).toFixed(1)}%`
                              : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">MAE (lower better)</div>
                          <div className="text-lg font-bold font-mono text-teal-600 dark:text-teal-400">
                            {mae != null ? mae.toFixed(4) : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">RMSE</div>
                          <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                            {rmse != null ? rmse.toFixed(4) : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">MSE</div>
                          <div className="text-lg font-bold font-mono text-slate-900 dark:text-white">
                            {mse != null ? mse.toFixed(5) : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Macro F1</div>
                          <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400">
                            {macroF1 != null ? `${(macroF1 * 100).toFixed(1)}%` : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Precision</div>
                          <div className="text-base font-bold font-mono text-slate-900 dark:text-white">
                            {macroPrecision != null ? `${(macroPrecision * 100).toFixed(1)}%` : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Recall</div>
                          <div className="text-base font-bold font-mono text-slate-900 dark:text-white">
                            {macroRecall != null ? `${(macroRecall * 100).toFixed(1)}%` : "—"}
                          </div>
                        </div>
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-400 uppercase font-mono">Classes</div>
                          <div className="text-base font-bold font-mono text-slate-900 dark:text-white">
                            {String(
                              evaluationData.metrics.num_classes ||
                                (evaluationData.metrics.class_counts && typeof evaluationData.metrics.class_counts === "object"
                                  ? Object.keys(evaluationData.metrics.class_counts as Record<string, unknown>).length
                                  : "—")
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <EvaluationMatrixVisuals
                      confusionMatrix={
                        em?.confusion_matrix ||
                        (nested.confusion_matrix as { labels: string[]; matrix: number[][] } | undefined)
                      }
                      fineTuning={
                        em?.fine_tuning ||
                        (evaluationData.metrics.fine_tuning as import("@/lib/api").FineTuningSummary | undefined)
                      }
                      language={language}
                      theme="light-dark"
                    />

                    {testedClasses.length > 0 && (
                      <div className="space-y-1.5">
                        <h5 className="text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                          {language === "kh" ? "លទ្ធផលតាមកាយវិការនីមួយៗ" : "Per-Class Classification Matrix"}
                        </h5>
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-40 overflow-y-auto">
                          <table className="w-full text-left text-[11px] font-mono">
                            <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 uppercase sticky top-0">
                              <tr>
                                <th className="py-1.5 px-3">Label</th>
                                <th className="py-1.5 px-2 text-right">Precision</th>
                                <th className="py-1.5 px-2 text-right">Recall</th>
                                <th className="py-1.5 px-2 text-right">F1</th>
                                <th className="py-1.5 px-3 text-right">Support</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {testedClasses.map(([label, stats]) => (
                                <tr key={label}>
                                  <td className="py-1.5 px-3 font-sans font-medium text-slate-800 dark:text-slate-200">{label}</td>
                                  <td className="py-1.5 px-2 text-right text-slate-600 dark:text-slate-300">{(stats.precision * 100).toFixed(1)}%</td>
                                  <td className="py-1.5 px-2 text-right text-slate-600 dark:text-slate-300">{(stats.recall * 100).toFixed(1)}%</td>
                                  <td className="py-1.5 px-2 text-right font-semibold text-emerald-600 dark:text-emerald-400">{(stats.f1 * 100).toFixed(1)}%</td>
                                  <td className="py-1.5 px-3 text-right text-slate-500">{stats.support}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Action Buttons */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEvaluationModalOpen(false)}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  {language === "kh" ? "បិទ" : "Close"}
                </Button>
                {evaluationData.model_version && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={activatingVersion === evaluationData.model_version}
                    onClick={async () => {
                      setIsEvaluationModalOpen(false);
                      await handleActivateVersion(evaluationData.model_version);
                    }}
                    className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span>{language === "kh" ? "ដាក់ឱ្យដំណើរការឥឡូវនេះ" : "Deploy Model Now"}</span>
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          MODAL: TRAINING JOB EVENT STREAM & WORKER LOGS
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={isEventsModalOpen} onOpenChange={setIsEventsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  <span>
                    {language === "kh" ? "កំណត់ហេតុព្រឹត្តិការណ៍ការងារបង្វឹក" : "Training Worker Execution Events"}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {eventsJobId ? `Job ID: #${eventsJobId.slice(0, 8)}` : "Live chronological execution timeline"}
                </DialogDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshEvents}
                disabled={isEventsLoading}
                className="h-8 px-2.5 rounded-xl text-xs gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isEventsLoading ? "animate-spin" : ""}`} />
                <span>{language === "kh" ? "ផ្ទុកឡើងវិញ" : "Refresh"}</span>
              </Button>
            </div>
          </DialogHeader>

          {isEventsLoading && !eventsData ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
              <p className="text-xs text-slate-400">Loading worker logs...</p>
            </div>
          ) : eventsData ? (
            <div className="space-y-4 pt-2">
              {eventsData.length === 0 ? (
                <div className="py-8 text-center text-slate-400 text-xs">
                  {language === "kh" ? "មិនទាន់មានព្រឹត្តិការណ៍កត់ត្រានៅឡើយទេ" : "No execution events recorded yet."}
                </div>
              ) : (
                <div className="space-y-2.5 font-mono text-xs">
                  {eventsData.map((ev) => {
                    const stageColor =
                      ev.stage === "succeeded"
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                        : ev.stage === "failed"
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                        : ev.stage === "cancelled"
                        ? "bg-slate-500/10 text-slate-400 border-slate-500/20"
                        : ev.stage === "training"
                        ? "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20"
                        : ev.stage === "preprocessing"
                        ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                        : ev.stage === "preparing_dataset"
                        ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20"
                        : ev.stage === "started"
                        ? "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";

                    return (
                      <div
                        key={ev.id || ev.sequence}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-400 font-bold">
                              #{ev.sequence}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${stageColor}`}>
                              {ev.stage}
                            </span>
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {ev.created_at
                              ? new Date(ev.created_at).toLocaleTimeString(undefined, {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  second: "2-digit",
                                })
                              : "—"}
                          </span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 text-xs font-sans font-medium">
                          {ev.message}
                        </p>
                        {ev.details && Object.keys(ev.details).length > 0 && (
                          <pre className="p-2 rounded-xl bg-slate-100 dark:bg-black/40 text-[11px] text-slate-600 dark:text-slate-400 overflow-x-auto">
                            {JSON.stringify(ev.details, null, 2)}
                          </pre>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          DIALOG: REJECT CANDIDATE
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={!!rejectingCandidate} onOpenChange={(open) => !open && setRejectingCandidate(null)}>
        <DialogContent className="max-w-md rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-500" />
              <span>{language === "kh" ? "បដិសេធបេក្ខជនម៉ូដែល" : "Reject Model Candidate"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {rejectingCandidate ? `Model: ${rejectingCandidate.model_version || rejectingCandidate.id}` : "Provide reason for rejection"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Rejection Reason *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Test accuracy below required 70% threshold, landmark jitter detected..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectingCandidate(null)}
                className="h-8 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleRejectCandidate}
                disabled={isSubmittingRejection || !rejectionReason.trim()}
                className="h-8 rounded-xl text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer gap-1.5"
              >
                {isSubmittingRejection && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Reject Candidate</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          DIALOG: CADT38 PROMOTION REVIEW
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={isCadt38ModalOpen} onOpenChange={setIsCadt38ModalOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-500" />
                  <span>CADT38 Staged Candidates Promotion Checklist</span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Vocabulary Expansion Staging Matrix: Evaluating 18 conversational candidate signs against strict promotion gates (zero interference with CADT20).
                </DialogDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleOpenCadt38Report}
                disabled={isCadt38Loading}
                className="h-8 px-2.5 rounded-xl text-xs gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCadt38Loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </Button>
            </div>
          </DialogHeader>

          {isCadt38Loading && !cadt38Report ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
              <p className="text-xs text-slate-400">Loading CADT38 staging audit report...</p>
            </div>
          ) : cadt38Report ? (
            <div className="space-y-4 pt-2">
              {/* Overall status banner */}
              <div
                className={`p-4 rounded-2xl border ${
                  cadt38Report.ready
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                    : "bg-purple-500/10 border-purple-500/20 text-purple-900 dark:text-purple-200"
                } flex items-start gap-3`}
              >
                <FileCheck className="w-5 h-5 mt-0.5 shrink-0 text-purple-500" />
                <div className="text-xs space-y-1">
                  <div className="font-bold flex items-center gap-2">
                    <span>{cadt38Report.ready ? "All Candidates Meet Promotion Criteria" : "Staging In Progress (CADT20 Untouched)"}</span>
                    <Badge variant="outline" className="text-[10px] font-mono border-purple-400/30">
                      {cadt38Report.candidates.filter((c) => c.ready).length} / {cadt38Report.candidates.length} Ready
                    </Badge>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300">
                    Promotion Gates: Minimum {cadt38Report.minimums.verified_videos} verified videos, {cadt38Report.minimums.signers} signers, {cadt38Report.minimums.approved_unique_frames} unique approved frames per sign. Zero signer split leakage required.
                  </p>
                </div>
              </div>

              {/* Grid of 18 candidate signs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {cadt38Report.candidates.map((cand) => (
                  <div
                    key={`${cand.category}-${cand.label}`}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white font-mono">{cand.label}</span>
                        <span className="text-[10px] text-slate-400 ml-2">({cand.category})</span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-semibold ${
                          cand.ready
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-amber-500/10 text-amber-600 border-amber-500/30"
                        }`}
                      >
                        {cand.ready ? "Ready" : "Blocked"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-950/60 p-2 rounded-xl">
                      <div>Videos: <span className="font-bold text-slate-700 dark:text-slate-200">{cand.verified_video_samples}</span>/{cadt38Report.minimums.verified_videos}</div>
                      <div>Signers: <span className="font-bold text-slate-700 dark:text-slate-200">{cand.verified_video_signers}</span>/{cadt38Report.minimums.signers}</div>
                      <div>Frames: <span className="font-bold text-slate-700 dark:text-slate-200">{cand.approved_unique_frames}</span>/{cadt38Report.minimums.approved_unique_frames}</div>
                    </div>

                    {cand.blocked_by && cand.blocked_by.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {cand.blocked_by.map((blk) => (
                          <span
                            key={blk}
                            className="px-1.5 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[9px] font-mono border border-rose-500/20"
                          >
                            {blk.replace(/_/g, " ")}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          DIALOG: MODEL RELEASE AUDIT EVENTS STREAM
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={isReleaseEventsModalOpen} onOpenChange={setIsReleaseEventsModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-5 h-5 text-teal-500" />
              <span>
                {language === "kh" ? "កំណត់ត្រាសវនកម្មវដ្តជីវិតម៉ូដែល" : "Release Lifecycle Audit Trail"}
                {selectedReleaseForEvents ? `: ${selectedReleaseForEvents.model_version}` : ""}
              </span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono">
              Release ID: {selectedReleaseForEvents?.id || "—"}
            </DialogDescription>
          </DialogHeader>

          {isReleaseEventsLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
              <p className="text-xs text-slate-400">Loading chronological audit events...</p>
            </div>
          ) : !releaseEvents || releaseEvents.length === 0 ? (
            <div className="py-10 text-center text-slate-400 text-xs">
              No recorded lifecycle events found for this model release.
            </div>
          ) : (
            <div className="space-y-3 pt-3">
              {releaseEvents.map((event, idx) => {
                const isActivated = event.event_type === "activated";
                const isSuperseded = event.event_type === "superseded";
                const isRolledBack = event.event_type === "rolled_back";
                const isRetired = event.event_type === "retired";

                return (
                  <div
                    key={event.id || idx}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-start gap-3.5 text-xs"
                  >
                    <div className="mt-0.5 shrink-0">
                      {isActivated && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                      {isSuperseded && <Layers className="w-4 h-4 text-slate-400" />}
                      {isRolledBack && <RotateCcw className="w-4 h-4 text-amber-500" />}
                      {isRetired && <Archive className="w-4 h-4 text-rose-500" />}
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] uppercase tracking-wider border ${
                            isActivated
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                              : isRetired
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
                              : isRolledBack
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                              : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700"
                          }`}
                        >
                          {event.event_type}
                        </span>

                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(event.created_at).toLocaleString()}
                        </span>
                      </div>

                      {event.reason && (
                        <p className="text-slate-700 dark:text-slate-200 font-medium text-xs">
                          {event.reason}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400 font-mono pt-0.5">
                        {event.actor_id && (
                          <span>Actor: {event.actor_id.slice(0, 8)}...</span>
                        )}
                        {event.details && (
                          <span className="truncate">
                            Payload: {JSON.stringify(event.details)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ══════════════════════════════════════════════════════════════
          DIALOG: MODEL RETIREMENT CONFIRMATION
          ══════════════════════════════════════════════════════════════ */}
      <Dialog open={isRetireModalOpen} onOpenChange={setIsRetireModalOpen}>
        <DialogContent className="max-w-md rounded-3xl bg-white dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-6">
          <DialogHeader className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Archive className="w-5 h-5 text-rose-500" />
              <span>{language === "kh" ? "ដាក់ម៉ូដែលឱ្យចូលនិវត្តន៍" : "Retire Model Release"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {language === "kh"
                ? "ដាក់ម៉ូដែលដែលមិនសកម្មឱ្យចូលនិវត្តន៍ក្រោមគោលការណ៍រក្សាទុកទិន្នន័យ (Retention Policy)។"
                : "Retire an inactive model release under audited retention policy with mandatory reason."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Caution banner */}
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-200 flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-amber-500" />
              <div className="space-y-0.5 leading-relaxed">
                <span className="font-bold">Retention Policy Invariant:</span>
                <p className="text-[11px] text-amber-700 dark:text-amber-300">
                  Retired releases cannot be activated or restored via rollback into production. The active production release cannot be retired.
                </p>
              </div>
            </div>

            {retiringRelease && (
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1 font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500">Version:</span>
                  <span className="font-bold text-slate-900 dark:text-white">{retiringRelease.model_version}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Current State:</span>
                  <span className="capitalize text-slate-700 dark:text-slate-300">{retiringRelease.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Accuracy:</span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {retiringRelease.test_accuracy != null ? `${(retiringRelease.test_accuracy * 100).toFixed(1)}%` : "—"}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {language === "kh" ? "មូលហេតុនៃការចូលនិវត្តន៍ *" : "Retirement Reason *"}
              </label>
              <textarea
                value={retirementReason}
                onChange={(e) => setRetirementReason(e.target.value)}
                placeholder="e.g. Superseded by newer architecture and deprecated under retention policy..."
                rows={3}
                className="w-full px-3.5 py-2.5 rounded-xl text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsRetireModalOpen(false)}
                className="h-8 rounded-xl text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleRetireRelease}
                disabled={isSubmittingRetirement || !retirementReason.trim()}
                className="h-8 rounded-xl text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer gap-1.5"
              >
                {isSubmittingRetirement && <Loader2 className="w-3 h-3 animate-spin" />}
                <span>Confirm Retirement</span>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Live Model Testing Playground Modal */}
      <LiveModelTestingModal
        isOpen={isLiveTesterOpen}
        onClose={() => setIsLiveTesterOpen(false)}
        apiUrl={apiUrl}
        accessToken={token || undefined}
        initialModelVersion={liveTesterModelVersion}
        availableModels={availableTestingModels}
      />
      {/* Model Candidate Benchmark Modal */}
      <ModelBenchmarkModal
        isOpen={Boolean(benchmarkingCandidate)}
        onClose={() => setBenchmarkingCandidate(null)}
        candidateId={benchmarkingCandidate?.id || null}
        candidateModelVersion={benchmarkingCandidate?.model_version || undefined}
        apiUrl={apiUrl}
        accessToken={token || undefined}
        onApprove={(cid) => {
          handleApproveCandidate(cid);
        }}
        onReject={(cid) => {
          const cand = candidates.find((c) => c.id === cid) || benchmarkingCandidate;
          if (cand) {
            setRejectingCandidate(cand);
            setRejectionReason("");
          }
        }}
        onTestLive={(version) => {
          openLiveTester(version);
        }}
      />

    </div>
  );
}


