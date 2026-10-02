"use client";

import { useState, useEffect, useRef, useMemo, useCallback, ChangeEvent } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Camera,
  ImageIcon,
  Video,
  BookOpen,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Activity,
  ArrowRight,
  Clock,
  Copy,
  Check,
  Shield,
  Zap,
  Volume2,
  Layers,
  Award,
  AlertCircle,
  BarChart3,
  Cpu,
  User,
  X,
  Mail,
  Calendar,
  LogOut,
  Pencil,
  Save,
  Loader2,
  Scan,
  Lightbulb,
  Crosshair,
  ChevronRight,
  FolderOpen,
  Home,
  ArrowLeft,
  Upload,
  Search,
  RotateCcw,
  VolumeX,
  FlaskConical,
  ShieldCheck,
  UserCheck,
  UserX,
  RefreshCw,
  ExternalLink,
  Menu,
  Languages,
  Target,
  PartyPopper,
  Compass,
  Sun,
  Moon,
  Hash,
  Trash2,
  Phone,
  Building2,
  Globe,
  KeyRound,
  Hand,
  Database,
  UploadCloud,
  ClipboardCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { updateMyProfile } from "@/lib/profile";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import {
  checkHealth,
  getActiveModel,
  predictMediaFile,
  predictSentenceVideo,
  getSignPhrases,
  getSignClipUrl,
  getPredictionHistory,
  savePredictionHistory,
  deletePredictionHistory,
  reloadActiveModel,
  type ActiveModelInfo,
  type Prediction,
  type MediaPredictionResult,
  type SentencePredictionResult,
  type SignPhraseOption,
} from "@/lib/api";
import { PredictionEventGate } from "@/lib/recognition";
import { CameraPredictor } from "@/components/camera-predictor";
import { VolumetricHologramHand } from "@/components/volumetric-hologram-hand";
import { useLanguage } from "@/components/language-provider";
import { useTheme } from "@/components/theme-provider";
import { DatasetResearchWorkspace } from "@/components/dataset-research-workspace";
import { DatasetAdminReviews } from "@/components/dataset-admin-reviews";
import { RoleCapabilitiesModal } from "@/components/role-capabilities-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface HistoryItem {
  id: string;
  khmer: string;
  english: string;
  confidence: number;
  mode: "camera" | "image" | "video";
  time: string;
}

// Interactive Gesture Samples displayed on Overview tab with 3D Hologram Hand
const OVERVIEW_SAMPLE_SIGNS = [
  {
    key: "hello",
    khmer: "ជំរាបសួរ",
    english: "Hello / Greetings",
    phonetic: "Jom reab sour",
    categoryKh: "ការសួរសុខទុក្ខ",
    categoryEn: "Greetings",
    categoryKey: "greetings",
    confidence: 0.98,
    difficulty: "Beginner",
    descKh: "លើកដៃសំពះ ឬបក់ដៃដោយស្នាមញញឹមរាក់ទាក់",
    descEn: "Warm greeting gesture with hands joined or gentle wave.",
  },
  {
    key: "thank_you",
    khmer: "អរគុណ",
    english: "Thank you",
    phonetic: "Orkun",
    categoryKh: "ការគួរសម",
    categoryEn: "Courtesy",
    categoryKey: "courtesy",
    confidence: 0.96,
    difficulty: "Beginner",
    descKh: "កាយវិការដាក់ដៃលើទ្រូង ឬសំពះដោយក្តីគោរព",
    descEn: "Respectful hand-to-chest appreciation gesture.",
  },
  {
    key: "perfect",
    khmer: "សុខសប្បាយទេ",
    english: "How are you?",
    phonetic: "Sokh sabay te",
    categoryKh: "ការសន្ទនា",
    categoryEn: "Conversation",
    categoryKey: "conversation",
    confidence: 0.94,
    difficulty: "Intermediate",
    descKh: "កាយវិការសួរសុខទុក្ខយ៉ាងស្និទ្ធស្នាល",
    descEn: "Gentle inquiry showing warmth, care and connection.",
  },
  {
    key: "yes",
    khmer: "ជួយខ្ញុំផង",
    english: "Please help me",
    phonetic: "Chuoy khnhom phong",
    categoryKh: "គ្រាអាសន្ន",
    categoryEn: "Assistance",
    categoryKey: "emergency",
    confidence: 0.92,
    difficulty: "Essential",
    descKh: "កាយវិការសុំជំនួយដោយភាពថ្លៃថ្នូរ និងបន្ទាន់",
    descEn: "Polite request for everyday or urgent assistance.",
  },
  {
    key: "bye",
    khmer: "លាហើយ",
    english: "Goodbye",
    phonetic: "Lea haeuy",
    categoryKh: "ការលាគ្នា",
    categoryEn: "Farewell",
    categoryKey: "greetings",
    confidence: 0.95,
    difficulty: "Beginner",
    descKh: "កាយវិការបក់ដៃលាគ្នាដោយក្តីស្រឡាញ់",
    descEn: "Warm hand wave farewell gesture with friendly smile.",
  },
];

