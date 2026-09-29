"use client";

import { useState, useEffect } from "react";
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
  ExternalLink,
  BarChart3,
  Cpu,
  User,
  X,
  Mail,
  Calendar,
  LogOut,
  BadgeCheck,
  Pencil,
  Save,
  Loader2,
  ImagePlus,
  Scan,
  Lightbulb,
  Crosshair,
  Sliders,
  ChevronRight,
  FolderOpen,
  Home,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { updateMyProfile } from "@/lib/profile";
import { speakTranslation } from "@/lib/speech";
import { checkHealth, getActiveModel, type ActiveModelInfo } from "@/lib/api";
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

export default function DashboardPage() {
  const { isReady, isAuthenticated, user, profile, profileLoading, profileError, refreshProfile, login, register, logout, token } = useAuth();
  const { language, t } = useLanguage();

  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);
  const [activeModel, setActiveModel] = useState<ActiveModelInfo | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(DEFAULT_HISTORY);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftDisplayName, setDraftDisplayName] = useState("");
  const [selectedProfileImage, setSelectedProfileImage] = useState<File>();
  const [profileImagePreview, setProfileImagePreview] = useState<string>();
  const [profileFormError, setProfileFormError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isVocabularyModalOpen, setIsVocabularyModalOpen] = useState(false);
  const [isReloadingModel, setIsReloadingModel] = useState(false);
  const [activeNavTab, setActiveNavTab] = useState<"dashboard" | "translate" | "vocabulary" | "activity">("dashboard");

  // Format today's date: e.g. "Monday, September 28, 2026"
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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsProfileModalOpen(false);
        setIsVocabularyModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
  const userId = profile?.id || user?.sub || "-";
  const isEmailVerified = profile?.emailVerified ?? Boolean(user?.email_verified);
  const profileImageUrl =
    profileImagePreview ||
    profile?.imageUrl ||
    (typeof user?.picture === "string" ? user.picture : undefined) ||
    "https://api.dicebear.com/7.x/bottts/svg?seed=" + encodeURIComponent(displayName);

  useEffect(() => {
    return () => {
      if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
    };
  }, [profileImagePreview]);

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
    await speakTranslation({
      text,
      english,
      langMode: mode,
      onKhmerUnavailable: () =>
        toast.info(language === "kh" ? "មិនមានសំឡេងខ្មែរទេ។ ប្រើប្រាស់សំឡេងអង់គ្លេសជំនួស។" : "Khmer TTS voice unavailable; playing English audio instead."),
    });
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
    setDraftDisplayName("");
    setSelectedProfileImage(undefined);
    setProfileImagePreview(undefined);
    setProfileFormError(null);
    setIsEditingProfile(false);
  };

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileFormError(language === "kh" ? "សូមជ្រើសរើសឯកសាររូបភាព JPG, PNG ឬ WEBP" : "Please select a JPG, PNG, or WEBP image");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileFormError(language === "kh" ? "ទំហំរូបភាពត្រូវតែតិចជាង ៥MB" : "Image size must be under 5 MB");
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
      setProfileFormError(language === "kh" ? "ឈ្មោះមិនអាចទទេបានទេ" : "Full name cannot be blank");
      return;
    }
    setIsSavingProfile(true);
    setProfileFormError(null);
    try {
      const updated = await updateMyProfile(apiUrl, token, trimmed, selectedProfileImage);
      await refreshProfile();
      toast.success(language === "kh" ? "ព័ត៌មានគណនីត្រូវបានធ្វើបច្ចុប្បន្នភាព!" : "Profile updated successfully!");
      setIsEditingProfile(false);
      setSelectedProfileImage(undefined);
      if (profileImagePreview?.startsWith("blob:")) URL.revokeObjectURL(profileImagePreview);
      setProfileImagePreview(undefined);
    } catch (err) {
      setProfileFormError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  };

  // Auth Gate for Guest Users
  if (!isReady) {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
        <p className="text-xs text-muted-foreground">{t.dashboard.sessionStatus}.</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="relative min-h-screen bg-slate-50 dark:bg-[#070b13] text-slate-900 dark:text-slate-100 flex items-center justify-center overflow-hidden p-4 pt-12 pb-16 transition-colors duration-300">
        {/* ── Background Dashboard Teaser (Blurred operational layout) ── */}
        <div className="absolute inset-0 pointer-events-none select-none blur-[6px] opacity-25 scale-[0.99] flex flex-col md:flex-row overflow-hidden" aria-hidden="true">
          {/* Simulated Left Sidebar */}
          <div className="w-64 bg-slate-100 dark:bg-[#0b0f19] border-r border-slate-200 dark:border-slate-800 p-6 space-y-6 shrink-0 hidden md:block">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white font-black">SM</div>
              <div>
                <span className="font-extrabold text-slate-900 dark:text-white text-base">SignMate <span className="text-[10px] bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-1 py-0.5 rounded">AI</span></span>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Khmer Sign Studio</p>
              </div>
            </div>
            <div className="space-y-2 pt-4">
              <div className="h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/30 w-full" />
              <div className="h-9 rounded-xl bg-slate-200/60 dark:bg-slate-800/40 w-full" />
              <div className="h-9 rounded-xl bg-slate-200/60 dark:bg-slate-800/40 w-full" />
              <div className="h-9 rounded-xl bg-slate-200/60 dark:bg-slate-800/40 w-full" />
            </div>
          </div>
          {/* Simulated Main Content */}
          <div className="flex-1 p-6 space-y-6">
            <div className="h-28 rounded-2xl bg-gradient-to-r from-emerald-500/15 to-teal-500/15 dark:from-emerald-950/40 dark:to-slate-900/60 border border-emerald-500/20 w-full" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="h-24 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800" />
              <div className="h-24 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800" />
              <div className="h-24 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800" />
              <div className="h-24 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800" />
            </div>
            <div className="h-44 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800" />
          </div>
        </div>

        {/* Ambient Gradient & Spotlight Scrim */}
        <div className="absolute inset-0 bg-radial from-emerald-500/12 via-slate-100/80 to-slate-50/95 dark:from-emerald-500/10 dark:via-black/75 dark:to-[#070b13]/95 pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#10b9810a_1px,transparent_1px),linear-gradient(to_bottom,#10b9810a_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none opacity-40" />

        {/* ── Foreground Frosted Glass Unlock Card ── */}
        <div className="relative z-10 w-full max-w-lg animate-in fade-in zoom-in-95 duration-300">
          <Card className="border border-slate-200/90 dark:border-white/10 bg-white/95 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 shadow-2xl rounded-3xl p-7 sm:p-9 backdrop-blur-2xl relative overflow-hidden shadow-emerald-500/5">
            {/* Glowing Accent Ring with Dual Shield & Sparkles */}
            <div className="relative w-20 h-20 mx-auto mb-6 flex items-center justify-center">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-emerald-500/25 via-teal-500/15 to-transparent blur-md animate-pulse" />
              <div className="relative w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/10">
                <Shield className="w-8 h-8" />
              </div>
              <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2 text-center">
              {language === "kh" ? "សូមចូលគណនីដើម្បីប្រើប្រាស់" : "Sign In Required to Access Dashboard"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6 text-center max-w-md mx-auto">
              {language === "kh"
                ? "សូមចូលគណនីដើម្បីចូលមើលប្រវត្តិបកប្រែកាយវិការ ស្ថិតិផ្ទាល់ខ្លួន វាក្យសព្ទសញ្ញា និងការគ្រប់គ្រងគណនី។"
                : "Please sign in with your account to access your personal dashboard, communication history, saved signs, and profile."}
            </p>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-7 text-left">
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/50 text-xs text-slate-700 dark:text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                <span className="truncate">{language === "kh" ? "កាយវិការ AI ២១ ចំណុច" : "21-Landmark Gesture AI"}</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/50 text-xs text-slate-700 dark:text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                <span className="truncate">{language === "kh" ? "ប្រវត្តិបកប្រែផ្ទាល់ខ្លួន" : "Personal History & Stats"}</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/50 text-xs text-slate-700 dark:text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                <span className="truncate">{language === "kh" ? "វាក្យសព្ទសញ្ញា និងសំឡេង" : "Sign Glossary & TTS"}</span>
              </div>
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-100/90 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/50 text-xs text-slate-700 dark:text-slate-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400 shrink-0" />
                <span className="truncate">{language === "kh" ? "សុវត្ថិភាពឯកជនភាព ១០០%" : "100% Private On-Device"}</span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3">
              <Button
                onClick={() => login()}
                size="lg"
                className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-lg shadow-emerald-600/30 transition-all text-sm sm:text-base cursor-pointer"
              >
                <span>{language === "kh" ? "ចូលគណនី (Sign In)" : "Sign In with Account"}</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-12 rounded-xl border-slate-200 bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-800/40 dark:hover:bg-slate-800 dark:text-slate-200 dark:hover:text-white transition-all text-sm sm:text-base shadow-xs"
              >
                <Link href="/">{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Return to Home"}</Link>
              </Button>
            </div>

            {/* Trust Footer & Contact Help */}
            <div className="mt-6 pt-4 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>{language === "kh" ? "ផ្ទៀងផ្ទាត់សុវត្ថិភាពដោយ Keycloak SSO & Google" : "Secured by Keycloak SSO & Google OAuth"}</span>
              </div>
              <Link
                href="/#contact"
                className="text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 font-medium mt-1"
              >
                <span>{t.contact.needHelp}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // Modern Operational Dashboard Layout (Matching Reference)
  return (
    <div className="min-h-screen bg-[#070b13] text-slate-100 flex flex-col md:flex-row antialiased">
      {/* ── 1. Left Sidebar Navigation ── */}
      <aside className="w-full md:w-64 lg:w-72 bg-[#0b0f19] border-r border-slate-800/80 flex flex-col justify-between shrink-0 p-4 md:p-6 md:min-h-screen">
        <div className="space-y-6">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 px-2 py-1 group hover:opacity-90 transition-all rounded-xl"
            title={language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-black text-lg group-hover:scale-105 transition-transform">
              SM
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight text-white flex items-center gap-1.5">
                SignMate
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  AI
                </span>
              </span>
              <p className="text-[11px] text-slate-400">Khmer Sign Studio</p>
            </div>
          </Link>

          {/* Nav Group */}
          <div className="space-y-1.5">
            <Link
              href="/"
              className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl font-medium text-xs text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all duration-150 mb-2 border border-slate-800/60"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
              <span>{language === "kh" ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}</span>
            </Link>

            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pb-1">
              Platform
            </p>

            <button
              type="button"
              onClick={() => setActiveNavTab("dashboard")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 ${
                activeNavTab === "dashboard"
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30"
                  : "text-slate-400 hover:text-white hover:bg-slate-800/50"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <Link
              href="/translate"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all duration-150"
            >
              <Crosshair className="w-4 h-4 text-emerald-400" />
              <span>Detection Lab</span>
            </Link>

            <Link
              href="/translate"
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all duration-150"
            >
              <Video className="w-4 h-4 text-blue-400" />
              <span>Media Translate</span>
            </Link>

            <button
              type="button"
              onClick={() => setIsVocabularyModalOpen(true)}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-slate-400 hover:text-white hover:bg-slate-800/50 transition-all duration-150 text-left"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              <span>Sign Vocabulary</span>
            </button>

            {isAdmin && (
              <Link
                href="/admin"
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 transition-all duration-150"
              >
                <Shield className="w-4 h-4" />
                <span>Admin Console</span>
              </Link>
            )}
          </div>
        </div>

        {/* Sidebar Bottom Profile Pill */}
        <div className="pt-6 border-t border-slate-800/80">
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 transition-all group text-left"
            title="Manage account profile"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-10 w-10 rounded-xl border border-blue-500/30 group-hover:border-blue-500 transition-colors">
                <AvatarImage src={profileImageUrl} />
                <AvatarFallback className="bg-blue-600/20 text-blue-400 font-bold text-sm">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate group-hover:text-blue-400 transition-colors">
                  {email}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  {isAdmin ? "Admin Signer" : isResearcher ? "Researcher" : "Citizen Signer"}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors" />
          </button>
        </div>
      </aside>

      {/* ── 2. Main Content Area ── */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto max-w-7xl">
        {/* Top Header Bar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2">
          {/* Breadcrumb / Role tag */}
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <User className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-semibold text-slate-300">
              {isAdmin ? "Administrator" : isResearcher ? "Researcher" : "Citizen"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Date */}
            <div className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-800">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{formattedDate}</span>
            </div>

            {/* Status Toast Pill */}
            <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-full font-medium shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Logged in successfully</span>
            </div>
          </div>
        </div>

        {/* Heading */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Dashboard
          </h1>
        </div>

        {/* ── 3. Royal Blue Gradient Welcome Banner ── */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 p-6 sm:p-8 shadow-xl text-white flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 z-10 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              {getGreeting()}, {email}.
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/90 leading-relaxed">
              Your AI-powered Cambodian Sign Language recognition workspace is ready.
            </p>
          </div>

          {/* Safety / Signing Tip Box */}
          <div className="z-10 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4 sm:p-5 max-w-sm shrink-0">
            <div className="flex items-center gap-1.5 text-amber-300 font-bold text-xs uppercase tracking-wider mb-1">
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Safety & Practice Tip</span>
            </div>
            <p className="text-xs text-blue-50 leading-relaxed">
              Keep both hands clearly within camera view with balanced ambient lighting for 98%+ AI recognition accuracy.
            </p>
          </div>
        </div>

        {/* ── 4. Quick Action Cards (5 Cards Grid) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {/* Card 1: Scan Gesture */}
          <Link
            href="/translate"
            className="group p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-blue-500/50 hover:bg-[#13192c] transition-all duration-200 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Crosshair className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-blue-400 transition-colors">
                Scan Gesture
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Run live camera sign recognition
              </p>
            </div>
          </Link>

          {/* Card 2: Upload Image */}
          <Link
            href="/translate"
            className="group p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-emerald-500/50 hover:bg-[#13192c] transition-all duration-200 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">
                Upload Image
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Detect sign from photo file
              </p>
            </div>
          </Link>

          {/* Card 3: Upload Video */}
          <Link
            href="/translate"
            className="group p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-purple-500/50 hover:bg-[#13192c] transition-all duration-200 flex flex-col justify-between"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-purple-400 transition-colors">
                Upload Video
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Analyze recorded sign video
              </p>
            </div>
          </Link>

          {/* Card 4: Manage Profile */}
          <button
            type="button"
            onClick={() => setIsProfileModalOpen(true)}
            className="group p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-amber-500/50 hover:bg-[#13192c] transition-all duration-200 flex flex-col justify-between text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-amber-400 transition-colors">
                Manage Profile
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Update account & details
              </p>
            </div>
          </button>

          {/* Card 5: Vocabulary */}
          <button
            type="button"
            onClick={() => setIsVocabularyModalOpen(true)}
            className="group p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-cyan-500/50 hover:bg-[#13192c] transition-all duration-200 flex flex-col justify-between text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white group-hover:text-cyan-400 transition-colors">
                Sign Vocabulary
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                Explore Khmer & English signs
              </p>
            </div>
          </button>
        </div>

        {/* ── 5. Statistics Section ── */}
        <div className="space-y-3.5 pt-2">
          <h2 className="text-lg font-bold text-white">Statistics</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Stat 1: Signs Recognized */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Signs Recognized</span>
                <Camera className="w-4 h-4 text-blue-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">
                {history.length}
              </div>
              <p className="text-xs text-slate-400">Total signs on record</p>
              <div className="flex items-center gap-3 text-[11px] pt-1">
                <span className="text-emerald-400 font-medium">● {history.length} Approved</span>
                <span className="text-amber-400 font-medium">● 0 Pending</span>
              </div>
            </div>

            {/* Stat 2: Practice Sessions */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Practice Sessions</span>
                <Activity className="w-4 h-4 text-amber-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">
                5
              </div>
              <p className="text-xs text-slate-400">Total sessions completed</p>
              <div className="flex items-center gap-3 text-[11px] pt-1">
                <span className="text-emerald-400 font-medium">● 3 Resolved</span>
                <span className="text-amber-400 font-medium">● 2 Active</span>
              </div>
            </div>

            {/* Stat 3: AI Usage */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>AI Camera Usage</span>
                <Crosshair className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">
                0 <span className="text-sm font-normal text-slate-400">/ 10</span>
              </div>
              <p className="text-xs text-slate-400">Monthly scans used</p>
              <Progress value={0} className="h-1.5 bg-slate-800" />
              <p className="text-[11px] text-slate-400">10 scans remaining</p>
            </div>

            {/* Stat 4: Video Usage */}
            <div className="p-5 rounded-2xl bg-[#0f1422] border border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 font-semibold uppercase tracking-wider">
                <span>Video Usage</span>
                <Video className="w-4 h-4 text-purple-400" />
              </div>
              <div className="text-3xl font-extrabold text-white">
                0 <span className="text-sm font-normal text-slate-400">/ 5</span>
              </div>
              <p className="text-xs text-slate-400">Monthly video scans used</p>
              <Progress value={0} className="h-1.5 bg-slate-800" />
              <p className="text-[11px] text-slate-400">5 scans remaining</p>
            </div>
          </div>
        </div>

        {/* ── 6. Recent Activity Section ── */}
        <div className="space-y-3.5 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent Activity</h2>
            {history.length > 0 && (
              <span className="text-xs text-slate-400">
                {history.length} entries recorded
              </span>
            )}
          </div>

          {history.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0f1422] p-8 text-center text-slate-400 text-sm">
              No recent activity yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-[#0f1422] border border-slate-800/80 hover:border-slate-700 transition-all space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {item.time}
                    </span>
                    <Badge variant="outline" className="text-[10px] uppercase font-bold border-blue-500/30 text-blue-400 bg-blue-500/10">
                      {Math.round(item.confidence * 100)}% match
                    </Badge>
                  </div>
                  <div className="flex items-baseline justify-between">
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
                        className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
                        title="Play audio"
                      >
                        <Volume2 className="w-4 h-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleCopyText(`${item.khmer} (${item.english})`, item.id)}
                        className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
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
      </main>

      {/* ── 7. Vocabulary Library Modal ── */}
      {isVocabularyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-[#0f1422] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <BookOpen className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-bold text-white">Khmer Sign Vocabulary</h3>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsVocabularyModalOpen(false)}
                className="h-8 w-8 rounded-full text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="overflow-y-auto space-y-2.5 pr-1 flex-1">
              {KHMER_ESSENTIAL_SIGNS.map((sign, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
                  <div>
                    <span className="text-base font-bold text-white block">{sign.khmer}</span>
                    <span className="text-xs text-slate-400">{sign.english}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-500/30">
                      {sign.category}
                    </Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => void handleSpeak(sign.khmer, sign.english, "khmer")}
                      className="h-8 w-8 text-slate-400 hover:text-white rounded-lg"
                    >
                      <Volume2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── 8. Profile Modal (Full Interactive Edit & Settings) ── */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-[#0f1422] border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <Avatar className="h-12 w-12 rounded-xl border border-blue-500/30">
                  <AvatarImage src={profileImageUrl} />
                  <AvatarFallback className="bg-blue-600/20 text-blue-400 font-bold">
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
                    className="h-10 rounded-xl bg-slate-900 border-slate-700 text-slate-300 file:bg-blue-600 file:text-white file:rounded-lg file:border-0 file:mr-2 file:px-2"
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
                  <span className="font-semibold text-blue-400">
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
                className="rounded-xl text-xs gap-1.5"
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
                      className="rounded-xl text-xs border-slate-700 text-slate-300"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleSaveProfile()}
                      disabled={isSavingProfile}
                      className="rounded-xl text-xs bg-blue-600 hover:bg-blue-500 text-white gap-1.5"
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
                      className="rounded-xl text-xs border-slate-700 text-slate-300 gap-1.5"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Profile
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsProfileModalOpen(false)}
                      className="rounded-xl text-xs border-slate-700 text-slate-300"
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
