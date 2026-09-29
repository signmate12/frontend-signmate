"use client";

import { useState, useEffect, useRef, ChangeEvent } from "react";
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
    confidence: 0.95,
    difficulty: "Beginner",
    descKh: "កាយវិការបក់ដៃលាគ្នាដោយក្តីស្រឡាញ់",
    descEn: "Warm hand wave farewell gesture with friendly smile.",
  },
];

const KHMER_ESSENTIAL_SIGNS = [
  { khmer: "ជំរាបសួរ", english: "Hello / Formal Greeting", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", difficulty: "Beginner" },
  { khmer: "អរគុណ", english: "Thank You", category: "Courtesy", categoryKh: "ការគួរសម", difficulty: "Beginner" },
  { khmer: "សុខសប្បាយ", english: "How are you?", category: "Conversation", categoryKh: "ការសន្ទនា", difficulty: "Intermediate" },
  { khmer: "សុំទោស", english: "Excuse me / Sorry", category: "Courtesy", categoryKh: "ការគួរសម", difficulty: "Beginner" },
  { khmer: "ស្រឡាញ់", english: "Love", category: "Emotion", categoryKh: "អារម្មណ៍", difficulty: "Intermediate" },
  { khmer: "ជួយខ្ញុំ", english: "Help me", category: "Emergency", categoryKh: "គ្រាអាសន្ន", difficulty: "Essential" },
  { khmer: "បាទ / ចាស", english: "Yes (Male / Female)", category: "Basic", categoryKh: "មូលដ្ឋាន", difficulty: "Beginner" },
  { khmer: "ទេ", english: "No", category: "Basic", categoryKh: "មូលដ្ឋាន", difficulty: "Beginner" },
  { khmer: "ល្អឥតខ្ចោះ", english: "Perfect", category: "Action", categoryKh: "សកម្មភាព", difficulty: "Beginner" },
  { khmer: "លាហើយ", english: "Goodbye", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", difficulty: "Beginner" },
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
  const { isReady, isAuthenticated, user, profile, profileLoading, profileError, refreshProfile, login, register, logout, token } = useAuth();
  const { language, t } = useLanguage();

  const [activeNavTab, setActiveNavTab] = useState<DashboardTab>("dashboard");
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0);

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
  const [labStatus, setLabStatus] = useState<string>("Ready");
  const [labSentence, setLabSentence] = useState<Prediction[]>([]);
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
    (typeof user?.picture === "string" ? user.picture : undefined) ||
    "https://api.dicebear.com/7.x/bottts/svg?seed=" + encodeURIComponent(displayName);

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
          time: "Just now",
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
          time: "Just now",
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

  const currentSample = OVERVIEW_SAMPLE_SIGNS[selectedSampleIndex];

  const filteredVocabulary = KHMER_ESSENTIAL_SIGNS.filter((sign) => {
    const matchesSearch =
      sign.khmer.toLowerCase().includes(vocabSearch.toLowerCase()) ||
      sign.english.toLowerCase().includes(vocabSearch.toLowerCase());
    const matchesCategory =
      vocabCategory === "all" ||
      sign.category.toLowerCase() === vocabCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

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
        <div className="relative z-10 w-full max-w-md animate-in fade-in duration-300">
          <Card className="border border-slate-800 bg-[#090d18]/90 text-white shadow-2xl rounded-3xl p-7 sm:p-9 backdrop-blur-xl">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-5">
              <Shield className="w-7 h-7" />
            </div>
            <h2 className="text-2xl font-bold text-center mb-2">
              {language === "kh" ? "សូមចូលគណនីដើម្បីបន្ត" : "Sign In Required"}
            </h2>
            <p className="text-xs text-slate-400 text-center mb-6 leading-relaxed">
              {language === "kh"
                ? "សូមចូលគណនីដើម្បីចូលមើលផ្ទាំងគ្រប់គ្រង និងការបកប្រែផ្ទាល់ខ្លួន។"
                : "Please sign in to access your personal SignMate recognition studio and history."}
            </p>
            <div className="flex flex-col gap-2.5">
              <Button onClick={() => login()} className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white">
                {language === "kh" ? "ចូលគណនី" : "Sign In"}
              </Button>
              <Button asChild variant="outline" className="w-full h-11 rounded-xl border-slate-700 text-slate-300 hover:bg-slate-800">
                <Link href="/">{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#050811] text-slate-100 flex flex-col md:flex-row overflow-hidden antialiased selection:bg-emerald-500/20 selection:text-emerald-400">
      {/* ── 1. Left Sidebar Navigation (Pinned Viewport Height) ── */}
      <aside className="w-full md:w-64 lg:w-72 bg-[#080c16] border-r border-slate-800/80 flex flex-col justify-between shrink-0 p-4 md:p-5 h-full overflow-y-auto">
        <div className="space-y-6">
          {/* Brand Logo & Studio Badge */}
          <Link
            href="/"
            className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-slate-800/40 transition-colors group"
            title="Return to SignMate Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-emerald-500/20 text-white font-black text-lg group-hover:scale-105 transition-transform">
              SM
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                SignMate
                <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  AI
                </span>
              </span>
              <p className="text-[10px] text-slate-400 truncate">Khmer Sign Studio</p>
            </div>
          </Link>

          {/* Navigation Items (Role-Aware Tabs) */}
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1">
              General Workspace
            </p>

            {/* Tab 1: Overview & 3D Samples */}
            <button
              type="button"
              onClick={() => setActiveNavTab("dashboard")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeNavTab === "dashboard"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <LayoutDashboard className="w-4 h-4" />
                <span>Overview & 3D Samples</span>
              </div>
              {activeNavTab === "dashboard" && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </button>

            {/* Tab 2: Detection Lab (Camera) */}
            <button
              type="button"
              onClick={() => setActiveNavTab("detection")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeNavTab === "detection"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Crosshair className="w-4 h-4 text-emerald-400" />
                <span>Detection Lab</span>
              </div>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Live
              </span>
            </button>

            {/* Tab 3: Media Translate (Image/Video) */}
            <button
              type="button"
              onClick={() => setActiveNavTab("media")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeNavTab === "media"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Video className="w-4 h-4 text-cyan-400" />
                <span>Media Translate</span>
              </div>
              <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                File
              </span>
            </button>

            {/* Tab 4: Sign Vocabulary */}
            <button
              type="button"
              onClick={() => setActiveNavTab("vocabulary")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeNavTab === "vocabulary"
                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-semibold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>Sign Vocabulary</span>
              </div>
              <span className="text-[10px] font-semibold text-slate-500">10+</span>
            </button>
          </div>

          {/* Role-Specific Navigation Group (Researcher & Admin) */}
          <div className="space-y-1 pt-2 border-t border-slate-800/60">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 px-3 pb-1">
              Role Workspaces
            </p>

            {/* Tab 5: Researcher Lab (Accessible to Researchers & Admins) */}
            <button
              type="button"
              onClick={() => setActiveNavTab("researcher")}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                activeNavTab === "researcher"
                  ? "bg-teal-500/15 text-teal-400 border border-teal-500/30 font-semibold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <FlaskConical className="w-4 h-4 text-teal-400" />
                <span>Researcher Lab</span>
              </div>
              <Badge variant="outline" className="text-[9px] border-teal-500/30 text-teal-400 bg-teal-500/10">
                AI Research
              </Badge>
            </button>

            {/* Tab 6: Admin Console (Accessible to Admins) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveNavTab("admin")}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs sm:text-sm transition-all duration-150 cursor-pointer ${
                  activeNavTab === "admin"
                    ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 font-semibold shadow-xs"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <span>Admin Console</span>
                </div>
                <Badge variant="outline" className="text-[9px] border-amber-500/30 text-amber-400 bg-amber-500/10">
                  Admin
                </Badge>
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Footer: Back to Website & Profile Pill */}
        <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
          <Link
            href="/"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-all group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800 transition-all group text-left cursor-pointer"
            title="Open account settings"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar className="h-9 w-9 rounded-xl border border-emerald-500/30">
                <AvatarImage src={profileImageUrl} />
                <AvatarFallback className="bg-emerald-600/20 text-emerald-400 font-bold text-xs">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 truncate">{email}</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
          </button>
        </div>
      </aside>

      {/* ── 2. Full-Width Main Content Workspace (Independently scrollable) ── */}
      <main className="flex-1 h-full p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto w-full">
        {/* Dynamic Top Workspace Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/70">
          {/* Breadcrumb Path & Role Badge */}
          <div className="flex items-center gap-2.5 text-xs text-slate-400">
            <span className="text-slate-500 font-medium">SignMate</span>
            <span className="text-slate-600">/</span>
            <span className="font-semibold text-white capitalize">
              {activeNavTab === "dashboard"
                ? "Overview & 3D Samples"
                : activeNavTab === "detection"
                ? "Live Detection Lab"
                : activeNavTab === "media"
                ? "Media Translate"
                : activeNavTab === "vocabulary"
                ? "Sign Vocabulary"
                : activeNavTab === "researcher"
                ? "Researcher Lab"
                : "Admin Console"}
            </span>

            {/* Role Badge */}
            <Badge
              variant="outline"
              className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                isAdmin
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  : isResearcher
                  ? "bg-teal-500/10 text-teal-400 border-teal-500/30"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
              }`}
            >
              {isAdmin ? "Administrator" : isResearcher ? "Researcher" : "Citizen Signer"}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Live API Health Status */}
            <div
              className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
                isApiHealthy === true
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                  : isApiHealthy === false
                  ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                  : "bg-slate-800 text-slate-400 border-slate-700"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${isApiHealthy ? "bg-emerald-400 animate-pulse" : "bg-rose-400"}`} />
              <span>{isApiHealthy ? "Backend Online" : "Backend Offline"}</span>
            </div>

            {/* Date Pill */}
            <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/60 px-3 py-1 rounded-full border border-slate-800">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>{formattedDate}</span>
            </div>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            VIEW A: OVERVIEW & 3D GESTURE SAMPLES (activeNavTab === "dashboard")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* ── Modernized Glassmorphic Welcome Card ── */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950/40 via-slate-900/80 to-[#080c16] border border-emerald-500/20 p-6 sm:p-7 shadow-xl">
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400 mb-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Khmer Sign AI Studio · Active Workspace</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                    {getGreeting()}, {displayName}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    Practice gestures with the real-time 3D Hologram, run live AI camera detection, and review your bilingual Khmer Sign Language progress.
                  </p>
                  <div className="pt-2 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      onClick={() => setActiveNavTab("detection")}
                      className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 cursor-pointer font-semibold shadow-xs"
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span>Start Live Detection</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveNavTab("media")}
                      className="rounded-xl text-xs border-slate-700 text-slate-200 hover:bg-slate-800 gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Media</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveNavTab("researcher")}
                      className="rounded-xl text-xs border-teal-500/30 text-teal-300 hover:bg-teal-500/10 gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Researcher Lab</span>
                    </Button>
                  </div>
                </div>

                <div className="z-10 bg-slate-900/80 border border-slate-700/80 rounded-2xl p-4 sm:p-5 max-w-xs shrink-0 shadow-lg">
                  <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs uppercase tracking-wider mb-1.5">
                    <Lightbulb className="w-4 h-4" />
                    <span>Practice Guidance</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Rotate the 3D hand sample below to study finger articulation and knuckle depth before testing your live camera gesture.
                  </p>
                </div>
              </div>
            </div>

            {/* ── 3D GESTURE SAMPLE PLAYGROUND (Side-by-Side: Info + VolumetricHologramHand) ── */}
            <div className="rounded-3xl border border-slate-800 bg-[#080c18] p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">3D Gesture Sample Playground</h3>
                    <p className="text-[11px] text-slate-400">Select any sample sign below to animate the 3D hologram hand and hear native audio</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveNavTab("detection")}
                  className="rounded-xl text-xs border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10 gap-1 self-start sm:self-auto cursor-pointer"
                >
                  <span>Practice This in Detection Lab</span>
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
                      {currentSample.categoryKh} ({currentSample.categoryEn})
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
                      Phonetic romanization: <span className="font-mono text-slate-200 font-semibold">{currentSample.phonetic}</span>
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
                      <span>Play Khmer Audio</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSpeak(currentSample.khmer, currentSample.english, "english")}
                      className="rounded-xl text-xs gap-1.5 border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Play English Audio</span>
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

            {/* ── Modern Statistics Metrics Grid ── */}
            <div>
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>Workspace Statistics</span>
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800/90 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Signs Recognized</span>
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                      <Scan className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-white">{history.length}</span>
                    <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      5 verified in library
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800/90 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Practice Sessions</span>
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
                      <Activity className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-white">5</span>
                    <p className="text-[11px] text-amber-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      3 resolved · 2 active
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800/90 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">AI Camera Usage</span>
                    <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                      <Crosshair className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white">0</span>
                      <span className="text-xs text-slate-500">/ 10 scans</span>
                    </div>
                    <Progress value={0} className="h-1.5 bg-slate-800 mt-2" />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800/90 shadow-sm flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Video Uploads</span>
                    <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center">
                      <Video className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-black text-white">0</span>
                      <span className="text-xs text-slate-500">/ 5 videos</span>
                    </div>
                    <Progress value={0} className="h-1.5 bg-slate-800 mt-2" />
                  </div>
                </div>
              </div>
            </div>

            {/* ── Recent Translation Activity Feed ── */}
            <div className="rounded-3xl border border-slate-800 bg-[#080c18] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Recent Activity History</h3>
                </div>
                <span className="text-[11px] text-slate-400">{history.length} records</span>
              </div>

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
                  <span>Real-Time Detection Lab</span>
                </h2>
                <p className="text-xs text-slate-400">Perform live camera gesture inference directly inside your dashboard workspace</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← Back to Overview
              </Button>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-[#080c18] p-5 sm:p-6 space-y-5 max-w-5xl mx-auto w-full">
              <CameraPredictor
                apiUrl={apiUrl}
                accessToken={token || ""}
                eventGate={eventGateRef.current}
                onPrediction={handleLabPrediction}
                onStatus={setLabStatus}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Current Recognized Sign</span>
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
                          <Volume2 className="w-3.5 h-3.5 mr-1" /> Speak
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-3">Point camera at hand to start detecting signs...</p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">Sentence Builder</span>
                    {labSentence.length > 0 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setLabSentence([])}
                        className="h-6 text-[10px] text-slate-400 hover:text-rose-400"
                      >
                        Clear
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
                          className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5 mr-1" /> Speak Sentence
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 py-3">Signs detected with 50%+ confidence will chain here automatically.</p>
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
                  <span>Media Upload & Translation</span>
                </h2>
                <p className="text-xs text-slate-400">Upload sign photo or video files for neural gesture extraction and classification</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← Back to Overview
              </Button>
            </div>

            <div className="rounded-3xl border border-slate-800 bg-[#080c18] p-5 sm:p-6 space-y-5">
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
                  <h4 className="text-sm font-bold text-white">Upload Sign Image</h4>
                  <p className="text-xs text-slate-400 mt-1">JPEG, PNG, or WebP photo of hand sign</p>
                </div>

                <div
                  onClick={() => videoInputRef.current?.click()}
                  className="p-6 rounded-2xl border-2 border-dashed border-slate-800 hover:border-purple-500/50 hover:bg-slate-900/50 transition-all cursor-pointer flex flex-col items-center justify-center text-center group"
                >
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Video className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-white">Upload Sign Video</h4>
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
                    className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-semibold gap-1.5 cursor-pointer"
                  >
                    {isAnalyzingMedia ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{isAnalyzingMedia ? "Analyzing..." : "Analyze Sign"}</span>
                  </Button>
                </div>
              )}

              {mediaResult && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 to-slate-900 border border-cyan-500/30 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-cyan-400">Analysis Result</span>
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
                    className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Speak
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
                  <span>Khmer Sign Vocabulary Explorer</span>
                </h2>
                <p className="text-xs text-slate-400">Explore core Cambodian Sign Language vocabulary with native Khmer text-to-speech audio</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← Back to Overview
              </Button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  value={vocabSearch}
                  onChange={(e) => setVocabSearch(e.target.value)}
                  placeholder="Search sign by Khmer or English..."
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
                <div key={idx} className="p-4 rounded-2xl bg-[#080c18] border border-slate-800/90 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-400 bg-amber-500/10">
                        {sign.category}
                      </Badge>
                      <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">
                        {sign.difficulty}
                      </Badge>
                    </div>
                    <h4 className="text-xl font-bold text-white">{sign.khmer}</h4>
                    <p className="text-xs text-slate-400">{sign.english}</p>
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-850">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleSpeak(sign.khmer, sign.english, "khmer")}
                      className="h-8 text-xs text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Audio</span>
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
                  <span>Researcher Laboratory & Telemetry</span>
                </h2>
                <p className="text-xs text-slate-400">Deep neural architecture inspection, 21-landmark spatial stream, and dataset distribution</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveNavTab("dashboard")}
                className="rounded-xl text-xs border-slate-700 text-slate-300 hover:bg-slate-800 self-start sm:self-auto cursor-pointer"
              >
                ← Back to Overview
              </Button>
            </div>

            {/* Neural Architecture Spec Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-teal-400">Architecture</span>
                <h4 className="text-xl font-black text-white mt-1">LSTM-Residual</h4>
                <p className="text-xs text-slate-400 mt-0.5">Sequential gesture extraction</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-teal-400">Input Landmarks</span>
                <h4 className="text-xl font-black text-white mt-1">21 Points (3D)</h4>
                <p className="text-xs text-slate-400 mt-0.5">MediaPipe normalized joints</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-teal-400">Sliding Window</span>
                <h4 className="text-xl font-black text-white mt-1">{activeModel?.frame_window || 30} Frames</h4>
                <p className="text-xs text-slate-400 mt-0.5">Continuous temporal buffer</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#080c18] border border-slate-800">
                <span className="text-[10px] uppercase font-bold text-teal-400">Classes Supported</span>
                <h4 className="text-xl font-black text-white mt-1">{activeModel?.num_classes || 10} Gestures</h4>
                <p className="text-xs text-slate-400 mt-0.5">Multi-class softmax output</p>
              </div>
            </div>

            {/* Dataset Distribution & Model Calibration Details */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="p-5 rounded-3xl bg-[#080c18] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <Database className="w-4 h-4 text-teal-400" />
                    <span>Dataset Partition Metrics</span>
                  </h4>
                  <Badge variant="outline" className="text-[10px] border-teal-500/30 text-teal-400">
                    KSL Dataset v1
                  </Badge>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Training Partition (70%)</span>
                    <span className="font-mono font-bold text-emerald-400">3,500 samples</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Validation Partition (15%)</span>
                    <span className="font-mono font-bold text-cyan-400">750 samples</span>
                  </div>
                  <div className="flex justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-slate-400">Test Partition (15%)</span>
                    <span className="font-mono font-bold text-purple-400">750 samples</span>
                  </div>
                </div>
              </div>

              <div className="p-5 rounded-3xl bg-[#080c18] border border-slate-800 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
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
                  <span>Admin User & System Console</span>
                </h2>
                <p className="text-xs text-slate-400">Manage user account permissions, grant researcher privileges, and reload AI models</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReloadModel}
                  disabled={isReloadingModel}
                  className="rounded-xl text-xs border-amber-500/40 text-amber-400 hover:bg-amber-500/10 gap-1.5"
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
                  ← Back to Overview
                </Button>
              </div>
            </div>

            {/* Quick User Role Management Table */}
            <div className="rounded-3xl border border-slate-800 bg-[#080c18] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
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
          <div className="w-full max-w-lg bg-[#0c111f] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 rounded-xl border border-emerald-500/30">
                  <AvatarImage src={profileImageUrl} />
                  <AvatarFallback className="bg-emerald-600/20 text-emerald-400 font-bold">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-base font-bold text-white">{displayName}</h3>
                  <p className="text-xs text-slate-400">@{username} · {email}</p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsProfileModalOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {isEditingProfile ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="edit-name" className="text-xs font-medium text-slate-300">
                    Full Name
                  </label>
                  <Input
                    id="edit-name"
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    disabled={isSavingProfile}
                    className="h-10 rounded-xl bg-slate-900 border-slate-700 text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="edit-img" className="text-xs font-medium text-slate-300">
                    Profile Image
                  </label>
                  <Input
                    id="edit-img"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleProfileImageChange}
                    disabled={isSavingProfile}
                    className="h-10 rounded-xl bg-slate-900 border-slate-700 text-slate-300 file:bg-emerald-600 file:text-white file:rounded-lg file:border-0 file:mr-2 file:px-2"
                  />
                </div>
                {profileFormError && (
                  <p className="text-xs text-rose-400 bg-rose-950/40 p-2.5 rounded-xl border border-rose-800">
                    {profileFormError}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Full Name</span>
                  <span className="font-semibold text-white">{displayName}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Email</span>
                  <span className="font-semibold text-white">{email}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Account Role</span>
                  <span className="font-semibold text-emerald-400">
                    {roles.join(", ") || "Standard Signer"}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => logout()}
                className="rounded-xl text-xs gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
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
                      className="rounded-xl text-xs border-slate-700 text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleSaveProfile()}
                      disabled={isSavingProfile}
                      className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 cursor-pointer"
                    >
                      {isSavingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      Save
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={beginProfileEdit}
                      className="rounded-xl text-xs border-slate-700 text-slate-300 gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profile
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsProfileModalOpen(false)}
                      className="rounded-xl text-xs border-slate-700 text-slate-300 cursor-pointer"
                    >
                      Close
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