const KHMER_ESSENTIAL_SIGNS = [
  { khmer: "ជំរាបសួរ", english: "Hello / Formal Greeting", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", phonetic: "Jom reab sour", difficulty: "Beginner" },
  { khmer: "អរគុណ", english: "Thank You", category: "Courtesy", categoryKh: "ការគួរសម", phonetic: "Orkun", difficulty: "Beginner" },
  { khmer: "សុខសប្បាយ", english: "How are you?", category: "Conversation", categoryKh: "ការសន្ទនា", phonetic: "Sokh sabay", difficulty: "Intermediate" },
  { khmer: "សុំទោស", english: "Excuse me / Sorry", category: "Courtesy", categoryKh: "ការគួរសម", phonetic: "Som toh", difficulty: "Beginner" },
  { khmer: "ស្រឡាញ់", english: "Love", category: "Emotion", categoryKh: "អារម្មណ៍", phonetic: "Srolanh", difficulty: "Intermediate" },
  { khmer: "ជួយខ្ញុំ", english: "Help me", category: "Emergency", categoryKh: "គ្រាអាសន្ន", phonetic: "Chuoy khnhom", difficulty: "Essential" },
  { khmer: "បាទ / ចាស", english: "Yes (Male / Female)", category: "Basic", categoryKh: "មូលដ្ឋាន", phonetic: "Baat / Chaas", difficulty: "Beginner" },
  { khmer: "ទេ", english: "No", category: "Basic", categoryKh: "មូលដ្ឋាន", phonetic: "Te", difficulty: "Beginner" },
  { khmer: "ល្អឥតខ្ចោះ", english: "Perfect", category: "Action", categoryKh: "សកម្មភាព", phonetic: "L'or et khvoch", difficulty: "Beginner" },
  { khmer: "លាហើយ", english: "Goodbye", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", phonetic: "Lea haeuy", difficulty: "Beginner" },
];

type DashboardTab = "dashboard" | "detection" | "media" | "vocabulary" | "researcher" | "admin";

type AdminUser = {
  id: string;
  username: string | null;
  email: string | null;
  displayName: string | null;
  roles: string[];
  enabled: boolean;
};

export default function DashboardPage() {
  const { isReady, isAuthenticated, user, profile, profileLoading, refreshProfile, login, logout, token } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme, setTheme } = useTheme();
  const [copiedSub, setCopiedSub] = useState(false);

  const copyAccountSub = (sub: string) => {
    if (!sub) return;
    navigator.clipboard.writeText(sub);
    setCopiedSub(true);
    toast.success(language === "kh" ? "បានចម្លងលេខសម្គាល់គណនី!" : "Account UUID copied to clipboard!");
    setTimeout(() => setCopiedSub(false), 2000);
  };

  const [activeNavTab, setActiveNavTab] = useState<DashboardTab>("dashboard");
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0);
  const [sampleCategoryFilter, setSampleCategoryFilter] = useState<string>("all");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);
  const [activeModel, setActiveModel] = useState<ActiveModelInfo | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Profile modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [draftPhoneNumber, setDraftPhoneNumber] = useState("");
  const [organization, setOrganization] = useState("");
  const [draftOrganization, setDraftOrganization] = useState("");
  const [copiedUsername, setCopiedUsername] = useState(false);
  const [selectedProfileImage, setSelectedProfileImage] = useState<File>();
  const [profileImagePreview, setProfileImagePreview] = useState<string>();
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // In-Dashboard Detection Lab state
  const [labPrediction, setLabPrediction] = useState<Prediction | null>(null);
  const [labStatus, setLabStatus] = useState<string>("Ready");
  const [labSentence, setLabSentence] = useState<Prediction[]>([]);
  const [targetPracticeSign, setTargetPracticeSign] = useState<string>("ជំរាបសួរ");
  const [hasMatchedTarget, setHasMatchedTarget] = useState(false);
  const [labCopied, setLabCopied] = useState(false);
  const [isLabUploading, setIsLabUploading] = useState(false);
  const [labUploadStatus, setLabUploadStatus] = useState("");
  const labImageInputRef = useRef<HTMLInputElement>(null);
  const labVideoInputRef = useRef<HTMLInputElement>(null);
  const eventGateRef = useRef(new PredictionEventGate());

  // In-Dashboard Media Translate state
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaFileType, setMediaFileType] = useState<"image" | "video">("image");
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [isAnalyzingMedia, setIsAnalyzingMedia] = useState(false);
  const [mediaResult, setMediaResult] = useState<MediaPredictionResult | null>(null);
  const [mediaAnalysisMode, setMediaAnalysisMode] = useState<"sign" | "sentence">("sign");
  const [sentenceResult, setSentenceResult] = useState<SentencePredictionResult | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Dynamic Sign Phrases from backend catalog
  const [apiSignPhrases, setApiSignPhrases] = useState<SignPhraseOption[]>([]);
  const [selectedPhraseClip, setSelectedPhraseClip] = useState<string | null>(null);

  // Vocabulary search
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabCategory, setVocabCategory] = useState("all");

  // Admin Quick User Management state
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [adminUsersError, setAdminUsersError] = useState<string | null>(null);
  const [isReloadingModel, setIsReloadingModel] = useState(false);
  const [adminSubView, setAdminSubView] = useState<"reviews" | "users">("reviews");

  // Role Capabilities Reference Modal state
  const [isRoleCapabilitiesModalOpen, setIsRoleCapabilitiesModalOpen] = useState(false);
  // Researcher Workspace focused sub-view (mine, reviews, or telemetry)
  const [researcherSubView, setResearcherSubView] = useState<"mine" | "reviews" | "telemetry">("mine");
  const [researcherStage, setResearcherStage] = useState<"list" | "source" | "upload">("list");

  const formattedDate = new Date().toLocaleDateString(language === "kh" ? "km-KH" : "en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return language === "kh" ? "អរុណសួស្តី" : "Good Morning";
    if (hour < 18) return language === "kh" ? "ទិវាសួស្តី" : "Good Afternoon";
    return language === "kh" ? "សាយ័ណ្ហសួស្តី" : "Good Evening";
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const tabParam = searchParams.get("tab");
      if (tabParam === "detection" || tabParam === "media" || tabParam === "vocabulary" || tabParam === "researcher" || tabParam === "admin") {
        setActiveNavTab(tabParam as DashboardTab);
      }
      if (searchParams.get("view") === "profile" || window.location.hash === "#profile") {
        setIsProfileModalOpen(true);
      }
      if (searchParams.get("view") === "roles" || window.location.hash === "#roles") {
        setIsRoleCapabilitiesModalOpen(true);
      }
      if (searchParams.get("sub") === "reviews") {
        setResearcherSubView("reviews");
      }
      if (searchParams.get("sub") === "telemetry") {
        setResearcherSubView("telemetry");
      }
      if (searchParams.get("sub") === "upload") {
        setResearcherStage("source");
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadDiagnostics = async () => {
      const healthy = await checkHealth(apiUrl);
      if (!mounted) return;
      setIsApiHealthy(healthy);

      if (healthy && token) {
        try {
          const modelData = await getActiveModel(apiUrl, fetch, token);
          if (mounted) setActiveModel(modelData);
        } catch {
          // Model info is optional
        }
      }
    };
    void loadDiagnostics();
    return () => {
      mounted = false;
    };
  }, [token]);

  // Load User Prediction History from API
  useEffect(() => {
    if (!token) return;
    let mounted = true;
    const loadHistory = async () => {
      try {
        const historyData = await getPredictionHistory(apiUrl, 20, 0, token);
        if (!mounted || !historyData?.items) return;
        const mapped: HistoryItem[] = historyData.items.map((item) => {
          let formattedTime = "Recently";
          try {
            const d = new Date(item.created_at);
            if (!isNaN(d.getTime())) {
              formattedTime = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            }
          } catch {
            // fallback
          }
          return {
            id: item.id,
            khmer: item.khmer_text || item.text,
            english: item.text,
            confidence: item.confidence ?? 0.95,
            mode: item.category === "video" || item.category === "image" ? item.category : "camera",
            time: formattedTime,
          };
        });
        setHistory(mapped);
      } catch {
        // Keep existing history if API is offline
      }
    };
    void loadHistory();
    return () => {
      mounted = false;
    };
  }, [token]);

  // Load Admin Users if Admin tab selected
  const fetchAdminUsers = useCallback(async () => {
    if (!token) return;
    setLoadingAdminUsers(true);
    setAdminUsersError(null);
    try {
      const res = await fetch(`${apiUrl}/api/v1/admin/users?page=1&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const items = (data.data?.items ?? data.items ?? []) as AdminUser[];
        setAdminUsers(items);
      } else {
        const errData = await res.json().catch(() => ({}));
        setAdminUsersError(errData.message || errData.detail || `Unable to retrieve user accounts (HTTP ${res.status})`);
      }
    } catch (err) {
      setAdminUsersError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoadingAdminUsers(false);
    }
  }, [token]);

  useEffect(() => {
    if (activeNavTab === "admin" && token) {
      void fetchAdminUsers();
    }
  }, [activeNavTab, token, fetchAdminUsers]);

  // Load Reviewed Sign Phrases from backend when Vocabulary tab selected
  useEffect(() => {
    if (activeNavTab !== "vocabulary" || !token) return;
    let mounted = true;
    getSignPhrases(apiUrl, fetch, token)
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setApiSignPhrases(data);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeNavTab, token]);

  const roles: string[] = useMemo(() => {
    const collected = [
      ...(Array.isArray(profile?.roles) ? profile.roles : []),
      ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
      ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
      ...(profile?.primaryRole ? [profile.primaryRole] : []),
    ];
    return Array.from(new Set(collected.map((r) => String(r).trim()))).filter(Boolean);
  }, [profile, user]);

  const isAdmin = useMemo(
    () => roles.some((r) => r.toLowerCase() === "admin"),
    [roles]
  );
  const hasResearcherRole = useMemo(
    () => roles.some((r) => r.toLowerCase() === "researcher"),
    [roles]
  );
  const isResearcher = useMemo(
    () => hasResearcherRole || isAdmin,
    [hasResearcherRole, isAdmin]
  );
  const isStandardUser = useMemo(
    () => !isAdmin && !hasResearcherRole,
    [isAdmin, hasResearcherRole]
  );

  const displayName =
    profile?.name?.trim() ||
    user?.name ||
    user?.preferred_username ||
    user?.email?.split("@")[0] ||
    (language === "kh" ? "អ្នកប្រើប្រាស់" : "User");

  const username = profile?.username || user?.preferred_username || "-";
  const email = profile?.email || user?.email || "-";
  const profileImageUrl =
    profileImagePreview ||
    profile?.imageUrl ||
    (typeof user?.picture === "string" ? user.picture : undefined);

  // Clean uppercase monogram initials (e.g. "NR" for "Nov Raksa")
  const userInitials = useMemo(() => {
    const trimmed = displayName.trim();
    if (!trimmed) return "SM";
    const parts = trimmed.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return trimmed.slice(0, 2).toUpperCase();
  }, [displayName]);

  // Clean username handle to avoid duplicating email
  const cleanHandle = useMemo(() => {
    if (!username || username === "-") return "";
    return username.includes("@") ? username.split("@")[0] : username;
  }, [username]);

  const isUsernameEmail = useMemo(() => {
    return (
      Boolean(username) &&
      Boolean(email) &&
      username.toLowerCase() === email.toLowerCase()
    );
  }, [username, email]);

  // Filter out internal Keycloak realm technical roles
  const applicationRoles = useMemo(() => {
    const INTERNAL_KEYCLOAK_ROLES = new Set([
      "default-roles-signmate",
      "offline_access",
      "uma_authorization",
    ]);
    return roles.filter((r) => !INTERNAL_KEYCLOAK_ROLES.has(r.toLowerCase()));
  }, [roles]);

  const accountSub = profile?.id || user?.sub || "";
  const primaryRole = useMemo(() => {
    if (isAdmin) return "admin";
    if (hasResearcherRole) return "researcher";
    if (profile?.primaryRole) return profile.primaryRole.toLowerCase();
    return "user";
  }, [isAdmin, hasResearcherRole, profile?.primaryRole]);
  const accountStatus = profile?.accountStatus || "ACTIVE";
  const isEmailVerified = profile?.emailVerified ?? Boolean(user?.email_verified);

  const formattedJoinedDate = useMemo(() => {
    if (profile?.createdAt) {
      try {
        const d = new Date(profile.createdAt);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString(language === "kh" ? "km-KH" : "en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          });
        }
      } catch {
        // fallback
      }
    }
    return language === "kh" ? "សមាជិក SignMate" : "SignMate Member";
  }, [profile?.createdAt, language]);

  useEffect(() => {
    if (!accountSub) return;
    try {
      const saved = localStorage.getItem(`signmate_user_profile_meta_${accountSub}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.phoneNumber) setPhoneNumber(parsed.phoneNumber);
        if (parsed.organization) setOrganization(parsed.organization);
      } else {
        const defaultOrg =
          primaryRole === "researcher"
            ? "SignMate Research Lab · RUPP"
            : primaryRole === "admin"
            ? "SignMate Systems Administration"
            : "SignMate Citizen Community";
        setPhoneNumber("+855 96 821 4590");
        setOrganization(defaultOrg);
      }
    } catch {
      // Ignore parsing errors
    }
  }, [accountSub, primaryRole]);

  useEffect(() => {
    return () => {
      if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
      if (mediaPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(mediaPreviewUrl);
    };
  }, [profileImagePreview, mediaPreviewUrl]);


  const handleCopyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(language === "kh" ? "បានចម្លងទៅក្ដារតម្បៀតខ្ទាស់" : "Copied to clipboard");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error(language === "kh" ? "មិនអាចចម្លងបានទេ" : "Failed to copy");
    }
  };

  const handleSpeak = async (text: string, english: string, mode: "khmer" | "english" = "khmer") => {
    playAudioChime();
    await speakTranslation({
      text,
      english,
      langMode: mode,
      onKhmerUnavailable: () =>
        toast.info(language === "kh" ? "មិនមានសំឡេងខ្មែរទេ។ ប្រើប្រាស់សំឡេងអង់គ្លេសជំនួស។" : "Khmer TTS voice unavailable; playing English audio instead."),
    });
  };

  // Detection Lab handlers
  const handleLabPrediction = (pred: Prediction) => {
    if (pred && pred.text) {
      setLabPrediction(pred);
    }
    if (!eventGateRef.current.accept(pred, Date.now())) return;

    const detectedText = pred.khmer_text || pred.text;
    if (
      targetPracticeSign &&
      (detectedText.includes(targetPracticeSign) || targetPracticeSign.includes(detectedText)) &&
      pred.confidence >= 0.6
    ) {
      if (!hasMatchedTarget) {
        setHasMatchedTarget(true);
        playAudioChime();
        toast.success(
          language === "kh"
            ? `អបអរសាទរ! អ្នកបានធ្វើកាយវិការ "${targetPracticeSign}" បានត្រឹមត្រូវ (${Math.round(pred.confidence * 100)}%)!`
            : `Target match! Correctly signed "${targetPracticeSign}" (${Math.round(pred.confidence * 100)}%)!`
        );
      }
    }

    if (pred.confidence >= 0.5 && pred.text && pred.text !== "waiting") {
      setLabSentence((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].text === pred.text) return prev;
        return [...prev, pred];
      });

      setHistory((prev) => [
        {
          id: `lab-${Date.now()}`,
          khmer: pred.khmer_text || pred.text,
          english: pred.text,
          confidence: pred.confidence,
          mode: "camera",
          time: language === "kh" ? "ទើបតែឥឡូវ" : "Just now",
        },
        ...prev.slice(0, 19),
      ]);

      if (token) {
        void savePredictionHistory(
          apiUrl,
          {
            kind: "sign_result",
            text: pred.text,
            khmer_text: pred.khmer_text || null,
            category: "camera",
            confidence: pred.confidence,
          },
          token
        ).catch(() => {});
      }
    }
  };

  const copyLabPrediction = () => {
    if (labPrediction?.text) {
      const copyVal =
        language === "kh" && labPrediction.khmer_text
          ? `${labPrediction.khmer_text} (${labPrediction.text})`
          : labPrediction.text;
      navigator.clipboard.writeText(copyVal);
      setLabCopied(true);
      toast.success(language === "kh" ? "បានចម្លងទៅក្ដារតម្បៀតខ្ទាស់" : "Copied to clipboard");
      setTimeout(() => setLabCopied(false), 2000);
    }
  };

  const handleLabFileUpload = async (file: File, type: "image" | "video") => {
    if (!token) {
      toast.error(language === "kh" ? "សូមចូលប្រើប្រាស់គណនីជាមុនសិន" : "Please sign in first");
      return;
    }
    setIsLabUploading(true);
    setLabUploadStatus(language === "kh" ? "កំពុងវិភាគឯកសារ..." : "Analyzing media file...");
    try {
      const result = await predictMediaFile(apiUrl, file, type, fetch, token);
      handleLabPrediction(result);
      setLabUploadStatus(language === "kh" ? "វិភាគបានជោគជ័យ" : "Analysis complete.");
      setLabStatus("Media prediction complete.");
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Upload failed";
      setLabUploadStatus(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsLabUploading(false);
    }
  };

  const speakLabSentence = (mode: "khmer" | "english" = language === "kh" ? "khmer" : "english") => {
    if (labSentence.length === 0) return;
    const khmerSentence = labSentence.map((w) => w.khmer_text || w.text).join(" ");
    const engSentence = labSentence.map((w) => w.text || w.khmer_text).join(" ");
    void handleSpeak(khmerSentence, engSentence, mode);
  };

  // Media Translate handlers
  const handleMediaFileSelect = (e: ChangeEvent<HTMLInputElement>, type: "image" | "video") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (mediaPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(mediaPreviewUrl);

    setMediaFile(file);
    setMediaFileType(type);
    setMediaPreviewUrl(URL.createObjectURL(file));
    setMediaResult(null);
  };

  const handleAnalyzeMedia = async () => {
    if (!mediaFile) return;
    setIsAnalyzingMedia(true);
    setMediaResult(null);
    setSentenceResult(null);
    try {
      if (mediaAnalysisMode === "sentence" && mediaFileType === "video") {
        const res = await predictSentenceVideo(apiUrl, mediaFile, fetch, token);
        setSentenceResult(res);
        playAudioChime();
        toast.success(language === "kh" ? "ការវិភាគប្រយោគបានជោគជ័យ!" : "Sentence video analysis successful!");

        setHistory((prev) => [
          {
            id: `sentence-${Date.now()}`,
            khmer: res.khmer_text || res.text,
            english: res.text,
            confidence: res.confidence,
            mode: "video",
            time: language === "kh" ? "ទើបតែឥឡូវ" : "Just now",
          },
          ...prev.slice(0, 19),
        ]);

        if (token) {
          void savePredictionHistory(
            apiUrl,
            {
              kind: "sentence",
              text: res.text,
              khmer_text: res.khmer_text || null,
              category: "video",
              confidence: res.confidence,
            },
            token
          ).catch(() => {});
        }
      } else {
        const res = await predictMediaFile(apiUrl, mediaFile, mediaFileType, fetch, token);
        setMediaResult(res);
        playAudioChime();
        toast.success(language === "kh" ? "ការវិភាគបានជោគជ័យ!" : "Media analysis successful!");

        setHistory((prev) => [
          {
            id: `media-${Date.now()}`,
            khmer: res.khmer_text || res.text,
            english: res.text,
            confidence: res.confidence,
            mode: mediaFileType,
            time: language === "kh" ? "ទើបតែឥឡូវ" : "Just now",
          },
          ...prev.slice(0, 19),
        ]);

        if (token) {
          void savePredictionHistory(
            apiUrl,
            {
              kind: "sign_result",
              text: res.text,
              khmer_text: res.khmer_text || null,
              category: mediaFileType,
              confidence: res.confidence,
            },
            token
          ).catch(() => {});
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Media analysis failed";
      toast.error(msg);
    } finally {
      setIsAnalyzingMedia(false);
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (token && !id.startsWith("h-") && !id.startsWith("lab-") && !id.startsWith("media-")) {
      try {
        await deletePredictionHistory(apiUrl, id, token);
      } catch {
        // Non-blocking
      }
    }
  };

  // Admin Toggle Researcher role
  const handleToggleResearcher = async (targetUserId: string, enable: boolean) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/api/v1/admin/users/${targetUserId}/researcher`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enabled: enable }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || json.message || "Failed to update researcher role");
      toast.success(enable ? "Researcher role granted" : "Researcher role revoked");
      setAdminUsers((prev) =>
        prev.map((u) => {
          if (u.id !== targetUserId) return u;
          const currentRoles = u.roles || [];
          const nextRoles = enable
            ? [...currentRoles.filter((r) => r.toLowerCase() !== "researcher"), "researcher"]
            : currentRoles.filter((r) => r.toLowerCase() !== "researcher");
          return { ...u, roles: nextRoles };
        })
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Role update error");
    }
  };

  // Admin Reload Active Model
  const handleReloadModel = async () => {
    if (!token) {
      toast.error(
        language === "kh"
          ? "សូមចូលប្រើប្រាស់ជាអ្នកគ្រប់គ្រងដើម្បីផ្ទុកឡើងវិញ"
          : "Please sign in with administrator credentials to reload AI model"
      );
      return;
    }
    setIsReloadingModel(true);
    try {
      const modelData = await reloadActiveModel(apiUrl, token);
      setActiveModel(modelData);
      toast.success(
        language === "kh"
          ? `បានផ្ទុកឡើងវិញនូវម៉ូឌែល AI (${modelData.model_version || "ចុងក្រោយ"})!`
          : `Active model (${modelData.model_version || "latest"}) reloaded successfully!`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Model reload failed");
    } finally {
      setIsReloadingModel(false);
    }
  };

  const beginProfileEdit = () => {
    setDraftDisplayName(displayName);
    setDraftPhoneNumber(phoneNumber || "+855 96 821 4590");
    setDraftOrganization(
      organization ||
        (primaryRole === "researcher"
          ? "SignMate Research Lab · RUPP"
          : primaryRole === "admin"
          ? "SignMate Systems Administration"
          : "SignMate Citizen Community")
    );
    setSelectedProfileImage(undefined);
    setProfileImagePreview(undefined);
    setProfileFormError(null);
    setIsEditingProfile(true);
  };

  const cancelProfileEdit = () => {
    if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
    setSelectedProfileImage(undefined);
    setProfileImagePreview(undefined);
    setProfileFormError(null);
    setIsEditingProfile(false);
  };

  const handleProfileImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setProfileFormError(language === "kh" ? "ទំហំរូបភាពត្រូវតែតិចជាង 2MB" : "Image size must be under 2MB");
      return;
    }
    if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
    setSelectedProfileImage(file);
    setProfileImagePreview(URL.createObjectURL(file));
    setProfileFormError(null);
  };

  const handleSaveProfile = async () => {
    if (!token) return;
    const trimmed = draftDisplayName.trim();
    if (!trimmed) {
      setProfileFormError(language === "kh" ? "សូមបញ្ចូលឈ្មោះបង្ហាញ" : "Display name cannot be empty");
      return;
    }
    setIsSavingProfile(true);
    setProfileFormError(null);
    try {
      await updateMyProfile(apiUrl, token, trimmed, selectedProfileImage);
      await refreshProfile();
      try {
        if (accountSub) {
          localStorage.setItem(
            `signmate_user_profile_meta_${accountSub}`,
            JSON.stringify({
              phoneNumber: draftPhoneNumber.trim(),
              organization: draftOrganization.trim(),
            })
          );
        }
        setPhoneNumber(draftPhoneNumber.trim());
        setOrganization(draftOrganization.trim());
      } catch {
        // Ignore local storage quota/security errors
      }
      toast.success(language === "kh" ? "ព័ត៌មានគណនីត្រូវបានកែប្រែជោគជ័យ" : "Profile updated successfully");
      setIsEditingProfile(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      setProfileFormError(msg);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const filteredSamples = useMemo(() => {
    if (sampleCategoryFilter === "all") return OVERVIEW_SAMPLE_SIGNS;
    return OVERVIEW_SAMPLE_SIGNS.filter((s) => s.categoryKey === sampleCategoryFilter);
  }, [sampleCategoryFilter]);

  const currentSample = OVERVIEW_SAMPLE_SIGNS[selectedSampleIndex] ?? OVERVIEW_SAMPLE_SIGNS[0];

  const filteredVocabulary = useMemo(() => {
    return KHMER_ESSENTIAL_SIGNS.filter((sign) => {
      const matchesSearch =
        sign.khmer.toLowerCase().includes(vocabSearch.toLowerCase()) ||
        sign.english.toLowerCase().includes(vocabSearch.toLowerCase()) ||
        sign.phonetic.toLowerCase().includes(vocabSearch.toLowerCase());
      const matchesCategory =
        vocabCategory === "all" ||
        sign.category.toLowerCase() === vocabCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [vocabSearch, vocabCategory]);

  const avgConfidence = useMemo(() => {
    if (history.length === 0) return 95;
    const sum = history.reduce((acc, curr) => acc + curr.confidence, 0);
    return Math.round((sum / history.length) * 100);
  }, [history]);

  if (!isReady || profileLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#060911] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-emerald-500 dark:text-emerald-400 animate-spin mb-3" />
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.sessionStatus}...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-[#060911] text-slate-900 dark:text-slate-100 flex items-center justify-center overflow-hidden p-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 w-full max-w-md animate-in fade-in duration-300">
          <Card className="border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#090d18]/90 text-slate-900 dark:text-white shadow-2xl rounded-3xl p-7 sm:p-9 backdrop-blur-xl">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/10">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-center mb-2">
              {language === "kh" ? "សូមចូលគណនីដើម្បីបន្ត" : "Sign In Required"}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center mb-6 leading-relaxed">
              {language === "kh"
                ? "សូមចូលគណនីដើម្បីចូលមើលផ្ទាំងគ្រប់គ្រង និងការបកប្រែកាយវិការភាសាផ្ទាល់ខ្លួន។"
                : "Please sign in to access your personal SignMate recognition studio, practice lab, and history."}
            </p>
            <div className="flex flex-col gap-2.5">
              <Button onClick={() => login()} className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-600/25 cursor-pointer">
                {language === "kh" ? "ចូលគណនីជាមួយ Keycloak" : "Sign In with Keycloak"}
              </Button>
              <Button asChild variant="outline" className="w-full h-11 rounded-xl border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer">
                <Link href="/">{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Navigation Items Component
  const renderNavLinks = (onSelect?: () => void) => (
    <div className="space-y-5">
      {/* Group 1: Signer Studio */}
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
          {language === "kh" ? "ស្ទូឌីយោបកប្រែ" : "Signer Studio"}
        </p>

        {/* Tab 1: Overview */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("dashboard");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "dashboard"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-3">
            <LayoutDashboard className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
            <span>{language === "kh" ? "ទិដ្ឋភាពទូទៅ" : "Overview"}</span>
          </div>
          {activeNavTab === "dashboard" && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
          )}
        </button>

        {/* Tab 2: Camera */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("detection");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "detection"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-3">
            <Camera className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400" />
            <span>{language === "kh" ? "កាមេរ៉ា" : "Camera"}</span>
          </div>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
        </button>

        {/* Tab 3: Media Translate */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("media");
            onSelect?.();
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "media"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
          }`}
        >
          <Video className="w-4.5 h-4.5 text-cyan-500 dark:text-cyan-400" />
          <span>{language === "kh" ? "បកប្រែរូបភាព & វីដេអូ" : "Media Translate"}</span>
        </button>
      </div>

      {/* Group 2: Learning & Reference */}
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
          {language === "kh" ? "ការរៀនសូត្រ & វាក្យសព្ទ" : "Learning & Library"}
        </p>

        {/* Tab 4: Sign Vocabulary */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("vocabulary");
            onSelect?.();
          }}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "vocabulary"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
          }`}
        >
          <BookOpen className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
          <span>{language === "kh" ? "វាក្យសព្ទកាយវិការខ្មែរ" : "Sign Vocabulary"}</span>
        </button>
      </div>

      {/* Group 3: Role-Specific Advanced Tools */}
      {/* ── For Researcher or Admin: Expanded Researcher Tools ── */}
      {(hasResearcherRole || isAdmin) && (
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
            {language === "kh" ? "ឧបករណ៍ស្រាវជ្រាវ AI" : "Researcher Tools"}
          </p>

          {/* Sub-feature 1: Dataset Collections */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("researcher");
              setResearcherSubView("mine");
              setResearcherStage("list");
              onSelect?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "researcher" && researcherSubView === "mine" && researcherStage === "list"
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <Database className="w-4.5 h-4.5 text-teal-500 dark:text-teal-400" />
            <span>{language === "kh" ? "កម្រងសំណុំទិន្នន័យ" : "Dataset Collections"}</span>
          </button>

          {/* Sub-feature 2: Dataset Upload & Ingest */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("researcher");
              setResearcherSubView("mine");
              setResearcherStage("source");
              onSelect?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "researcher" && researcherSubView === "mine" && (researcherStage === "source" || researcherStage === "upload")
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <UploadCloud className="w-4.5 h-4.5 text-cyan-500 dark:text-cyan-400" />
            <span>{language === "kh" ? "បង្ហោះ & បញ្ចូលទិន្នន័យ" : "Upload & Ingest"}</span>
          </button>

          {/* Sub-feature 3: Peer Review Queue */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("researcher");
              setResearcherSubView("reviews");
              setResearcherStage("list");
              onSelect?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "researcher" && researcherSubView === "reviews"
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <ClipboardCheck className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400" />
            <span>{language === "kh" ? "ជួរពិនិត្យផ្ទៀងផ្ទាត់" : "Peer Review Queue"}</span>
          </button>

          {/* Sub-feature 4: AI Model Telemetry */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("researcher");
              setResearcherSubView("telemetry");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "researcher" && researcherSubView === "telemetry"
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <Cpu className="w-4.5 h-4.5 text-teal-500 dark:text-teal-400" />
              <span>{language === "kh" ? "គំរូ AI & Telemetry" : "AI Model Telemetry"}</span>
            </div>
            {activeNavTab === "researcher" && researcherSubView === "telemetry" && (
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 dark:bg-teal-400 animate-pulse" />
            )}
          </button>
        </div>
      )}

      {/* ── For Admin: Expanded Admin Console ── */}
      {isAdmin && (
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
            {language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}
          </p>

          {/* Admin Feature 1: Dataset Reviews */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("reviews");
              onSelect?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "reviews"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <ShieldCheck className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
            <span>{language === "kh" ? "ការអនុម័តសំណុំទិន្នន័យ" : "Dataset Reviews"}</span>
          </button>

          {/* Admin Feature 2: User Access & Roles */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("users");
              onSelect?.();
              setTimeout(() => {
                const el = document.getElementById("admin-user-management-section");
                el?.scrollIntoView({ behavior: "smooth", block: "start" });
              }, 50);
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "users"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <Users className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
            <span>{language === "kh" ? "គ្រប់គ្រងអ្នកប្រើ & សិទ្ធិ" : "User Access & Roles"}</span>
          </button>

          {/* Admin Feature 3: Reload AI Model */}
          <button
            type="button"
            onClick={() => {
              handleReloadModel();
              onSelect?.();
            }}
            disabled={isReloadingModel}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-all duration-150 cursor-pointer"
          >
            <RefreshCw className={`w-4.5 h-4.5 text-amber-500 dark:text-amber-400 ${isReloadingModel ? "animate-spin" : ""}`} />
            <span>{language === "kh" ? "ផ្ទុកម៉ូដែលឡើងវិញ" : "Reload AI Model"}</span>
          </button>

          {/* Admin Feature 4: Full /admin Suite */}
          <Link
            href="/admin"
            onClick={() => onSelect?.()}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-all duration-150 cursor-pointer"
          >
            <ExternalLink className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
            <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងធំ (/admin)" : "Admin Portal Suite"}</span>
          </Link>
        </div>
      )}

      {/* ── For Citizen Signer: Restricted Researcher Info ── */}
      {!hasResearcherRole && !isAdmin && (
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
            {language === "kh" ? "ឧបករណ៍កម្រិតខ្ពស់" : "Advanced"}
          </p>

          <button
            type="button"
            onClick={() => {
              setIsRoleCapabilitiesModalOpen(true);
              onSelect?.();
            }}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-all duration-150 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <FlaskConical className="w-4.5 h-4.5 text-teal-500 dark:text-teal-400" />
              <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ AI" : "Researcher Lab"}</span>
            </div>
            <span className="text-xs text-slate-400 font-medium">
              {language === "kh" ? "កម្រិតខ្ពស់" : "Restricted"}
            </span>
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-[#050811] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row overflow-hidden antialiased selection:bg-emerald-500/20 selection:text-emerald-400 transition-colors">
      {/* ── Mobile Sticky Top App Bar (Visible only on screens < md) ── */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-[#080c16] border-b border-slate-200 dark:border-slate-800 z-30 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
            aria-label="Open sidebar menu"
          >
            <Menu className="w-5 h-5" />
          </Button>
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-md shadow-emerald-500/20 text-white shrink-0">
              <Hand className="w-4 h-4 text-white" />
            </div>
            <span className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white">SignMate</span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick Theme Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            className="h-8 w-8 p-0 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title={theme === "dark" ? (language === "kh" ? "ប្តូរទៅពន្លឺ" : "Light Mode") : (language === "kh" ? "ប្តូរទៅងងឹត" : "Dark Mode")}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-500" />}
          </Button>

          {/* Quick Language Toggle */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === "kh" ? "en" : "kh")}
            className="h-8 px-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg flex items-center gap-1"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ខ្មែរ" : "EN"}</span>
          </Button>

          {/* User Avatar Button */}
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="h-8 w-8 rounded-lg overflow-hidden border border-emerald-500/30 flex items-center justify-center cursor-pointer hover:border-emerald-400 transition-colors"
          >
            <Avatar className="h-full w-full">
              <AvatarImage src={profileImageUrl} className="object-cover" />
              <AvatarFallback className="bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white text-[11px] font-bold">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </header>

      {/* ── Mobile Sidebar Drawer (Overlay) ── */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-[#080c18] border-r border-slate-200 dark:border-slate-800 flex flex-col h-full z-10 animate-in slide-in-from-left duration-200 shadow-2xl overflow-hidden">
            {/* Pinned Drawer Header */}
            <div className="p-5 pb-3 border-b border-slate-200 dark:border-slate-800/80 shrink-0 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-md shadow-emerald-500/20 text-white shrink-0">
                  <Hand className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">SignMate</span>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">Khmer AI Studio</p>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Scrollable Navigation Items */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 py-4 space-y-6">
              {renderNavLinks(() => setIsMobileSidebarOpen(false))}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="p-5 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0 bg-white dark:bg-[#080c18]">
              <button
                type="button"
                onClick={() => {
                  setActiveNavTab("detection");
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{language === "kh" ? "បើកស្ទូឌីយោពេញលេញ" : "Launch Full Studio"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRoleCapabilitiesModalOpen(true);
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer group"
              >
                <Award className="w-4 h-4 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
                <span>{language === "kh" ? "សមត្ថភាពតួនាទី" : "Role Capabilities"}</span>
              </button>
              <Link
                href="/"
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* ── 1. Desktop Left Sidebar Navigation (Pinned Viewport Height & Sticky Footer) ── */}
      <aside className="hidden md:flex w-64 lg:w-72 bg-white dark:bg-[#080c16] border-r border-slate-200 dark:border-slate-800/80 flex-col h-screen shrink-0 overflow-hidden transition-colors">
        {/* Pinned Top Brand Logo Header */}
        <div className="p-4 lg:p-5 pb-3 border-b border-slate-100 dark:border-slate-800/50 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors group"
            title="Return to SignMate Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/25 text-white group-hover:scale-105 transition-all duration-300 shrink-0">
              <Hand className="w-5 h-5 text-white transition-transform group-hover:rotate-12 duration-300 drop-shadow-xs" />
            </div>
            <div className="min-w-0">
              <span className="font-black text-lg tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                SignMate
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  AI
                </span>
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Khmer Sign Studio</p>
            </div>
          </Link>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 lg:p-5 py-3 space-y-6">
          {renderNavLinks()}
        </div>

        {/* Sticky Pinned Footer */}
        <div className="p-4 lg:p-5 pt-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2 shrink-0 bg-white dark:bg-[#080c16] z-10">
          <button
            type="button"
            onClick={() => setIsRoleCapabilitiesModalOpen(true)}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all cursor-pointer group"
          >
            <Award className="w-4 h-4 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
            <span>{language === "kh" ? "សមត្ថភាពតួនាទី" : "Role Capabilities"}</span>
          </button>

          <Link
            href="/"
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all group"
          >
            <ArrowLeft className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 hover:bg-slate-200/80 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 transition-all group text-left cursor-pointer"
            title="Open account settings"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-10 w-10 rounded-xl border border-emerald-500/30">
                <AvatarImage src={profileImageUrl} className="object-cover" />
                <AvatarFallback className="bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white font-bold text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{email}</p>
              </div>
            </div>

            <ChevronRight className="w-4.5 h-4.5 text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-white transition-colors" />
          </button>
        </div>
      </aside>

      {/* ── 2. Full-Width Main Content Workspace (Independently scrollable) ── */}
      <main className="flex-1 h-full p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto w-full">
        {/* Modern Top Workspace Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/70">
          {/* Breadcrumb Path & Role Badge */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="text-slate-500 font-medium">SignMate</span>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="font-semibold text-slate-900 dark:text-white capitalize">
              {activeNavTab === "dashboard"
                ? language === "kh" ? "ទិដ្ឋភាពទូទៅ" : "Overview"
                : activeNavTab === "detection"
                ? language === "kh" ? "កាមេរ៉ា" : "Camera"
                : activeNavTab === "media"
                ? language === "kh" ? "បកប្រែរូបភាព & វីដេអូ" : "Media Translate"
                : activeNavTab === "vocabulary"
                ? language === "kh" ? "វាក្យសព្ទកាយវិការខ្មែរ" : "Sign Vocabulary"
                : activeNavTab === "researcher"
                ? (researcherSubView === "telemetry"
                    ? (language === "kh" ? "គំរូ AI & Telemetry" : "AI Model Telemetry")
                    : (language === "kh" ? "បន្ទប់ស្រាវជ្រាវ AI" : "Researcher Lab"))
                : language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}
            </span>

            {/* Role Badge with Role Capabilities Modal trigger */}
            <button
              type="button"
              onClick={() => setIsRoleCapabilitiesModalOpen(true)}
              className="cursor-pointer transition-transform hover:scale-105 active:scale-95"
              title={language === "kh" ? "ចុចដើម្បីមើលសមត្ថភាពតួនាទីទាំងអស់" : "Click to view all role capabilities & permissions"}
            >
              <Badge
                variant="outline"
                className={`text-[10px] px-2 py-0.5 rounded-full font-semibold cursor-pointer ${
                  isAdmin
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20"
                    : hasResearcherRole
                    ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30 hover:bg-teal-500/20"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                }`}
              >
                {isAdmin
                  ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator"
                  : hasResearcherRole
                  ? language === "kh" ? "អ្នកស្រាវជ្រាវ (Researcher)" : "Researcher"
                  : language === "kh" ? "អ្នកប្រើប្រាស់ (User)" : "Citizen Signer"}
                <span className="ml-1 opacity-70">ⓘ</span>
              </Badge>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Live API Health Status */}
            <div
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                isApiHealthy === true
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                  : isApiHealthy === false
                  ? "bg-rose-500/10 text-rose-500 dark:text-rose-400 border-rose-500/30"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isApiHealthy ? "bg-emerald-500 dark:bg-emerald-400 animate-pulse" : "bg-rose-500 dark:bg-rose-400"}`} />
              <span>{isApiHealthy ? (language === "kh" ? "ម៉ាស៊ីនបម្រើបើក" : "Backend Online") : (language === "kh" ? "ម៉ាស៊ីនបម្រើបិទ" : "Backend Offline")}</span>
            </div>

            {/* Dark / Light Mode Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="h-8 rounded-full text-xs font-semibold border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer shadow-xs transition-colors"
              title={theme === "dark" ? (language === "kh" ? "ប្តូរទៅពន្លឺ (Light Mode)" : "Switch to Light Mode") : (language === "kh" ? "ប្តូរទៅងងឹត (Dark Mode)" : "Switch to Dark Mode")}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline text-xs">{language === "kh" ? "ពន្លឺ" : "Light"}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="hidden sm:inline text-xs">{language === "kh" ? "ងងឹត" : "Dark"}</span>
                </>
              )}
            </Button>

            {/* Bilingual Switcher (ខ្មែរ / EN) */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLanguage(language === "kh" ? "en" : "kh")}
              className="h-8 rounded-full text-xs font-semibold border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Switch language between Khmer and English"
            >
              <Languages className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>{language === "kh" ? "ភាសាខ្មែរ (KM)" : "English (EN)"}</span>
            </Button>

            {/* Primary Action Button: Launch Full Live Studio */}
            <Button
              size="sm"
              onClick={() => setActiveNavTab("detection")}
              className="h-8 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{language === "kh" ? "បើកស្ទូឌីយោពេញ" : "Launch Studio"}</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            VIEW A: OVERVIEW & 3D GESTURE SAMPLES (activeNavTab === "dashboard")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* ── Modernized Glassmorphic Welcome Card ── */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50/90 via-white to-slate-50 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-[#080c18] border border-emerald-200/80 dark:border-emerald-500/20 p-6 sm:p-7 shadow-lg dark:shadow-xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {isAdmin
                        ? language === "kh"
                          ? "ស្ទូឌីយោកាយវិការខ្មែរ AI · ផ្ទាំងគ្រប់គ្រងអ្នកគ្រប់គ្រង"
                          : "Khmer Sign AI Studio · Administrator Workspace"
                        : hasResearcherRole
                        ? language === "kh"
                          ? "ស្ទូឌីយោកាយវិការខ្មែរ AI · បន្ទប់ស្រាវជ្រាវ AI"
                          : "Khmer Sign AI Studio · Researcher Workspace"
                        : language === "kh"
                        ? "ស្ទូឌីយោកាយវិការខ្មែរ AI · កន្លែងអនុវត្តផ្ទាល់"
                        : "Khmer Sign AI Studio · Citizen Signer Workspace"}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                    {getGreeting()}, {displayName}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {isAdmin
                      ? language === "kh"
                        ? "គ្រប់គ្រងគណនីអ្នកប្រើប្រាស់ ពិនិត្យសំណុំទិន្នន័យស្រាវជ្រាវ តាមដានស្ថានភាព AI Model និងសាកល្បងការបកប្រែកាយវិការតាមពេលវេលាជាក់ស្តែង។"
                        : "Manage user account privileges, review submitted datasets, monitor inference model health, and inspect real-time gesture translation."
                      : hasResearcherRole
                      ? language === "kh"
                        ? "វិភាគគំរូនឺរ៉ូន 21-Landmarks បង្កើតនិងគ្រប់គ្រងសំណុំទិន្នន័យកាយវិការខ្មែរ ចូលរួមការវាយតម្លៃ Peer-Review និងសាកល្បងម៉ូដែល AI ផ្ទាល់។"
                        : "Analyze 21-landmark neural streams, manage dataset collections, participate in peer review workflows, and benchmark live AI inference."
                      : language === "kh"
                      ? "ហ្វឹកហាត់កាយវិការជាមួយរូបតំណាងដៃ 3D Hologram ជាក់ស្តែង ដំណើរការការស្វែងរកកាយវិការកាមេរ៉ា AI ផ្ទាល់ និងតាមដានវឌ្ឍនភាពរបស់អ្នក។"
                      : "Practice gestures with the interactive 3D Hologram Hand, run real-time camera AI detection, and explore Cambodian Sign Language vocabulary."}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    {isAdmin ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => setActiveNavTab("admin")}
                          className="rounded-xl text-xs bg-amber-600 hover:bg-amber-500 text-white gap-1.5 cursor-pointer font-semibold shadow-xs"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រង Admin" : "Admin Console"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("researcher")}
                          className="rounded-xl text-xs border-teal-300 dark:border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 gap-1.5 cursor-pointer"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ" : "Researcher Lab"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("detection")}
                          className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "កាមេរ៉ាផ្ទាល់" : "Live Camera"}</span>
                        </Button>
                      </>
                    ) : hasResearcherRole ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => setActiveNavTab("researcher")}
                          className="rounded-xl text-xs bg-teal-600 hover:bg-teal-500 text-white gap-1.5 cursor-pointer font-semibold shadow-xs"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "ចូលបន្ទប់ស្រាវជ្រាវ AI" : "Enter Researcher Lab"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setActiveNavTab("researcher");
                            setResearcherSubView("mine");
                            setResearcherStage("list");
                          }}
                          className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer font-semibold"
                        >
                          <FolderOpen className="w-3.5 h-3.5 text-teal-500" />
                          <span>{language === "kh" ? "កម្រងសំណុំទិន្នន័យ" : "Dataset Collections"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("detection")}
                          className="rounded-xl text-xs border-emerald-300 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 gap-1.5 cursor-pointer"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "កាមេរ៉ាផ្ទាល់" : "Live Camera"}</span>
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          onClick={() => setActiveNavTab("detection")}
                          className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 cursor-pointer font-semibold shadow-xs"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "ចាប់ផ្តើមអនុវត្តកាមេរ៉ា" : "Start Live Detection"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("media")}
                          className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "បញ្ចូលឯកសារមេឌៀ" : "Upload Media"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("vocabulary")}
                          className="rounded-xl text-xs border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "វាក្យសព្ទកាយវិការ" : "Sign Vocabulary"}</span>
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                <div className="z-10 bg-amber-50/80 dark:bg-slate-900/80 border border-amber-200/80 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 max-w-xs shrink-0 shadow-md">
                  <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                    <Lightbulb className="w-4 h-4" />
                    <span>{language === "kh" ? "ការណែនាំអនុវត្ត" : "Practice Guidance"}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {language === "kh"
                      ? "ពិនិត្យគំរូដៃ 3D ខាងក្រោម ដើម្បីស្វែងយល់ពីសន្លាក់ម្រាមដៃ និងកាយវិការ មុនពេលបើកកាមេរ៉ាអនុវត្តផ្ទាល់។"
                      : "Rotate the 3D hand sample below to study finger articulation and knuckle depth before testing your live camera gesture."}
                  </p>
                </div>
              </div>
            </div>

            {/* ── Role-Specific Operational Quick Banner ── */}
            {isAdmin && (
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {language === "kh" ? "របៀបអ្នកគ្រប់គ្រងប្រព័ន្ធ (Admin Mode)" : "System Administrator Control Strip"}
                      </span>
                      <Badge variant="outline" className="text-[9px] border-amber-500/40 text-amber-500 bg-amber-500/10">
                        Admin Privileges
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === "kh"
                        ? "គ្រប់គ្រងសិទ្ធិគណនីអ្នកប្រើប្រាស់ ពិនិត្យសំណុំទិន្នន័យ និងបញ្ជា reload AI model"
                        : "Manage user account privileges, review submitted datasets, and trigger live model reloads."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleReloadModel}
                    disabled={isReloadingModel}
                    className="h-8 rounded-xl text-xs border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isReloadingModel ? "animate-spin" : ""}`} />
                    <span>Reload AI Model</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveNavTab("admin")}
                    className="h-8 rounded-xl text-xs border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1 cursor-pointer"
                  >
                    <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រង" : "Admin Console"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            )}

            {hasResearcherRole && !isAdmin && (
              <div className="p-4 rounded-2xl bg-teal-500/5 border border-teal-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-500 flex items-center justify-center shrink-0">
                    <FlaskConical className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {language === "kh" ? "សិទ្ធិស្រាវជ្រាវសកម្ម (Researcher Active)" : "Researcher Telemetry & Workspace"}
                      </span>
                      <Badge variant="outline" className="text-[9px] border-teal-500/40 text-teal-400 bg-teal-500/10">
                        Researcher Privileges
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === "kh"
                        ? "ចូលដំណើរការបន្ទប់ពិសោធន៍ AI បង្កើត Version សំណុំទិន្នន័យ និងចូលរួមវាយតម្លៃ Peer-Review"
                        : "Access 21-landmark neural telemetry, author dataset versions, and participate in peer reviews."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveNavTab("researcher");
                      setResearcherSubView("mine");
                      setResearcherStage("list");
                    }}
                    className="h-8 rounded-xl text-xs border-teal-300 dark:border-teal-500/30 text-teal-700 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-500/10 gap-1.5 cursor-pointer font-semibold"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-teal-500" />
                    <span>{language === "kh" ? "កម្រងសំណុំទិន្នន័យ" : "Datasets"}</span>
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setActiveNavTab("researcher")}
                    className="h-8 rounded-xl text-xs bg-teal-600 hover:bg-teal-500 text-white gap-1 font-semibold cursor-pointer shadow-xs"
                  >
                    <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ" : "Open Lab"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            )}

            {/* ── 4 Fast-Discovery Action Cards ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => setActiveNavTab("detection")}
                className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group space-y-2.5 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                    {language === "kh" ? "កាមេរ៉ាស្វែងរកផ្ទាល់" : "Live Camera Lab"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "បកប្រែកាយវិការតាមពេលវេលាជាក់ស្តែង" : "Real-time gesture recognition from webcam"}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setActiveNavTab("media")}
                className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group space-y-2.5 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
                    {language === "kh" ? "បកប្រែរូបភាព & វីដេអូ" : "Media Translate"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "បញ្ចូលរូបថត ឬឃ្លីបវីដេអូកាយវិការ" : "Upload photos or video clips for inference"}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setActiveNavTab("vocabulary")}
                className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group space-y-2.5 shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors">
                    {language === "kh" ? "វាក្យសព្ទកាយវិការ" : "Sign Vocabulary"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "រៀនពាក្យខ្មែរសំខាន់ៗ និងស្តាប់សំឡេង" : "Learn core KSL signs with native audio"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveNavTab("detection")}
                className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/80 via-slate-50 to-slate-100/80 dark:from-emerald-950/40 dark:via-[#0a1120] dark:to-[#050811] border border-emerald-500/30 hover:border-emerald-500/60 transition-all group space-y-3 block text-left w-full shadow-xs cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-base sm:text-lg font-black text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1.5">
                    <span>{language === "kh" ? "ស្ទូឌីយោពេញលេញ" : "Full Live Studio"}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {language === "kh" ? "ចូលប្រើស្ទូឌីយោបកប្រែពេញលេញ" : "Fullscreen translation & sentence builder"}
                  </p>
                </div>
              </button>
            </div>

            {/* ── 3D GESTURE SAMPLE PLAYGROUND (Side-by-Side: Info + VolumetricHologramHand) ── */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === "kh" ? "កន្លែងហ្វឹកហាត់គំរូកាយវិការ 3D" : "3D Gesture Sample Playground"}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === "kh"
                        ? "ជ្រើសរើសគំរូកាយវិការខាងក្រោម ដើម្បីមើលចលនាដៃ 3D Hologram និងចាក់សំឡេង"
                        : "Select any sample sign below to animate the 3D hologram hand and hear native audio"}
                    </p>
                  </div>
                </div>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTargetPracticeSign(currentSample.khmer);
                    setHasMatchedTarget(false);
                    setActiveNavTab("detection");
                  }}
                  className="rounded-xl text-xs border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "អនុវត្តកាយវិការនេះក្នុង Lab" : "Practice This in Detection Lab"}</span>
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>

              {/* Sample Signs Selector Pills */}
              <div className="flex flex-wrap gap-2.5">
                {OVERVIEW_SAMPLE_SIGNS.map((item, idx) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedSampleIndex(idx)}
                    className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
                      selectedSampleIndex === idx
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20 scale-[1.02]"
                        : "bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <span>{item.khmer}</span>
                    <span className="text-xs opacity-75">({item.english.split("/")[0].trim()})</span>
                  </button>
                ))}
              </div>

              {/* Side-by-Side: 3D Hologram Hand + Sign Details */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl bg-gradient-to-br from-slate-50/90 via-slate-100/70 to-emerald-50/20 dark:from-[#0a1120] dark:via-[#090d18] dark:to-[#050811] border border-slate-200 dark:border-slate-800 p-6 items-center">
                {/* Left: Sign Information & Audio (5 cols) */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge variant="outline" className="text-xs px-3 py-1 font-semibold border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                      {language === "kh" ? currentSample.categoryKh : currentSample.categoryEn}
                    </Badge>
                    <Badge variant="outline" className="text-xs px-3 py-1 font-semibold border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                      {currentSample.difficulty}
                    </Badge>
                    <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {Math.round(currentSample.confidence * 100)}% Match
                    </span>
                  </div>

                  <div>
                    <h4 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight">{currentSample.khmer}</h4>
                    <p className="text-lg sm:text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{currentSample.english}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                      {language === "kh" ? "សូរសព្ទអក្សរកាត់" : "Phonetic reading"}:{" "}
                      <span className="font-mono text-slate-800 dark:text-slate-200 font-bold">{currentSample.phonetic}</span>
                    </p>
                  </div>

                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                    {language === "kh" ? currentSample.descKh : currentSample.descEn}
                  </p>

                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <Button
                      size="sm"
                      onClick={() => void handleSpeak(currentSample.khmer, currentSample.english, "khmer")}
                      className="h-10 rounded-xl text-sm gap-2 bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer font-bold px-4 shadow-xs"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{language === "kh" ? "សំឡេងខ្មែរ" : "Play Khmer Audio"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSpeak(currentSample.khmer, currentSample.english, "english")}
                      className="h-10 rounded-xl text-sm gap-2 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-semibold px-4"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>{language === "kh" ? "សំឡេង English" : "Play English Audio"}</span>
                    </Button>
                  </div>
                </div>

                {/* Right: Embedded 3D Volumetric Hologram Hand (7 cols) */}
                <div className="lg:col-span-7 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#030712] relative shadow-inner">
                  <VolumetricHologramHand
                    signKey={currentSample.key}
                    signKhmer={currentSample.khmer}
                    signEnglish={currentSample.english}
                    className="w-full h-full"
                  />
                </div>
              </div>
            </div>

            {/* ── Modern Dynamic Statistics Metrics Grid ── */}
            <div>
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <span>{language === "kh" ? "ស្ថិតិវឌ្ឍនភាពការងារ" : "Workspace Analytics"}</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "កាយវិការបានស្គាល់" : "Signs Recognized"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center">
                      <Scan className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-slate-900 dark:text-white">{history.length}</span>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {language === "kh" ? "ក្នុងវគ្គបច្ចុប្បន្ន" : "Active session records"}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "កម្រិតភាពជឿជាក់ជាមធ្យម" : "Avg Confidence"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 flex items-center justify-center">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-slate-900 dark:text-white">{avgConfidence}%</span>
                      <span className="text-xs text-slate-500">{language === "kh" ? "ភាពត្រឹមត្រូវ" : "accuracy"}</span>
                    </div>
                    <Progress value={avgConfidence} className="h-1.5 bg-slate-100 dark:bg-slate-800 mt-2" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "វាក្យសព្ទស្តង់ដារ" : "KSL Vocabulary"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 dark:text-amber-400 flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-slate-900 dark:text-white">10+</span>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                      {language === "kh" ? "កាយវិការមូលដ្ឋាន" : "Standard signs library"}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "ម៉ាស៊ីន AI សកម្ម" : "Active AI Engine"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-500 dark:text-purple-400 flex items-center justify-center">
                      <Cpu className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-lg font-black text-slate-900 dark:text-white truncate block">
                      {activeModel?.model_version || "LSTM-Residual"}
                    </span>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                      {activeModel?.frame_window || 30} {language === "kh" ? "ស៊ុមបន្តគ្នា" : "Frame window"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Recent Translation Activity Feed ── */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {language === "kh" ? "ប្រវត្តិនៃការបកប្រែថ្មីៗ" : "Recent Activity History"}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{history.length} {language === "kh" ? "កំណត់ត្រា" : "records"}</span>
                  {history.length > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setHistory([])}
                      className="h-6 text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      {language === "kh" ? "សម្អាត" : "Clear"}
                    </Button>
                  )}
                </div>
              </div>

              {history.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  {language === "kh" ? "មិនទាន់មានប្រវត្តិបកប្រែទេ។ ចាប់ផ្តើមអនុវត្តក្នុង Detection Lab!" : "No recent activity yet. Start practicing in Detection Lab!"}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {history.map((item) => (
                    <div key={item.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-all space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                          {item.time}
                        </span>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                          {Math.round(item.confidence * 100)}% match
                        </Badge>
                      </div>
                      <div className="flex items-baseline justify-between pt-1">
                        <div>
                          <p className="text-xl font-bold text-slate-900 dark:text-white">{item.khmer}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.english}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleSpeak(item.khmer, item.english, "khmer")}
                            className="h-8 w-8 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Play audio"
                          >
                            <Volume2 className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCopyText(`${item.khmer} (${item.english})`, item.id)}
                            className="h-8 w-8 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Copy translation"
                          >
                            {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleDeleteHistoryItem(item.id)}
                            className="h-8 w-8 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                            title="Delete entry"
                          >
                            <X className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW B: IN-DASHBOARD DETECTION LAB (activeNavTab === "detection")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "detection" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Camera className="w-6 h-6 text-emerald-500 dark:text-emerald-400" />
                  <span>{language === "kh" ? "កាមេរ៉ាបកប្រែផ្ទាល់" : "Real-Time Camera Studio"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === "kh"
                    ? "អនុវត្តការបកប្រែកាយវិការតាមកាមេរ៉ាផ្ទាល់ក្នុងផ្ទាំងគ្រប់គ្រងរបស់អ្នក"
                    : "Perform live camera gesture inference and practice targeted signs directly inside your dashboard"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            {/* Target Practice Selector Banner */}
            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-50/70 dark:bg-emerald-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 tracking-wider">
                    {language === "kh" ? "មុខងារអនុវត្តតាមគោលដៅ" : "Practice Mode Target"}
                  </span>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === "kh" ? "កាយវិការគោលដៅ:" : "Target Sign:"}{" "}
                      <span className="text-emerald-600 dark:text-emerald-400 underline decoration-dotted">{targetPracticeSign}</span>
                    </p>
                    {hasMatchedTarget && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {language === "kh" ? "បានផ្ទៀងផ្ទាត់!" : "Matched!"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Target Selector Dropdown / Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-slate-600 dark:text-slate-400 mr-1">{language === "kh" ? "ផ្លាស់ប្តូរ:" : "Change:"}</span>
                {["ជំរាបសួរ", "អរគុណ", "សុខសប្បាយទេ", "ជួយខ្ញុំផង", "លាហើយ"].map((sign) => (
                  <button
                    key={sign}
                    type="button"
                    onClick={() => {
                      setTargetPracticeSign(sign);
                      setHasMatchedTarget(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      targetPracticeSign === sign
                        ? "bg-emerald-500 text-slate-950 font-bold"
                        : "bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {sign}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full">
              {/* Left Column (7 cols): Input Area (Camera / Image / Video Tabs) */}
              <div className="lg:col-span-7 space-y-4">
                <Tabs defaultValue="camera" className="w-full">
                  <TabsList className="grid w-full grid-cols-3 h-11 mb-3 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1">
                    <TabsTrigger value="camera" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                      <Camera className="mr-2 h-4 w-4" /> {language === "kh" ? "កាមេរ៉ាផ្ទាល់" : "Live Camera"}
                    </TabsTrigger>
                    <TabsTrigger value="image" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                      <ImageIcon className="mr-2 h-4 w-4" /> {language === "kh" ? "រូបភាព" : "Image"}
                    </TabsTrigger>
                    <TabsTrigger value="video" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                      <Video className="mr-2 h-4 w-4" /> {language === "kh" ? "វីដេអូ" : "Video"}
                    </TabsTrigger>
                  </TabsList>

                  {/* Tab 1: Live Camera */}
                  <TabsContent value="camera" className="mt-0 outline-none">
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-4 sm:p-5 shadow-sm">
                      <CameraPredictor
                        apiUrl={apiUrl}
                        accessToken={token || ""}
                        eventGate={eventGateRef.current}
                        onPrediction={handleLabPrediction}
                        onStatus={setLabStatus}
                      />
                    </div>
                  </TabsContent>

                  {/* Tab 2: Image File Upload */}
                  <TabsContent value="image" className="mt-0 outline-none">
                    <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                          {language === "kh" ? "ផ្ទុកឡើងរូបភាពកាយវិការ" : "Upload Gesture Image"}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500">
                          {language === "kh" ? "ជ្រើសរើសរូបថតដៃជាទម្រង់ PNG ឬ JPG ដើម្បីវិភាគ" : "Select a PNG or JPG photo containing hand gestures to analyze"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div
                          className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center justify-center min-h-[280px] bg-slate-50/50 dark:bg-slate-900/30 hover:border-emerald-500 cursor-pointer transition-colors"
                          onClick={() => labImageInputRef.current?.click()}
                        >
                          <input
                            type="file"
                            ref={labImageInputRef}
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                void handleLabFileUpload(e.target.files[0], "image");
                              }
                            }}
                          />
                          {isLabUploading ? (
                            <div className="flex flex-col items-center gap-2">
                              <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{labUploadStatus}</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-3">
                              <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                                <Upload className="h-6 w-6" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                  {language === "kh" ? "ចុចដើម្បីផ្ទុកឡើងរូបភាព" : "Click to upload an image"}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">PNG, JPG, WEBP (Max 10MB)</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  {/* Tab 3: Video File Upload */}
                  <TabsContent value="video" className="mt-0 outline-none">
                    <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                          {language === "kh" ? "ផ្ទុកឡើងវីដេអូកាយវិការ" : "Upload Gesture Video"}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500">
                          {language === "kh" ? "ជ្រើសរើសវីដេអូ MP4 ឬ WebM ដើម្បីស្រង់ទិន្នន័យ" : "Select an MP4 or WebM video recording of hand signs"}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div
                          className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center justify-center min-h-[280px] bg-slate-50/50 dark:bg-slate-900/30 hover:border-emerald-500 cursor-pointer transition-colors"
                          onClick={() => labVideoInputRef.current?.click()}
                        >
                          <input
                            type="file"
                            ref={labVideoInputRef}
                            className="hidden"
                            accept="video/*"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                void handleLabFileUpload(e.target.files[0], "video");
                              }
                            }}
                          />
                          {isLabUploading ? (
                            <div className="flex flex-col items-center gap-2">
                              <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{labUploadStatus}</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-3">
                              <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
                                <Video className="h-6 w-6" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-900 dark:text-white">
                                  {language === "kh" ? "ចុចដើម្បីផ្ទុកឡើងវីដេអូ" : "Click to upload a video"}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">MP4, WebM, MOV (Max 50MB)</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>

              {/* Right Column (5 cols): Rich Output Panel (matching pasted-image-1.png) */}
              <div className="lg:col-span-5">
                <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] shadow-sm flex flex-col h-full">
                  <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-bold flex items-center gap-2 text-slate-900 dark:text-white">
                        <span>{language === "kh" ? "លទ្ធផលបកប្រែ" : "Output"}</span>
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={
                          labPrediction
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 text-xs"
                        }
                      >
                        {labPrediction
                          ? language === "kh" ? "សកម្ម" : "Active"
                          : language === "kh" ? "រង់ចាំ" : "Idle"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4 flex-grow flex flex-col gap-4">
                    {/* Primary Translation Display */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          {language === "kh" ? "អត្ថបទដែលបានស្គាល់" : "Predicted Text"}
                        </span>
                        {labPrediction && (
                          <div className="flex items-center gap-1">
                            {/* Khmer Sound Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 hover:border-emerald-500/40 cursor-pointer"
                              onClick={() => {
                                void handleSpeak(labPrediction.khmer_text || labPrediction.text, labPrediction.text, "khmer");
                              }}
                              title="Play Khmer audio"
                            >
                              <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                              <span className="font-bold text-[10px]">ខ្មែរ</span>
                            </Button>

                            {/* English Sound Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs gap-1 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-emerald-600 hover:border-emerald-500/40 cursor-pointer"
                              onClick={() => {
                                void handleSpeak(labPrediction.khmer_text || labPrediction.text, labPrediction.text, "english");
                              }}
                              title="Play English audio"
                            >
                              <Volume2 className="h-3.5 w-3.5 text-cyan-500" />
                              <span className="font-bold text-[10px]">EN</span>
                            </Button>

                            {/* Copy button */}
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                              onClick={copyLabPrediction}
                              title="Copy translation"
                            >
                              {labCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                            </Button>
                          </div>
                        )}
                      </div>

                      {labPrediction ? (
                        <div className="rounded-2xl p-5 min-h-[130px] flex flex-col items-center justify-center border border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-950/10 relative overflow-hidden">
                          {labPrediction.category && (
                            <div className="absolute top-2.5 right-2.5">
                              <Badge variant="outline" className="text-[9px] uppercase font-mono tracking-wider bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700">
                                {labPrediction.category.replace("_", " ")}
                              </Badge>
                            </div>
                          )}
                          <p className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white text-center break-words w-full tracking-tight">
                            {language === "kh" ? (labPrediction.khmer_text || labPrediction.text) : labPrediction.text}
                          </p>
                          {(labPrediction.khmer_text || labPrediction.text) && (
                            <p className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5 text-center">
                              {language === "kh" ? labPrediction.text : labPrediction.khmer_text}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-2xl p-6 min-h-[130px] flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/20 text-slate-400 text-center">
                          <Loader2 className="h-6 w-6 mb-2 animate-pulse opacity-40 text-emerald-500" />
                          <p className="text-xs font-medium">
                            {language === "kh" ? "កំពុងរង់ចាំកាយវិការដៃ..." : "Waiting for sign input..."}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Confidence Metric & Model */}
                    {labPrediction && (
                      <div className="space-y-2 bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-medium">{language === "kh" ? "ភាពជឿជាក់" : "Confidence"}</span>
                          <span className="font-bold text-slate-900 dark:text-white">
                            {(labPrediction.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={labPrediction.confidence * 100} className="h-1.5 bg-slate-200 dark:bg-slate-800" />
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[10px] text-slate-400">{language === "kh" ? "ម៉ូដែល AI" : "Model"}</span>
                          <Badge variant="secondary" className="font-mono text-[10px] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            {labPrediction.model || activeModel?.model_version || "signmate-kh-v1"}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {/* Sentence Builder Component */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                          <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{language === "kh" ? "ការផ្គុំប្រយោគ" : "Sentence Builder"}</span>
                        </div>
                        {labSentence.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => speakLabSentence("khmer")}
                              className="h-6 px-1.5 text-[10px] font-semibold text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                              title="Speak Khmer"
                            >
                              <Volume2 className="h-3 w-3 mr-0.5" /> ខ្មែរ
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => speakLabSentence("english")}
                              className="h-6 px-1.5 text-[10px] font-semibold text-cyan-600 hover:bg-cyan-500/10 cursor-pointer"
                              title="Speak English"
                            >
                              <Volume2 className="h-3 w-3 mr-0.5" /> EN
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setLabSentence([])}
                              className="h-6 w-6 text-slate-400 hover:text-rose-500 cursor-pointer"
                              title="Clear sentence"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                      </div>

                      {labSentence.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 min-h-[44px]">
                          {labSentence.map((word, i) => (
                            <span
                              key={i}
                              className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold border border-emerald-500/30 inline-flex items-center gap-1"
                            >
                              <span>{word.khmer_text || word.text}</span>
                              {word.khmer_text && <span className="text-[9px] opacity-70">({word.text})</span>}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400 py-1">
                          {language === "kh"
                            ? "កាយវិការដែលរកឃើញជាប់ៗគ្នានឹងផ្គុំជាប្រយោគនៅទីនេះដោយស្វ័យប្រវត្តិ។"
                            : "Detected signs will accumulate into a sentence here automatically."}
                        </p>
                      )}
                    </div>

                    {/* Recent Predictions History */}
                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>{language === "kh" ? "ប្រវត្តិថ្មីៗ" : "Recent Detections"}</span>
                      </div>
                      <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                        {history.slice(0, 4).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-white">{item.khmer}</span>
                              <span className="text-slate-400 text-[10px]">({item.english})</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                                {Math.round(item.confidence * 100)}%
                              </span>
                              <span className="text-[10px] text-slate-400">{item.time}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </CardContent>

                  <CardFooter className="pt-2 pb-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>{labStatus}</span>
                    <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">21 Landmarks / 30fps</span>
                  </CardFooter>
                </Card>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW C: IN-DASHBOARD MEDIA TRANSLATE (activeNavTab === "media")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "media" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Video className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
                  <span>{language === "kh" ? "ការបកប្រែឯកសារមេឌៀ (រូបថត & វីដេអូ)" : "Media Upload & Translation"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === "kh"
                    ? "បញ្ចូលរូបថត ឬវីដេអូកាយវិការ ដើម្បីដំណើរការការបកប្រែដោយប្រព័ន្ធ Neural Network"
                    : "Upload sign photo or video files for neural gesture extraction and classification"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-5 shadow-xs">
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handleMediaFileSelect(e, "image")}
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm"
                className="hidden"
                onChange={(e) => handleMediaFileSelect(e, "video")}
              />

              {/* Mode Toggle: Single Sign vs Continuous Sentence */}
              <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-fit">
                <button
                  type="button"
                  onClick={() => {
                    setMediaAnalysisMode("sign");
                    setSentenceResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    mediaAnalysisMode === "sign"
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {language === "kh" ? "កាយវិការទោល (Sign)" : "Single Sign (Image/Video)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMediaAnalysisMode("sentence");
                    setMediaResult(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    mediaAnalysisMode === "sentence"
                      ? "bg-purple-600 text-white shadow-xs"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {language === "kh" ? "ប្រយោគបន្ត (Sentence Video)" : "Continuous Sentence Video"}
                </button>
              </div>

              {mediaAnalysisMode === "sign" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div
                    onClick={() => imageInputRef.current?.click()}
                    className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-cyan-500/50 hover:bg-cyan-500/5 dark:hover:bg-slate-900/50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === "kh" ? "បញ្ចូលរូបថតកាយវិការ" : "Upload Sign Image"}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">JPEG, PNG, or WebP photo of hand sign</p>
                  </div>

                  <div
                    onClick={() => videoInputRef.current?.click()}
                    className="p-6 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-purple-500/50 hover:bg-purple-500/5 dark:hover:bg-slate-900/50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Video className="w-6 h-6" />
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === "kh" ? "បញ្ចូលវីដេអូកាយវិការ" : "Upload Sign Video"}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">MP4 or WebM video clip up to 30 frames</p>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => videoInputRef.current?.click()}
                  className="p-8 rounded-2xl border-2 border-dashed border-purple-500/40 hover:border-purple-500 bg-purple-500/5 dark:bg-purple-950/20 hover:bg-purple-500/10 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                >
                  <div className="w-14 h-14 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform shadow-md shadow-purple-500/20">
                    <Video className="w-7 h-7" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {language === "kh" ? "បញ្ចូលវីដេអូប្រយោគបន្ត (Sentence Video)" : "Upload Continuous Sentence Video"}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md">
                    {language === "kh"
                      ? "វីដេអូកាយវិការបន្តគ្នាជាប្រយោគ MP4/WebM សម្រាប់ដំណើរការម៉ូដែល LSTM Sentence Recognizer"
                      : "Continuous sign clip in MP4 or WebM format recognized via backend LSTM sentence endpoint (/api/v1/predictions/sentence)"}
                  </p>
                </div>
              )}

              {mediaFile && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {mediaFileType === "image" ? (
                      <ImageIcon className="w-6 h-6 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    ) : (
                      <Video className="w-6 h-6 text-purple-600 dark:text-purple-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{mediaFile.name}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        {(mediaFile.size / 1024 / 1024).toFixed(2)} MB · {mediaFileType.toUpperCase()} · Mode: {mediaAnalysisMode.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={handleAnalyzeMedia}
                    disabled={isAnalyzingMedia}
                    className={`rounded-xl text-xs text-white font-semibold gap-1.5 cursor-pointer shadow-md ${
                      mediaAnalysisMode === "sentence"
                        ? "bg-purple-600 hover:bg-purple-500 shadow-purple-600/20"
                        : "bg-cyan-600 hover:bg-cyan-500 shadow-cyan-600/20"
                    }`}
                  >
                    {isAnalyzingMedia ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isAnalyzingMedia ? (language === "kh" ? "កំពុងវិភាគ..." : "Analyzing...") : (language === "kh" ? "វិភាគកាយវិការ" : "Analyze Media")}</span>
                  </Button>
                </div>
              )}

              {mediaResult && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-50 via-white to-slate-50 dark:from-cyan-950/40 dark:via-slate-900/80 dark:to-slate-900 border border-cyan-200 dark:border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-cyan-700 dark:text-cyan-400">
                      {language === "kh" ? "លទ្ធផលការវិភាគកាយវិការ" : "Sign Analysis Result"}
                    </span>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">{mediaResult.khmer_text || mediaResult.text}</h3>
                    <p className="text-xs text-cyan-700 dark:text-cyan-300 font-medium">{mediaResult.text}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-600 dark:text-cyan-400">
                        {Math.round(mediaResult.confidence * 100)}% Confidence
                      </Badge>
                      {mediaResult.processed_frames !== undefined && (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">({mediaResult.processed_frames} frames processed)</span>
                      )}
                    </div>
                  </div>
                  <Button
                    onClick={() => void handleSpeak(mediaResult.khmer_text || mediaResult.text, mediaResult.text, "khmer")}
                    className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white gap-1.5 cursor-pointer font-semibold"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> {language === "kh" ? "ចាក់សំឡេង" : "Speak"}
                  </Button>
                </div>
              )}

              {sentenceResult && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-white to-slate-50 dark:from-purple-950/40 dark:via-slate-900/80 dark:to-slate-900 border border-purple-200 dark:border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400">
                      {language === "kh" ? "លទ្ធផលការវិភាគប្រយោគបន្ត (Sentence)" : "Continuous Sentence Result"}
                    </span>
                    <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">{sentenceResult.khmer_text || sentenceResult.text}</h3>
                    <p className="text-xs text-purple-600 dark:text-purple-300 font-medium">{sentenceResult.text}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-600 dark:text-purple-400">
                        {Math.round(sentenceResult.confidence * 100)}% Confidence
                      </Badge>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        ({sentenceResult.processed_frames} video frames decoded)
                      </span>
                    </div>
                  </div>
                  <Button
                    onClick={() => void handleSpeak(sentenceResult.khmer_text || sentenceResult.text, sentenceResult.text, "khmer")}
                    className="rounded-xl text-xs bg-purple-600 hover:bg-purple-500 text-white gap-1.5 cursor-pointer font-semibold"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> {language === "kh" ? "ចាក់សំឡេង" : "Speak"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW D: IN-DASHBOARD SIGN VOCABULARY (activeNavTab === "vocabulary")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "vocabulary" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <BookOpen className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                  <span>{language === "kh" ? "វចនានុក្រមកាយវិការភាសាខ្មែរ" : "Khmer Sign Vocabulary Explorer"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === "kh"
                    ? "រៀន និងអនុវត្តវាក្យសព្ទភាសាកាយវិការខ្មែរ រួមជាមួយសំឡេងបញ្ចេញបែបខ្មែរដើម"
                    : "Explore core Cambodian Sign Language vocabulary with native Khmer text-to-speech audio"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            {/* Modal video player for reviewed clips */}
            {selectedPhraseClip && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
                role="presentation"
                onClick={() => setSelectedPhraseClip(null)}
              >
                <div
                  className="w-full max-w-lg rounded-3xl bg-slate-950 border border-slate-800 p-5 space-y-4 shadow-2xl relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Video className="w-4 h-4 text-emerald-400" />
                      <span>{language === "kh" ? "វីដេអូបង្ហាញកាយវិការភាសាសញ្ញា" : "Sign Demonstration Video"}</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setSelectedPhraseClip(null)}
                      className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <video
                    src={selectedPhraseClip.startsWith("http") ? selectedPhraseClip : `${apiUrl}${selectedPhraseClip}`}
                    controls
                    autoPlay
                    playsInline
                    className="w-full aspect-video rounded-2xl bg-black border border-slate-800"
                  />
                </div>
              </div>
            )}

            {/* Backend Catalog Phrases if present */}
            {apiSignPhrases.length > 0 && (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Video className="w-4 h-4" />
                    <span>{language === "kh" ? "វីដេអូកាយវិការដែលបានត្រួតពិនិត្យ (API Clips)" : "Verified Video Clips from Catalog"}</span>
                  </h4>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-500">
                    {apiSignPhrases.length} {language === "kh" ? "កាយវិការ" : "Phrases"}
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {apiSignPhrases.map((phrase) => (
                    <div key={phrase.phrase_id} className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shadow-xs">
                      <div>
                        <h5 className="text-sm font-bold text-slate-900 dark:text-white">{phrase.text_kh}</h5>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{phrase.text_en}</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => setSelectedPhraseClip(phrase.clip_url || getSignClipUrl(apiUrl, phrase.phrase_id))}
                        className="h-8 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1 cursor-pointer"
                      >
                        <Video className="w-3.5 h-3.5" />
                        <span>{language === "kh" ? "មើលវីដេអូ" : "Watch"}</span>
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={vocabSearch}
                  onChange={(e) => setVocabSearch(e.target.value)}
                  placeholder={language === "kh" ? "ស្វែងរកតាមពាក្យខ្មែរ ឬអង់គ្លេស..." : "Search sign by Khmer, phonetic, or English..."}
                  className="pl-9 rounded-xl bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 h-10"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {["all", "greetings", "courtesy", "conversation", "emergency", "basic"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setVocabCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer ${
                      vocabCategory === cat
                        ? "bg-amber-500 text-slate-950 font-bold"
                        : "bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredVocabulary.map((sign, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800/90 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3 shadow-xs">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10">
                        {language === "kh" ? sign.categoryKh : sign.category}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                        {sign.difficulty}
                      </Badge>
                    </div>
                    <h4 className="text-xl font-bold text-slate-900 dark:text-white">{sign.khmer}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{sign.english}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-1">
                      {sign.phonetic}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800/60">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setTargetPracticeSign(sign.khmer);
                        setHasMatchedTarget(false);
                        setActiveNavTab("detection");
                      }}
                      className="h-8 text-xs text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer gap-1"
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "អនុវត្ត" : "Practice"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleSpeak(sign.khmer, sign.english, "khmer")}
                      className="h-8 text-xs text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "សំឡេង" : "Audio"}</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
        {/* ══════════════════════════════════════════════════════════════
            VIEW E: RESEARCHER LAB (activeNavTab === "researcher")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "researcher" && (
          isResearcher ? (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <FlaskConical className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                    <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ & ទិន្នន័យ Telemetry" : "Researcher Laboratory & Telemetry"}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Deep neural architecture inspection, 21-landmark spatial stream, and dataset distribution</p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveNavTab("dashboard")}
                  className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
                >
                  ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                </Button>
              </div>

              {/* Segmented Sub-views: Datasets vs Reviews vs AI Model Telemetry */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <button
                  type="button"
                  onClick={() => {
                    setResearcherSubView("mine");
                    setResearcherStage("list");
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    researcherSubView === "mine"
                      ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Database className="w-4 h-4" />
                  <span>{language === "kh" ? "កម្រងសំណុំទិន្នន័យ" : "Dataset Collections"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResearcherSubView("reviews");
                    setResearcherStage("list");
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    researcherSubView === "reviews"
                      ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>{language === "kh" ? "ជួរពិនិត្យផ្ទៀងផ្ទាត់" : "Peer Review Queue"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setResearcherSubView("telemetry")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    researcherSubView === "telemetry"
                      ? "bg-teal-600 text-white shadow-md shadow-teal-600/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                  <span>{language === "kh" ? "គំរូ AI & Telemetry" : "AI Model Telemetry"}</span>
                </button>
              </div>

              {/* ── Sub-view Content ── */}
              {researcherSubView === "telemetry" ? (
                <div className="space-y-6 animate-in fade-in duration-200">
                  {/* Neural Architecture Spec Cards */}
                  <div id="researcher-telemetry-specs" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 scroll-mt-24">
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Architecture</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">LSTM-Residual</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Sequential gesture extraction</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Input Landmarks</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">21 Points (3D)</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">MediaPipe normalized joints</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Sliding Window</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">{activeModel?.frame_window || 30} Frames</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Continuous temporal buffer</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Classes Supported</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">{activeModel?.num_classes || 10} Gestures</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Multi-class softmax output</p>
                    </div>
                  </div>

                  {/* Secondary Specs & Control Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Tensor Dimensions</span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                        {activeModel?.feature_dimension || 63} Features
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">21 joints × (x, y, z)</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Stream Sampling</span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">30 FPS Stream</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Rolling window stride</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Acceptance Gate</span>
                      <h4 className="text-base font-bold text-slate-900 dark:text-white mt-1">65% Min Confidence</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Hysteresis rejection filter</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400">Engine State</span>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 capitalize">
                            {activeModel?.status || "Loaded & Active"}
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleReloadModel}
                        disabled={isReloadingModel}
                        className="mt-2 text-xs border-teal-500/30 text-teal-600 dark:text-teal-400 hover:bg-teal-500/10 rounded-xl gap-1.5 cursor-pointer h-7"
                      >
                        <RefreshCw className={`w-3 h-3 ${isReloadingModel ? "animate-spin" : ""}`} />
                        <span>{isReloadingModel ? "Reloading..." : "Reload Model"}</span>
                      </Button>
                    </div>
                  </div>

                  {/* 21 MediaPipe Hand Landmark Topology Map */}
                  <div className="p-6 rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Cpu className="w-4 h-4 text-teal-500" />
                          <span>MediaPipe 21 Hand Landmark Topology Specification</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Normalized 3D coordinates (x, y, z ∈ [0, 1]) mapped into temporal LSTM sequence buffers
                        </p>
                      </div>
                      <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-xs self-start sm:self-auto">
                        Tensor: [Batch, 30, 63]
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">🖐️ Wrist Root</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Point 0 (Wrist Origin)</p>
                        <p className="text-[11px] text-slate-500">Spatial reference anchor point</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">👍 Thumb Joints</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Points 1–4 (CMC, MCP, IP, Tip)</p>
                        <p className="text-[11px] text-slate-500">Opposable abduction & flexion vectors</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">☝️ Index Finger</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Points 5–8 (MCP, PIP, DIP, Tip)</p>
                        <p className="text-[11px] text-slate-500">Pointing gesture & curve detection</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">🖕 Middle Finger</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Points 9–12 (MCP, PIP, DIP, Tip)</p>
                        <p className="text-[11px] text-slate-500">Palm plane orientation & extension</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">💍 Ring Finger</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Points 13–16 (MCP, PIP, DIP, Tip)</p>
                        <p className="text-[11px] text-slate-500">Grip and shape closure analysis</p>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                        <span className="font-bold text-teal-600 dark:text-teal-400">🤙 Pinky Finger</span>
                        <p className="text-slate-700 dark:text-slate-300 font-mono">Points 17–20 (MCP, PIP, DIP, Tip)</p>
                        <p className="text-[11px] text-slate-500">Outer hand perimeter boundaries</p>
                      </div>
                    </div>
                  </div>

                  {/* Active Vocabulary Matrix & Camera Testing Shortcut */}
                  <div className="p-6 rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-emerald-500" />
                          <span>Active Model Vocabulary & Gestures</span>
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Softmax output classes active in current LSTM neural checkpoint
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => setActiveNavTab("detection")}
                          className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer gap-1.5 shadow-xs"
                        >
                          <Target className="w-3.5 h-3.5" />
                          <span>Test in Live Camera</span>
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {OVERVIEW_SAMPLE_SIGNS.map((item) => (
                        <div
                          key={item.key}
                          className="px-3.5 py-2 rounded-xl text-xs bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 font-medium flex items-center gap-2"
                        >
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">{item.khmer}</span>
                          <span className="text-[11px] text-slate-500">({item.english.split("/")[0].trim()})</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono">
                            {Math.round(item.confidence * 100)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Neural Architecture Spec Cards */}
                  <div id="researcher-telemetry-specs" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 scroll-mt-24">
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Architecture</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">LSTM-Residual</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Sequential gesture extraction</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Input Landmarks</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">21 Points (3D)</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">MediaPipe normalized joints</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Sliding Window</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">{activeModel?.frame_window || 30} Frames</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Continuous temporal buffer</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 shadow-xs">
                      <span className="text-[10px] uppercase font-bold text-teal-600 dark:text-teal-400">Classes Supported</span>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white mt-1">{activeModel?.num_classes || 10} Gestures</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Multi-class softmax output</p>
                    </div>
                  </div>

                  <DatasetResearchWorkspace
                    token={token}
                    initialView={researcherSubView === "reviews" ? "reviews" : "mine"}
                    initialStage={researcherStage}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-200 py-6">
              <div className="p-8 max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 text-center space-y-5 shadow-lg">
                <div className="w-16 h-16 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center justify-center mx-auto">
                  <FlaskConical className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-xs">
                    {language === "kh" ? "សិទ្ធិកម្រិតខ្ពស់" : "Researcher Access Required"}
                  </Badge>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {language === "kh" ? "បន្ទប់ស្រាវជ្រាវ & ទិន្នន័យ AI Telemetry" : "Researcher Laboratory & Telemetry"}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    {language === "kh"
                      ? "បន្ទប់ពិសោធន៍នេះ ត្រូវបានបម្រុងទុកសម្រាប់អ្នកស្រាវជ្រាវ ដើម្បីគ្រប់គ្រងសំណុំទិន្នន័យកាយវិការខ្មែរ ពិនិត្យ landmark telemetry 21 ចំណុច និងចូលរួមវាយតម្លៃ peer-review។"
                      : "This laboratory is reserved for verified researchers to manage Khmer Sign datasets, inspect 21-point landmark telemetry, and conduct peer review workflows."}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">📊 Datasets</p>
                    <p className="text-slate-500 text-[11px]">Curate collections and upload chunked landmarks</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">🔍 Telemetry</p>
                    <p className="text-slate-500 text-[11px]">Inspect 21-joint 3D spatial sequences</p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">🤝 Peer Review</p>
                    <p className="text-slate-500 text-[11px]">Audit and approve community submissions</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button asChild className="bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-semibold">
                    <Link href="/datasets">
                      {language === "kh" ? "ស្វែងរកសំណុំទិន្នន័យសាធារណៈ" : "Explore Public Datasets"}
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setActiveNavTab("dashboard")}
                    className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Return to Overview"}
                  </Button>
                </div>
              </div>
            </div>
          )
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW F: ADMIN CONSOLE (activeNavTab === "admin")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "admin" && (
          isAdmin ? (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <ShieldCheck className="w-6 h-6 text-amber-500 dark:text-amber-400" />
                    <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងគណនី និងប្រព័ន្ធ" : "Admin User & System Console"}</span>
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Manage user account permissions, grant researcher privileges, and reload AI models</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleReloadModel}
                    disabled={isReloadingModel}
                    className="rounded-xl text-xs border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isReloadingModel ? "animate-spin" : ""}`} />
                    <span>Reload AI Model</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveNavTab("dashboard")}
                    className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                  </Button>
                </div>
              </div>

              {/* Segmented Admin Sub-views: Dataset Reviews vs User Access & Roles */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <button
                  type="button"
                  onClick={() => setAdminSubView("reviews")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "reviews"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{language === "kh" ? "ការអនុម័តសំណុំទិន្នន័យ" : "Dataset Reviews"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSubView("users");
                    setTimeout(() => {
                      const el = document.getElementById("admin-user-management-section");
                      el?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 50);
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "users"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>{language === "kh" ? "គ្រប់គ្រងអ្នកប្រើ & សិទ្ធិ" : "User Access & Roles"}</span>
                  <span className="ml-1 px-1.5 py-0.5 rounded-full text-[10px] bg-black/15 font-mono">
                    {adminUsers.length}
                  </span>
                </button>
              </div>

              {adminSubView === "reviews" && (
                <DatasetAdminReviews token={token} />
              )}

              {/* Quick User Role Management Table */}
              <div id="admin-user-management-section" className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-4 shadow-xs scroll-mt-24">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Account Roles & Privileges</span>
                  </h3>
                  <Link href="/admin" className="text-xs text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 font-medium">
                    <span>Open Full Admin Panel</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>

                {loadingAdminUsers ? (
                  <div className="py-8 flex justify-center">
                    <Loader2 className="w-6 h-6 text-amber-500 dark:text-amber-400 animate-spin" />
                  </div>
                ) : adminUsersError ? (
                  <div className="py-6 px-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-2">
                    <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                      {adminUsersError}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void fetchAdminUsers()}
                      className="rounded-xl text-xs border-amber-400/40 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3 mr-1" />
                      {language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry"}
                    </Button>
                  </div>
                ) : adminUsers.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No user accounts found or API currently offline.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[10px]">
                        <tr>
                          <th className="py-2.5 px-3">User</th>
                          <th className="py-2.5 px-3">Email</th>
                          <th className="py-2.5 px-3">Roles</th>
                          <th className="py-2.5 px-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                        {adminUsers.map((u) => {
                          const isUserResearcher = (u.roles || []).some((r) => r.toLowerCase() === "researcher");
                          const isUserAdmin = (u.roles || []).some((r) => r.toLowerCase() === "admin");
                          const isSelf = u.id === accountSub;
                          return (
                            <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                              <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                                {u.displayName || u.username || "User"}
                                {isSelf && (
                                  <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold border border-amber-500/20">
                                    You
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{u.email || "-"}</td>
                              <td className="py-3 px-3">
                                <div className="flex flex-wrap gap-1">
                                  {u.roles.map((r, i) => {
                                    const rLower = r.toLowerCase();
                                    const isAdm = rLower === "admin";
                                    const isRes = rLower === "researcher";
                                    return (
                                      <Badge
                                        key={i}
                                        variant="outline"
                                        className={`text-[9px] ${
                                          isAdm
                                            ? "border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10 font-bold"
                                            : isRes
                                            ? "border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 font-semibold"
                                            : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                                        }`}
                                      >
                                        {r}
                                      </Badge>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right">
                                {isUserAdmin ? (
                                  <span className="text-[10px] text-amber-600/70 dark:text-amber-400/70 font-medium">
                                    Admin Protected
                                  </span>
                                ) : isUserResearcher ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleToggleResearcher(u.id, false)}
                                    className="h-7 text-xs text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                                  >
                                    Revoke Researcher
                                  </Button>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => handleToggleResearcher(u.id, true)}
                                    className="h-7 text-xs text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer"
                                  >
                                    Grant Researcher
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
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-200 py-8">
              <div className="p-8 max-w-md mx-auto rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-lg">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  {language === "kh" ? "ត្រូវការសិទ្ធិអ្នកគ្រប់គ្រង" : "Administrator Privileges Required"}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {language === "kh"
                    ? "ផ្ទាំងគ្រប់គ្រងនេះ ត្រូវបានកំណត់សម្រាប់តែគណនី Administrator ប្រព័ន្ធប៉ុណ្ណោះ ដើម្បីគ្រប់គ្រងគណនី និង reload AI model។"
                    : "This console is restricted to system administrators for managing user permissions, dataset reviews, and reloading AI models."}
                </p>
                <Button
                  variant="outline"
                  onClick={() => setActiveNavTab("dashboard")}
                  className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Return to Overview"}
                </Button>
              </div>
            </div>
          )
        )}
      </main>

      {/* ── 3. Profile Settings Modal ── */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150 text-slate-900 dark:text-white max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80">
              <div className="flex items-center gap-3.5">
                <div
                  className={`relative group ${isEditingProfile ? "cursor-pointer" : ""}`}
                  onClick={() => {
                    if (isEditingProfile) {
                      document.getElementById("edit-img")?.click();
                    }
                  }}
                >
                  <Avatar className="h-14 w-14 rounded-2xl border-2 border-emerald-500/30 shadow-lg shadow-emerald-500/10">
                    <AvatarImage src={profileImagePreview || profileImageUrl} className="object-cover" />
                    <AvatarFallback className="bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white font-black text-lg">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  {isEditingProfile && (
                    <div className="absolute inset-0 bg-black/60 rounded-2xl flex flex-col items-center justify-center text-white opacity-90 group-hover:opacity-100 transition-opacity">
                      <Camera className="w-4 h-4 text-emerald-400" />
                      <span className="text-[9px] font-bold mt-0.5">{language === "kh" ? "ប្តូរ" : "Edit"}</span>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{displayName}</h3>
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        accountStatus === "ACTIVE"
                          ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
                          : "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${accountStatus === "ACTIVE" ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
                      {accountStatus === "ACTIVE" ? (language === "kh" ? "សកម្ម" : "Active") : accountStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {cleanHandle && !isUsernameEmail ? `@${cleanHandle} · ` : ""}
                    {email}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  cancelProfileEdit();
                  setIsProfileModalOpen(false);
                }}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {isEditingProfile ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="edit-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {language === "kh" ? "ឈ្មោះពេញ" : "Full Name"}
                  </label>
                  <Input
                    id="edit-name"
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    disabled={isSavingProfile}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-emerald-500"
                    placeholder="Enter your display name"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-phone" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>{language === "kh" ? "លេខទូរស័ព្ទ" : "Phone Number"}</span>
                    <span className="text-[10px] text-slate-400">e.g. +855 96 821 4590</span>
                  </label>
                  <Input
                    id="edit-phone"
                    value={draftPhoneNumber}
                    onChange={(e) => setDraftPhoneNumber(e.target.value)}
                    disabled={isSavingProfile}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-emerald-500 font-mono text-xs"
                    placeholder="+855 96 821 4590"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="edit-org" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>{language === "kh" ? "ស្ថាប័ន / អង្គភាព" : "Organization / Affiliation"}</span>
                    <span className="text-[10px] text-slate-400">Lab, University, or Org</span>
                  </label>
                  <Input
                    id="edit-org"
                    value={draftOrganization}
                    onChange={(e) => setDraftOrganization(e.target.value)}
                    disabled={isSavingProfile}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:border-emerald-500 text-xs"
                    placeholder="e.g. SignMate Research Lab · RUPP"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="edit-img" className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>{language === "kh" ? "រូបភាពគណនី (រូបពិត)" : "Custom Profile Photo"}</span>
                    <span className="text-[10px] text-slate-500">JPG, PNG, WebP · Max 2MB</span>
                  </label>
                  <div className="flex items-center gap-3">
                    <Input
                      id="edit-img"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleProfileImageChange}
                      disabled={isSavingProfile}
                      className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 file:bg-emerald-600 file:hover:bg-emerald-500 file:text-white file:rounded-lg file:border-0 file:mr-3 file:px-3 file:py-1 file:font-semibold file:text-xs cursor-pointer"
                    />
                    {selectedProfileImage && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
                          setSelectedProfileImage(undefined);
                          setProfileImagePreview(undefined);
                        }}
                        className="h-10 px-2.5 text-xs text-rose-500 hover:bg-rose-500/10 rounded-xl"
                      >
                        {language === "kh" ? "ដកចេញ" : "Clear"}
                      </Button>
                    )}
                  </div>
                </div>

                {profileFormError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2.5 rounded-xl border border-rose-200 dark:border-rose-800 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profileFormError}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {/* ── Highlight Stat Cards (Primary Role & Account Status) ── */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 space-y-1">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {language === "kh" ? "តួនាទីចម្បង" : "Primary Role"}
                    </p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                      <span>
                        {primaryRole === "admin"
                          ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator"
                          : primaryRole === "researcher"
                          ? language === "kh" ? "អ្នកស្រាវជ្រាវ" : "Researcher"
                          : language === "kh" ? "អ្នកប្រើប្រាស់" : "Citizen Signer"}
                      </span>
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 space-y-1">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                      {language === "kh" ? "ស្ថានភាពគណនី" : "Account Status"}
                    </p>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      <span>{accountStatus === "ACTIVE" ? (language === "kh" ? "សកម្មពេញលេញ" : "Active & Verified") : accountStatus}</span>
                    </p>
                  </div>
                </div>

                {/* ── Detailed Account Meta Table ── */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800/80 overflow-hidden">
                  {/* Account Username */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <User className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "ឈ្មោះគណនី (Username)" : "Username"}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                        @{cleanHandle || username || "user"}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(`@${cleanHandle || username || "user"}`);
                          setCopiedUsername(true);
                          toast.success(language === "kh" ? "បានចម្លងឈ្មោះគណនី" : "Username copied");
                          setTimeout(() => setCopiedUsername(false), 2000);
                        }}
                        className="h-6 w-6 text-slate-400 hover:text-emerald-500 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-md"
                        title="Copy username"
                      >
                        {copiedUsername ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Phone className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "លេខទូរស័ព្ទ" : "Phone Number"}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {phoneNumber || "+855 96 821 4590"}
                    </span>
                  </div>

                  {/* Email & Verification */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Mail className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "អ៊ីមែល" : "Email"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{email}</span>
                      <Badge
                        variant="outline"
                        className={`text-[9px] py-0 ${
                          isEmailVerified
                            ? "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                            : "border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10"
                        }`}
                      >
                        {isEmailVerified ? (language === "kh" ? "ផ្ទៀងផ្ទាត់ហើយ" : "Verified") : (language === "kh" ? "មិនទាន់ផ្ទៀងផ្ទាត់" : "Unverified")}
                      </Badge>
                    </div>
                  </div>

                  {/* Organization / Affiliation */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Building2 className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "ស្ថាប័ន / អង្គភាព" : "Organization"}</span>
                    </div>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {organization || (primaryRole === "researcher" ? "SignMate Research Lab · RUPP" : "SignMate Citizen Community")}
                    </span>
                  </div>

                  {/* Preferred Language & Region */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Globe className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "ភាសាពេញចិត្ត" : "Preferred Language"}</span>
                    </div>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {language === "kh" ? "ភាសាខ្មែរ (Khmer)" : "English (United States)"}
                    </span>
                  </div>

                  {/* Account UUID / SSO ID */}
                  {accountSub && (
                    <div className="p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <Hash className="w-3.5 h-3.5" />
                        <span className="font-medium">{language === "kh" ? "លេខសម្គាល់គណនី (UUID)" : "Account UUID"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                          {accountSub.length > 18 ? `${accountSub.slice(0, 10)}...${accountSub.slice(-6)}` : accountSub}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => copyAccountSub(accountSub)}
                          className="h-6 w-6 text-slate-400 hover:text-emerald-500 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-md"
                          title="Copy full UUID"
                        >
                          {copiedSub ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Joined Date */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "កាលបរិច្ឆេទចូលរួម" : "Member Since"}</span>
                    </div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">{formattedJoinedDate}</span>
                  </div>

                  {/* Application Roles Badges */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <Shield className="w-3.5 h-3.5" />
                      <span className="font-medium">{language === "kh" ? "តួនាទីប្រព័ន្ធ" : "System Roles"}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 justify-end">
                      {applicationRoles.length > 0 ? (
                        applicationRoles.map((role) => {
                          const isAdm = role.toLowerCase() === "admin";
                          const isRes = role.toLowerCase() === "researcher";
                          return (
                            <Badge
                              key={role}
                              variant="outline"
                              className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                                isAdm
                                  ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                                  : isRes
                                  ? "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30"
                                  : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                              }`}
                            >
                              {isAdm
                                ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator"
                                : isRes
                                ? language === "kh" ? "អ្នកស្រាវជ្រាវ (Researcher)" : "Researcher"
                                : language === "kh" ? "អ្នកប្រើប្រាស់ (User)" : "Citizen Signer"}
                            </Badge>
                          );
                        })
                      ) : (
                        <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30">
                          {language === "kh" ? "អ្នកប្រើប្រាស់" : "Citizen Signer"}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Security Provider */}
                  <div className="p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                      <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="font-medium">{language === "kh" ? "ប្រព័ន្ធចូលប្រើ & សុវត្ថិភាព" : "Auth & Security"}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Keycloak OpenID SSO · PKCE 256-bit
                    </span>
                  </div>
                </div>

                {/* ── Theme & Appearance Preferences ── */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300 font-medium">
                    {theme === "dark" ? <Moon className="w-3.5 h-3.5 text-indigo-400" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
                    <span>{language === "kh" ? "ទម្រង់រូបរាង (Theme)" : "Appearance"}</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-200/80 dark:bg-slate-800/80 p-0.5 rounded-xl border border-slate-300 dark:border-slate-700">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setTheme("light")}
                      className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                        theme === "light"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <Sun className="w-3 h-3 text-amber-500 mr-1" />
                      <span>{language === "kh" ? "ពន្លឺ" : "Light"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setTheme("dark")}
                      className={`h-7 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                        theme === "dark"
                          ? "bg-slate-900 text-white shadow-xs"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      <Moon className="w-3 h-3 text-indigo-400 mr-1" />
                      <span>{language === "kh" ? "ងងឹត" : "Dark"}</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Modal Actions Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800/80">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => logout()}
                className="rounded-xl text-xs gap-1.5 cursor-pointer bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ចាកចេញ" : "Sign Out"}</span>
              </Button>

              <div className="flex items-center gap-2">
                {isEditingProfile ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={cancelProfileEdit}
                      disabled={isSavingProfile}
                      className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {language === "kh" ? "បោះបង់" : "Cancel"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleSaveProfile()}
                      disabled={isSavingProfile}
                      className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 cursor-pointer font-semibold shadow-md shadow-emerald-600/20"
                    >
                      {isSavingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      {language === "kh" ? "រក្សាទុក" : "Save Changes"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={beginProfileEdit}
                      className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
                      <span>{language === "kh" ? "កែប្រែគណនី" : "Edit Profile"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsProfileModalOpen(false)}
                      className="rounded-xl text-xs border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {language === "kh" ? "បិទ" : "Close"}
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Role Capabilities Reference Modal */}
      <RoleCapabilitiesModal
        isOpen={isRoleCapabilitiesModalOpen}
        onClose={() => setIsRoleCapabilitiesModalOpen(false)}
        currentRole={primaryRole}
        onNavigateTab={(tab) => {
          setActiveNavTab(tab);
        }}
      />
    </div>
  );
}
