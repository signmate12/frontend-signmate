"use client";

import { useState, useEffect, useRef, useMemo, ChangeEvent } from "react";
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
  Database,
  Sliders,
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
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { updateMyProfile } from "@/lib/profile";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import {
  checkHealth,
  getActiveModel,
  predictMediaFile,
  type ActiveModelInfo,
  type Prediction,
  type MediaPredictionResult,
} from "@/lib/api";
import { PredictionEventGate } from "@/lib/recognition";
import { CameraPredictor } from "@/components/camera-predictor";
import { VolumetricHologramHand } from "@/components/volumetric-hologram-hand";
import { useLanguage } from "@/components/language-provider";
import { useTheme } from "@/components/theme-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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

const DEFAULT_HISTORY: HistoryItem[] = [
  {
    id: "h-1",
    khmer: "ជំរាបសួរ",
    english: "Hello / Greetings",
    confidence: 0.98,
    mode: "camera",
    time: "2 mins ago",
  },
  {
    id: "h-2",
    khmer: "អរគុណ",
    english: "Thank you",
    confidence: 0.95,
    mode: "camera",
    time: "15 mins ago",
  },
  {
    id: "h-3",
    khmer: "សុខសប្បាយ",
    english: "How are you? / Fine",
    confidence: 0.91,
    mode: "image",
    time: "1 hour ago",
  },
  {
    id: "h-4",
    khmer: "សុំទោស",
    english: "Excuse me / Sorry",
    confidence: 0.88,
    mode: "camera",
    time: "3 hours ago",
  },
  {
    id: "h-5",
    khmer: "ស្រឡាញ់",
    english: "Love",
    confidence: 0.94,
    mode: "video",
    time: "Yesterday",
  },
];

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
  const [history, setHistory] = useState<HistoryItem[]>(DEFAULT_HISTORY);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Profile modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState("");
  const [selectedProfileImage, setSelectedProfileImage] = useState<File>();
  const [profileImagePreview, setProfileImagePreview] = useState<string>();
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // In-Dashboard Detection Lab state
  const [labPrediction, setLabPrediction] = useState<Prediction | null>(null);
  const [, setLabStatus] = useState<string>("Ready");
  const [labSentence, setLabSentence] = useState<Prediction[]>([]);
  const [targetPracticeSign, setTargetPracticeSign] = useState<string>("ជំរាបសួរ");
  const [hasMatchedTarget, setHasMatchedTarget] = useState(false);
  const eventGateRef = useRef(new PredictionEventGate());

  // In-Dashboard Media Translate state
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaFileType, setMediaFileType] = useState<"image" | "video">("image");
  const [mediaPreviewUrl, setMediaPreviewUrl] = useState<string | null>(null);
  const [isAnalyzingMedia, setIsAnalyzingMedia] = useState(false);
  const [mediaResult, setMediaResult] = useState<MediaPredictionResult | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Vocabulary search
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabCategory, setVocabCategory] = useState("all");

  // Admin Quick User Management state
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loadingAdminUsers, setLoadingAdminUsers] = useState(false);
  const [isReloadingModel, setIsReloadingModel] = useState(false);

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

  // Load Admin Users if Admin tab selected
  useEffect(() => {
    if (activeNavTab === "admin" && token) {
      const fetchAdminUsers = async () => {
        setLoadingAdminUsers(true);
        try {
          const res = await fetch(`${apiUrl}/api/v1/admin/users?page=1&limit=6`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            setAdminUsers(data.items || []);
          }
        } catch {
          // Ignore
        } finally {
          setLoadingAdminUsers(false);
        }
      };
      void fetchAdminUsers();
    }
  }, [activeNavTab, token]);

  const roles: string[] = profile?.roles ?? user?.realm_access?.roles ?? [];
  const isAdmin = roles.includes("admin");
  const isResearcher = roles.includes("researcher");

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
  const primaryRole = profile?.primaryRole || (isAdmin ? "admin" : isResearcher ? "researcher" : "user");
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
    if (!eventGateRef.current.accept(pred, Date.now())) return;
    setLabPrediction(pred);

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
        ...prev.slice(0, 9),
      ]);
    }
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
    try {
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
        ...prev.slice(0, 9),
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Media analysis failed";
      toast.error(msg);
    } finally {
      setIsAnalyzingMedia(false);
    }
  };

  // Admin Toggle Researcher role
  const handleToggleResearcher = async (targetUserId: string, enable: boolean) => {
    if (!token) return;
    try {
      const res = await fetch(`${apiUrl}/api/v1/admin/users/${targetUserId}/researcher`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ enable }),
      });
      if (!res.ok) throw new Error("Failed to update researcher role");
      toast.success(enable ? "Researcher role granted" : "Researcher role revoked");
      setAdminUsers((prev) =>
        prev.map((u) => {
          if (u.id !== targetUserId) return u;
          const nextRoles = enable
            ? [...u.roles.filter((r) => r !== "researcher"), "researcher"]
            : u.roles.filter((r) => r !== "researcher");
          return { ...u, roles: nextRoles };
        })
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Role update error");
    }
  };

  // Admin Reload Active Model
  const handleReloadModel = async () => {
    if (!token) return;
    setIsReloadingModel(true);
    try {
      const res = await fetch(`${apiUrl}/api/v1/admin/models/active/reload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Model reload failed");
      toast.success("Active model reloaded successfully");
      const modelData = await getActiveModel(apiUrl, fetch, token);
      setActiveModel(modelData);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Model reload failed");
    } finally {
      setIsReloadingModel(false);
    }
  };

  const beginProfileEdit = () => {
    setDraftDisplayName(displayName);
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
      <div className="min-h-screen bg-[#060911] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin mb-3" />
        <p className="text-xs text-slate-400">{t.dashboard.sessionStatus}...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-[#060911] text-slate-100 flex items-center justify-center overflow-hidden p-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10 w-full max-w-md animate-in fade-in duration-300">
          <Card className="border border-slate-800 bg-[#090d18]/90 text-white shadow-2xl rounded-3xl p-7 sm:p-9 backdrop-blur-xl">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-emerald-500/10">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-center mb-2">
              {language === "kh" ? "សូមចូលគណនីដើម្បីបន្ត" : "Sign In Required"}
            </h2>
            <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">
              {language === "kh"
                ? "សូមចូលគណនីដើម្បីចូលមើលផ្ទាំងគ្រប់គ្រង និងការបកប្រែកាយវិការភាសាផ្ទាល់ខ្លួន។"
                : "Please sign in to access your personal SignMate recognition studio, practice lab, and history."}
            </p>
            <div className="flex flex-col gap-2.5">
              <Button onClick={() => login()} className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-600/25 cursor-pointer">
                {language === "kh" ? "ចូលគណនីជាមួយ Keycloak" : "Sign In with Keycloak"}
              </Button>
              <Button asChild variant="outline" className="w-full h-11 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer">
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
    <div className="space-y-6">
      {/* Group 1: Signer Workspace */}
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1.5 flex items-center justify-between">
          <span>{language === "kh" ? "ស្ទូឌីយោបកប្រែ" : "Signer Studio"}</span>
          <Sparkles className="w-3 h-3 text-emerald-400/60" />
        </p>

        {/* Tab 1: Overview */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("dashboard");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "dashboard"
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4" />
            <span>{language === "kh" ? "ទិដ្ឋភាពទូទៅ & គំរូ 3D" : "Overview & 3D Samples"}</span>
          </div>
          {activeNavTab === "dashboard" && (
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          )}
        </button>

        {/* Tab 2: Live Detection Lab */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("detection");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "detection"
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Crosshair className="w-4 h-4 text-emerald-400" />
            <span>{language === "kh" ? "បន្ទប់អនុវត្តផ្ទាល់" : "Detection Lab"}</span>
          </div>
          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Live
          </span>
        </button>

        {/* Tab 3: Media Translate */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("media");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "media"
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <Video className="w-4 h-4 text-cyan-400" />
            <span>{language === "kh" ? "បកប្រែរូបភាព & វីដេអូ" : "Media Translate"}</span>
          </div>
          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            Files
          </span>
        </button>
      </div>

      {/* Group 2: Learning & Reference */}
      <div className="space-y-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1.5 flex items-center justify-between">
          <span>{language === "kh" ? "ការរៀនសូត្រ & វាក្យសព្ទ" : "Learning & Library"}</span>
          <BookOpen className="w-3 h-3 text-amber-400/60" />
        </p>

        {/* Tab 4: Sign Vocabulary */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("vocabulary");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "vocabulary"
              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-amber-400" />
            <span>{language === "kh" ? "វាក្យសព្ទកាយវិការខ្មែរ" : "Sign Vocabulary"}</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded bg-slate-800">10+</span>
        </button>
      </div>

      {/* Group 3: Role-Specific Advanced Tools */}
      <div className="space-y-1 pt-2 border-t border-slate-800/60">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1.5 flex items-center justify-between">
          <span>{language === "kh" ? "ឧបករណ៍កម្រិតខ្ពស់" : "Advanced Roles"}</span>
          <Shield className="w-3 h-3 text-teal-400/60" />
        </p>

        {/* Tab 5: Researcher Lab */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("researcher");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "researcher"
              ? "bg-teal-500/15 text-teal-400 border border-teal-500/30 font-semibold shadow-xs"
              : "text-slate-400 hover:text-white hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-2.5">
            <FlaskConical className="w-4 h-4 text-teal-400" />
            <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ AI" : "Researcher Lab"}</span>
          </div>
          <Badge variant="outline" className="text-[9px] border-teal-500/30 text-teal-400 bg-teal-500/10">
            AI Lab
          </Badge>
        </button>

        {/* Tab 6: Admin Console */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin"
                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold shadow-xs"
                : "text-slate-400 hover:text-white hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}</span>
            </div>
            <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400 bg-amber-500/10">
              Admin
            </Badge>
          </button>
        )}
      </div>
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
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center font-black text-sm text-white shadow-md">
              SM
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
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-[#080c18] border-r border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between h-full z-10 animate-in slide-in-from-left duration-200 shadow-2xl">
            <div className="space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800/80">
                <Link href="/" className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center font-black text-white text-base shadow-md">
                    SM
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

              {renderNavLinks(() => setIsMobileSidebarOpen(false))}
            </div>

            {/* Drawer Footer */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <Link
                href="/translate"
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-md shadow-emerald-600/20"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "បើកស្ទូឌីយោពេញលេញ" : "Launch Full Studio"}</span>
              </Link>
              <Link
                href="/"
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* ── 1. Desktop Left Sidebar Navigation (Pinned Viewport Height) ── */}
      <aside className="hidden md:flex w-64 lg:w-72 bg-white dark:bg-[#080c16] border-r border-slate-200 dark:border-slate-800/80 flex-col justify-between shrink-0 p-4 lg:p-5 h-full overflow-y-auto transition-colors">
        <div className="space-y-6">
          {/* Brand Logo & Studio Badge */}
          <Link
            href="/"
            className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors group"
            title="Return to SignMate Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-white font-black text-lg group-hover:scale-105 transition-transform">
              SM
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                SignMate
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  AI
                </span>
              </span>
              <p className="text-[10px] text-slate-400 truncate">Khmer Sign Studio</p>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          {renderNavLinks()}
        </div>

        {/* Sidebar Footer: Back to Website & Profile Pill */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
          <Link
            href="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 hover:bg-slate-200/80 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 transition-all group text-left cursor-pointer"
            title="Open account settings"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="h-9 w-9 rounded-xl border border-emerald-500/30">
                <AvatarImage src={profileImageUrl} className="object-cover" />
                <AvatarFallback className="bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white font-bold text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{email}</p>
              </div>
            </div>

            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-white transition-colors" />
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
                ? language === "kh" ? "ទិដ្ឋភាពទូទៅ & គំរូ 3D" : "Overview & 3D Samples"
                : activeNavTab === "detection"
                ? language === "kh" ? "បន្ទប់អនុវត្តផ្ទាល់" : "Live Detection Lab"
                : activeNavTab === "media"
                ? language === "kh" ? "បកប្រែរូបភាព & វីដេអូ" : "Media Translate"
                : activeNavTab === "vocabulary"
                ? language === "kh" ? "វាក្យសព្ទកាយវិការខ្មែរ" : "Sign Vocabulary"
                : activeNavTab === "researcher"
                ? language === "kh" ? "បន្ទប់ស្រាវជ្រាវ AI" : "Researcher Lab"
                : language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}
            </span>

            {/* Role Badge */}
            <Badge
              variant="outline"
              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                isAdmin
                  ? "bg-amber-500/10 text-amber-500 dark:text-amber-400 border-amber-500/30"
                  : isResearcher
                  ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
              }`}
            >
              {isAdmin ? "Administrator" : isResearcher ? "Researcher" : "Citizen Signer"}
            </Badge>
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
              asChild
              size="sm"
              className="h-8 rounded-full text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Link href="/translate">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "បើកស្ទូឌីយោពេញ" : "Launch Studio"}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            VIEW A: OVERVIEW & 3D GESTURE SAMPLES (activeNavTab === "dashboard")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* ── Modernized Glassmorphic Welcome Card ── */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950/40 via-slate-900/80 to-[#080c18] border border-emerald-500/20 p-6 sm:p-7 shadow-xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400 mb-1">
                    <Sparkles className="w-3 h-3" />
                    <span>{language === "kh" ? "ស្ទូឌីយោកាយវិការខ្មែរ AI · កន្លែងធ្វើការសកម្ម" : "Khmer Sign AI Studio · Active Workspace"}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {getGreeting()}, {displayName}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {language === "kh"
                      ? "ហ្វឹកហាត់កាយវិការជាមួយរូបតំណាងដៃ 3D Hologram ជាក់ស្តែង ដំណើរការការស្វែងរកកាយវិការកាមេរ៉ា AI ផ្ទាល់ និងតាមដានវឌ្ឍនភាពរបស់អ្នក។"
                      : "Practice gestures with the interactive 3D Hologram Hand, run real-time camera AI detection, and explore Cambodian Sign Language vocabulary."}
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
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
                      className="rounded-xl text-xs border-slate-700 text-slate-200 hover:bg-slate-800 gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "បញ្ចូលឯកសារមេឌៀ" : "Upload Media"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveNavTab("vocabulary")}
                      className="rounded-xl text-xs border-amber-500/30 text-amber-300 hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "វាក្យសព្ទកាយវិការ" : "Sign Vocabulary"}</span>
                    </Button>
                  </div>
                </div>

                <div className="z-10 bg-slate-900/80 border border-slate-700/80 rounded-2xl p-4 sm:p-5 max-w-xs shrink-0 shadow-lg">
                  <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                    <Lightbulb className="w-4 h-4" />
                    <span>{language === "kh" ? "ការណែនាំអនុវត្ត" : "Practice Guidance"}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {language === "kh"
                      ? "ពិនិត្យគំរូដៃ 3D ខាងក្រោម ដើម្បីស្វែងយល់ពីសន្លាក់ម្រាមដៃ និងកាយវិការ មុនពេលបើកកាមេរ៉ាអនុវត្តផ្ទាល់។"
                      : "Rotate the 3D hand sample below to study finger articulation and knuckle depth before testing your live camera gesture."}
                  </p>
                </div>
              </div>
            </div>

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

              <Link
                href="/translate"
                className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/10 via-white to-slate-50 dark:from-emerald-950/30 dark:to-[#080c18] border border-emerald-500/30 hover:border-emerald-500/60 transition-all group space-y-2.5 block shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors flex items-center gap-1">
                    <span>{language === "kh" ? "ស្ទូឌីយោពេញលេញ" : "Full Live Studio"}</span>
                    <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "ចូលប្រើស្ទូឌីយោបកប្រែពេញលេញ" : "Fullscreen translation & sentence builder"}
                  </p>
                </div>
              </Link>
            </div>

            {/* ── 3D GESTURE SAMPLE PLAYGROUND (Side-by-Side: Info + VolumetricHologramHand) ── */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {language === "kh" ? "កន្លែងហ្វឹកហាត់គំរូកាយវិការ 3D" : "3D Gesture Sample Playground"}
                    </h3>
                    <p className="text-[11px] text-slate-400">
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
                  className="rounded-xl text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 gap-1.5 self-start sm:self-auto cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "អនុវត្តកាយវិការនេះក្នុង Lab" : "Practice This in Detection Lab"}</span>
                  <ArrowRight className="w-3 h-3" />
                </Button>
              </div>

              {/* Sample Signs Selector Pills */}
              <div className="flex flex-wrap gap-2">
                {OVERVIEW_SAMPLE_SIGNS.map((item, idx) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedSampleIndex(idx)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                      selectedSampleIndex === idx
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20 scale-[1.02]"
                        : "bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`}
                  >
                    <span>{item.khmer}</span>
                    <span className="text-[10px] opacity-75">({item.english.split("/")[0].trim()})</span>
                  </button>
                ))}
              </div>

              {/* Side-by-Side: 3D Hologram Hand + Sign Details */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 rounded-2xl bg-gradient-to-r from-slate-900/90 to-[#0a0f1e] border border-slate-800 p-5 items-center">
                {/* Left: Sign Information & Audio (5 cols) */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-400 bg-emerald-500/10">
                      {language === "kh" ? currentSample.categoryKh : currentSample.categoryEn}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                      {currentSample.difficulty}
                    </Badge>
                    <span className="text-[11px] text-emerald-400 font-mono font-semibold">
                      {Math.round(currentSample.confidence * 100)}% Match
                    </span>
                  </div>

                  <div>
                    <h4 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">{currentSample.khmer}</h4>
                    <p className="text-base font-semibold text-emerald-400 mt-0.5">{currentSample.english}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {language === "kh" ? "សូរសព្ទអក្សរកាត់" : "Phonetic reading"}:{" "}
                      <span className="font-mono text-slate-200 font-semibold">{currentSample.phonetic}</span>
                    </p>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed pt-1">
                    {language === "kh" ? currentSample.descKh : currentSample.descEn}
                  </p>

                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => void handleSpeak(currentSample.khmer, currentSample.english, "khmer")}
                      className="rounded-xl text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer font-semibold shadow-xs"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "សំឡេងខ្មែរ" : "Play Khmer Audio"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSpeak(currentSample.khmer, currentSample.english, "english")}
                      className="rounded-xl text-xs gap-1.5 border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "សំឡេង English" : "Play English Audio"}</span>
                    </Button>
                  </div>
                </div>

                {/* Right: Embedded 3D Volumetric Hologram Hand (7 cols) */}
                <div className="lg:col-span-7 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-800 bg-[#030712] relative shadow-inner">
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
                    <div key={item.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-all space-y-2">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="flex items-center gap-1 font-mono text-[11px]">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {item.time}
                        </span>
                        <Badge variant="outline" className="text-[10px] uppercase font-bold border-emerald-500/30 text-emerald-400 bg-emerald-500/10">
                          {Math.round(item.confidence * 100)}% match
                        </Badge>
                      </div>
                      <div className="flex items-baseline justify-between pt-1">
                        <div>
                          <p className="text-xl font-bold text-white">{item.khmer}</p>
                          <p className="text-xs text-slate-400">{item.english}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleSpeak(item.khmer, item.english, "khmer")}
                            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Play audio"
                          >
                            <Volume2 className="w-4 h-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleCopyText(`${item.khmer} (${item.english})`, item.id)}
                            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
                            title="Copy translation"
                          >
                            {copiedId === item.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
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
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <Crosshair className="w-6 h-6 text-emerald-400" />
                  <span>{language === "kh" ? "បន្ទប់ស្វែងរកកាយវិការផ្ទាល់" : "Real-Time Detection Lab"}</span>
                </h2>
                <p className="text-xs text-slate-400">
                  {language === "kh"
                    ? "អនុវត្តការបកប្រែកាយវិការតាមកាមេរ៉ាផ្ទាល់ក្នុងផ្ទាំងគ្រប់គ្រងរបស់អ្នក"
                    : "Perform live camera gesture inference and practice targeted signs directly inside your dashboard"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            {/* Target Practice Selector Banner */}
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                    {language === "kh" ? "មុខងារអនុវត្តតាមគោលដៅ" : "Practice Mode Target"}
                  </span>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-white">
                      {language === "kh" ? "កាយវិការគោលដៅ:" : "Target Sign:"}{" "}
                      <span className="text-emerald-400 underline decoration-dotted">{targetPracticeSign}</span>
                    </p>
                    {hasMatchedTarget && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {language === "kh" ? "បានផ្ទៀងផ្ទាត់!" : "Matched!"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Target Selector Dropdown / Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-slate-400 mr-1">{language === "kh" ? "ផ្លាស់ប្តូរ:" : "Change:"}</span>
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
                        : "bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
                    }`}
                  >
                    {sign}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-5 max-w-5xl mx-auto w-full shadow-xs">
              <CameraPredictor
                apiUrl={apiUrl}
                accessToken={token || ""}
                eventGate={eventGateRef.current}
                onPrediction={handleLabPrediction}
                onStatus={setLabStatus}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                    {language === "kh" ? "កាយវិការដែលបានស្គាល់បច្ចុប្បន្ន" : "Current Recognized Sign"}
                  </span>
                  {labPrediction ? (
                    <div>
                      <h3 className="text-3xl font-extrabold text-white">{labPrediction.khmer_text || labPrediction.text}</h3>
                      <p className="text-sm font-semibold text-emerald-400">{labPrediction.text}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-400">
                          {Math.round(labPrediction.confidence * 100)}% Confidence
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleSpeak(labPrediction.khmer_text || labPrediction.text, labPrediction.text, "khmer")}
                          className="h-7 text-xs text-slate-300 hover:text-white"
                        >
                          <Volume2 className="w-3.5 h-3.5 mr-1" /> {language === "kh" ? "ចាក់សំឡេង" : "Speak"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-3">
                      {language === "kh" ? "សូមលើកដៃចំមុខកាមេរ៉ា ដើម្បីចាប់ផ្តើមស្គាល់កាយវិការ..." : "Point camera at hand to start detecting signs..."}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                      {language === "kh" ? "ការផ្គុំប្រយោគស្វ័យប្រវត្តិ" : "Sentence Builder"}
                    </span>
                    {labSentence.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setLabSentence([])}
                        className="h-6 text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        {language === "kh" ? "សម្អាត" : "Clear"}
                      </Button>
                    )}
                  </div>
                  {labSentence.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-slate-950/60 min-h-[50px]">
                        {labSentence.map((word, i) => (
                          <span key={i} className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs font-semibold border border-emerald-500/30">
                            {word.khmer_text || word.text}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            const khmerSentence = labSentence.map((w) => w.khmer_text || w.text).join(" ");
                            const engSentence = labSentence.map((w) => w.text).join(" ");
                            void handleSpeak(khmerSentence, engSentence, "khmer");
                          }}
                          className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer font-semibold"
                        >
                          <Volume2 className="w-3.5 h-3.5 mr-1" /> {language === "kh" ? "អានប្រយោគពេញ" : "Speak Sentence"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-3">
                      {language === "kh"
                        ? "ពាក្យដែលរកឃើញលើសពី 50% ភាពជឿជាក់ នឹងត្រូវបានតម្រៀបនៅទីនេះដោយស្វ័យប្រវត្តិ។"
                        : "Signs detected with 50%+ confidence will chain here automatically."}
                    </p>
                  )}
                </div>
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
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <Video className="w-6 h-6 text-cyan-400" />
                  <span>{language === "kh" ? "ការបកប្រែឯកសារមេឌៀ (រូបថត & វីដេអូ)" : "Media Upload & Translation"}</span>
                </h2>
                <p className="text-xs text-slate-400">
                  {language === "kh"
                    ? "បញ្ចូលរូបថត ឬវីដេអូកាយវិការ ដើម្បីដំណើរការការបកប្រែដោយប្រព័ន្ធ Neural Network"
                    : "Upload sign photo or video files for neural gesture extraction and classification"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div
                  onClick={() => imageInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900/50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                >
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white">
                    {language === "kh" ? "បញ្ចូលរូបថតកាយវិការ" : "Upload Sign Image"}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">JPEG, PNG, or WebP photo of hand sign</p>
                </div>

                <div
                  onClick={() => videoInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-800 hover:border-purple-500/50 hover:bg-slate-900/50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Video className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white">
                    {language === "kh" ? "បញ្ចូលវីដេអូកាយវិការ" : "Upload Sign Video"}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">MP4 or WebM video clip up to 30 frames</p>
                </div>
              </div>

              {mediaFile && (
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {mediaFileType === "image" ? (
                      <ImageIcon className="w-6 h-6 text-cyan-400 shrink-0" />
                    ) : (
                      <Video className="w-6 h-6 text-purple-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{mediaFile.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {(mediaFile.size / 1024 / 1024).toFixed(2)} MB · {mediaFileType.toUpperCase()}
                      </p>
                    </div>
                  </div>

                  <Button
                    onClick={handleAnalyzeMedia}
                    disabled={isAnalyzingMedia}
                    className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-semibold gap-1.5 cursor-pointer shadow-md shadow-cyan-600/20"
                  >
                    {isAnalyzingMedia ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isAnalyzingMedia ? (language === "kh" ? "កំពុងវិភាគ..." : "Analyzing...") : (language === "kh" ? "វិភាគកាយវិការ" : "Analyze Sign")}</span>
                  </Button>
                </div>
              )}

              {mediaResult && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-slate-900 border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-cyan-400">
                      {language === "kh" ? "លទ្ធផលការវិភាគ" : "Analysis Result"}
                    </span>
                    <h3 className="text-2xl font-extrabold text-white">{mediaResult.khmer_text || mediaResult.text}</h3>
                    <p className="text-xs text-cyan-300 font-medium">{mediaResult.text}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px] border-cyan-500/30 text-cyan-400">
                        {Math.round(mediaResult.confidence * 100)}% Confidence
                      </Badge>
                      {mediaResult.processed_frames !== undefined && (
                        <span className="text-[11px] text-slate-400">({mediaResult.processed_frames} frames processed)</span>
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
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <BookOpen className="w-6 h-6 text-amber-400" />
                  <span>{language === "kh" ? "វចនានុក្រមកាយវិការភាសាខ្មែរ" : "Khmer Sign Vocabulary Explorer"}</span>
                </h2>
                <p className="text-xs text-slate-400">
                  {language === "kh"
                    ? "រៀន និងអនុវត្តវាក្យសព្ទភាសាកាយវិការខ្មែរ រួមជាមួយសំឡេងបញ្ចេញបែបខ្មែរដើម"
                    : "Explore core Cambodian Sign Language vocabulary with native Khmer text-to-speech audio"}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={vocabSearch}
                  onChange={(e) => setVocabSearch(e.target.value)}
                  placeholder={language === "kh" ? "ស្វែងរកតាមពាក្យខ្មែរ ឬអង់គ្លេស..." : "Search sign by Khmer, phonetic, or English..."}
                  className="pl-9 rounded-xl bg-slate-900/80 border-slate-800 text-white placeholder:text-slate-500 h-10"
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
                        : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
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
                      <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400 bg-amber-500/10">
                        {language === "kh" ? sign.categoryKh : sign.category}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                        {sign.difficulty}
                      </Badge>
                    </div>
                    <h4 className="text-xl font-bold text-white">{sign.khmer}</h4>
                    <p className="text-xs text-slate-400">{sign.english}</p>
                    <p className="text-[11px] text-slate-500 font-mono mt-1">
                      {sign.phonetic}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/60">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setTargetPracticeSign(sign.khmer);
                        setHasMatchedTarget(false);
                        setActiveNavTab("detection");
                      }}
                      className="h-8 text-xs text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer gap-1"
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "អនុវត្ត" : "Practice"}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleSpeak(sign.khmer, sign.english, "khmer")}
                      className="h-8 text-xs text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer gap-1"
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
            VIEW E: RESEARCHER LAB (activeNavTab === "researcher")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "researcher" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <FlaskConical className="w-6 h-6 text-teal-400" />
                  <span>{language === "kh" ? "បន្ទប់ស្រាវជ្រាវ & ទិន្នន័យ Telemetry" : "Researcher Laboratory & Telemetry"}</span>
                </h2>
                <p className="text-xs text-slate-400">Deep neural architecture inspection, 21-landmark spatial stream, and dataset distribution</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
              </Button>
            </div>

            {/* Neural Architecture Spec Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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

            {/* Dataset Distribution & Model Calibration Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-teal-500 dark:text-teal-400" />
                    <span>Dataset Partition Metrics</span>
                  </h4>
                  <Badge variant="outline" className="text-[10px] border-teal-500/30 text-teal-600 dark:text-teal-400">
                    KSL Dataset v1
                  </Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Training Partition (70%)</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">3,500 samples</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Validation Partition (15%)</span>
                    <span className="font-mono font-bold text-cyan-600 dark:text-cyan-400">750 samples</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-600 dark:text-slate-400">Test Partition (15%)</span>
                    <span className="font-mono font-bold text-purple-600 dark:text-purple-400">750 samples</span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-white dark:bg-[#080c18] border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-teal-400" />
                    <span>Inference Calibration Parameters</span>
                  </h4>
                  <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                    Online Rules
                  </Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Confidence Gate Threshold</span>
                    <span className="font-mono font-bold text-white">50% Minimum</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Spatial Normalization</span>
                    <span className="font-mono font-bold text-white">Wrist Origin Centered</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Gesture Cooldown Buffer</span>
                    <span className="font-mono font-bold text-white">650 ms</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW F: ADMIN CONSOLE (activeNavTab === "admin")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "admin" && isAdmin && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-amber-400" />
                  <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រងគណនី និងប្រព័ន្ធ" : "Admin User & System Console"}</span>
                </h2>
                <p className="text-xs text-slate-400">Manage user account permissions, grant researcher privileges, and reload AI models</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReloadModel}
                  disabled={isReloadingModel}
                  className="rounded-xl text-xs border-amber-500/40 text-amber-400 hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isReloadingModel ? "animate-spin" : ""}`} />
                  <span>Reload AI Model</span>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveNavTab("dashboard")}
                  className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                </Button>
              </div>
            </div>

            {/* Quick User Role Management Table */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080c18] p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-amber-400" />
                  <span>Account Roles & Privileges</span>
                </h3>
                <Link href="/admin" className="text-xs text-amber-400 hover:underline flex items-center gap-1">
                  <span>Open Full Admin Panel</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              {loadingAdminUsers ? (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
                </div>
              ) : adminUsers.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">No user accounts found or API currently offline.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="border-b border-slate-800 text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">User</th>
                        <th className="py-2.5 px-3">Email</th>
                        <th className="py-2.5 px-3">Roles</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {adminUsers.map((u) => {
                        const isUserResearcher = u.roles.includes("researcher");
                        return (
                          <tr key={u.id} className="hover:bg-slate-900/40">
                            <td className="py-3 px-3 font-semibold text-white">{u.displayName || u.username || "User"}</td>
                            <td className="py-3 px-3 text-slate-400">{u.email || "-"}</td>
                            <td className="py-3 px-3">
                              <div className="flex flex-wrap gap-1">
                                {u.roles.map((r, i) => (
                                  <Badge key={i} variant="outline" className="text-[9px] border-slate-700 text-slate-300">
                                    {r}
                                  </Badge>
                                ))}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right">
                              {isUserResearcher ? (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleToggleResearcher(u.id, false)}
                                  className="h-7 text-xs text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                                >
                                  Revoke Researcher
                                </Button>
                              ) : (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => handleToggleResearcher(u.id, true)}
                                  className="h-7 text-xs text-emerald-400 hover:bg-emerald-500/10 rounded-lg cursor-pointer"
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
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
                      <span className="font-medium">{language === "kh" ? "ប្រព័ន្ធចូលប្រើ" : "Auth Provider"}</span>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Keycloak OpenID SSO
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
    </div>
  );
}

