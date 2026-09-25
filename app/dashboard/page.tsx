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
  Flame,
  BarChart3,
  Cpu,
  Eye,
  User,
  X,
  Mail,
  Key,
  Calendar,
  LogOut,
  BadgeCheck,
  Pencil,
  Save,
  Loader2,
  ImagePlus,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { updateMyProfile } from "@/lib/profile";
import { speakTranslation } from "@/lib/speech";
import { checkHealth, getActiveModel, type ActiveModelInfo } from "@/lib/api";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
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
  {
    khmer: "ជំរាបសួរ",
    english: "Hello / Formal Greeting",
    category: "Greetings",
    categoryKh: "ការសួរសុខទុក្ខ",
    difficulty: "Beginner",
  },
  {
    khmer: "អរគុណ",
    english: "Thank You",
    category: "Courtesy",
    categoryKh: "ការគួរសម",
    difficulty: "Beginner",
  },
  {
    khmer: "សុខសប្បាយ",
    english: "How are you?",
    category: "Conversation",
    categoryKh: "ការសន្ទនា",
    difficulty: "Intermediate",
  },
  {
    khmer: "សុំទោស",
    english: "Excuse me / Sorry",
    category: "Courtesy",
    categoryKh: "ការគួរសម",
    difficulty: "Beginner",
  },
  {
    khmer: "ស្រឡាញ់",
    english: "Love",
    category: "Emotion",
    categoryKh: "អារម្មណ៍",
    difficulty: "Intermediate",
  },
  {
    khmer: "ជួយខ្ញុំ",
    english: "Help me",
    category: "Emergency",
    categoryKh: "គ្រាអាសន្ន",
    difficulty: "Essential",
  },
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

  // Check URL query parameters or hash to automatically open Profile view
  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get("view") === "profile" || window.location.hash === "#profile") {
        setIsProfileModalOpen(true);
      }
    }
  }, []);

  // Check backend health & active AI model info via API endpoints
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
          // Model info is optional diagnostic metadata
        }
      }
    };
    void loadDiagnostics();
    return () => {
      mounted = false;
    };
  }, [token]);

  // Keyboard shortcut (ESC) to close profile modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsProfileModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const roles: string[] = profile?.roles ?? user?.realm_access?.roles ?? [];
  const isAdmin = roles.includes("admin");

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
  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(language === "kh" ? "បានចម្លង!" : "Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeakText = async (
    text: string,
    english: string,
    mode: "khmer" | "english" | "both" = language === "kh" ? "khmer" : "english"
  ) => {
    await speakTranslation({
      text,
      english,
      langMode: mode,
      onKhmerUnavailable: () =>
        toast.info(
          language === "kh"
            ? "រកមិនឃើញសម្លេងខ្មែរ។ កំពុងអានអត្ថន័យជាភាសាអង់គ្លេស។"
            : "A Khmer voice is unavailable, so the English meaning will be spoken."
        ),
      onError: (message) =>
        toast.error(
          language === "kh"
            ? "មិនអាចចាក់សម្លេងបានទេ។ សូមពិនិត្យសម្លេងរបស់ឧបករណ៍។"
            : message
        ),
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
    setSelectedProfileImage(undefined);
    setProfileImagePreview(undefined);
    setProfileFormError(null);
    setIsEditingProfile(false);
  };

  const handleProfileImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    const maxImageBytes = 5 * 1024 * 1024;
    if (!allowedTypes.includes(file.type)) {
      setProfileFormError(language === "kh" ? "សូមជ្រើសរើសរូបភាព JPG, PNG ឬ WEBP។" : "Choose a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }
    if (file.size > maxImageBytes) {
      setProfileFormError(language === "kh" ? "រូបភាពត្រូវមានទំហំតិចជាង ៥MB។" : "Profile images must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }

    setProfileFormError(null);
    setSelectedProfileImage(file);
    setProfileImagePreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async () => {
    const nextName = draftDisplayName.trim();
    if (!nextName) {
      setProfileFormError(language === "kh" ? "សូមបញ្ចូលឈ្មោះរបស់អ្នក។" : "Enter a display name.");
      return;
    }
    if (nextName.length > 120) {
      setProfileFormError(language === "kh" ? "ឈ្មោះត្រូវមានប្រវែងមិនលើស ១២០ តួអក្សរ។" : "Display names must be 120 characters or fewer.");
      return;
    }
    if (!token) {
      setProfileFormError(language === "kh" ? "សូមចូលគណនីម្តងទៀត។" : "Please sign in again before saving your profile.");
      return;
    }

    setIsSavingProfile(true);
    setProfileFormError(null);
    try {
      const updated = await updateMyProfile(apiUrl, token, nextName, selectedProfileImage);
      await refreshProfile(updated);
      setIsEditingProfile(false);
      setSelectedProfileImage(undefined);
      setProfileImagePreview(undefined);
      toast.success(language === "kh" ? "បានរក្សាទុកព័ត៌មានប្រវត្តិរូប។" : "Profile updated successfully.");
    } catch (error) {
      setProfileFormError(error instanceof Error ? error.message : (language === "kh" ? "មិនអាចរក្សាទុកព័ត៌មានបានទេ។" : "Unable to save your profile."));
    } finally {
      setIsSavingProfile(false);
    }
  };

  // ── Authentication Gate (Guests cannot view or click dashboard content) ──
  if (!isReady) {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin mb-3" />
        <p className="text-xs text-muted-foreground">{t.dashboard.sessionStatus}…</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center animate-in fade-in zoom-in-95 duration-200">
          <Card className="border-border/80 bg-card/90 shadow-2xl rounded-3xl p-8 backdrop-blur-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

            <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-6 shadow-sm border border-primary/20">
              <Shield className="w-8 h-8" />
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-foreground mb-2">
              {t.dashboard.authRequiredTitle}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6">
              {t.dashboard.authRequiredDesc}
            </p>

            <div className="rounded-2xl bg-secondary/40 border border-border/60 p-4 mb-6 text-left space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-foreground font-medium">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>{language === "kh" ? "ប្រវត្តិនៃការសន្ទនាផ្ទាល់ខ្លួន" : "Personal conversation history"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-foreground font-medium">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>{language === "kh" ? "វាក្យសព្ទសញ្ញាដែលបានរក្សាទុក" : "Saved Cambodian sign vocabulary"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-foreground font-medium">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                <span>{language === "kh" ? "ព័ត៌មានគណនី និងប្រវត្តិរូបផ្ទាល់ខ្លួន" : "Account identity & verified profile"}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => login()}
                size="lg"
                className="flex-1 h-12 rounded-xl bg-primary text-primary-foreground font-semibold shadow-md shadow-primary/20 hover:opacity-95"
              >
                <Key className="w-4 h-4 mr-2" />
                <span>{t.nav.signIn}</span>
              </Button>
              <Button
                onClick={() => register()}
                variant="outline"
                size="lg"
                className="flex-1 h-12 rounded-xl border-primary/40 text-primary hover:bg-primary/10 font-semibold"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                <span>{t.nav.signUp}</span>
              </Button>
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="w-full mt-3 text-xs text-muted-foreground hover:text-foreground"
            >
              <Link href="/">
                {t.dashboard.returnHome}
              </Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 animate-in">
      {/* ── 1. Top Welcome & Identity Banner ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 glass-card bg-gradient-to-br from-card/80 via-card/60 to-primary/5 p-6 sm:p-8 shadow-md bento-glow">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Interactive User Avatar (Clicking opens Profile) */}
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              className="relative group focus:outline-none focus:ring-2 focus:ring-primary rounded-2xl transition-transform hover:scale-105"
              title={language === "kh" ? "ចុចដើម្បីមើលព័ត៌មានគណនី" : "Click to view full profile"}
            >
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 border-primary/30 shadow-md group-hover:border-primary transition-all">
                <AvatarImage src={profileImageUrl} />
                <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                  {displayName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-1 -right-1 p-1 bg-primary text-primary-foreground rounded-full shadow-md text-[10px] group-hover:scale-110 transition-transform">
                <User className="w-3 h-3" />
              </div>
            </button>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-primary/15 text-primary border border-primary/20">
                  <Sparkles className="w-3 h-3" />
                  {t.dashboard.badge}
                </span>

                {isAdmin && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-500 border border-amber-500/20">
                    <Shield className="w-3 h-3" />
                    Admin
                  </span>
                )}

                {isAuthenticated && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                      isEmailVerified
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                        : "bg-amber-500/10 text-amber-500 border-amber-500/20"
                    }`}
                  >
                    <BadgeCheck className="w-3 h-3" />
                    {isEmailVerified ? t.dashboard.verified : t.dashboard.unverified}
                  </span>
                )}

                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                    isApiHealthy === true
                      ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                      : isApiHealthy === false
                      ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
                      : "bg-muted/50 text-muted-foreground border-border"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isApiHealthy === true
                        ? "bg-emerald-500 animate-pulse"
                        : isApiHealthy === false
                        ? "bg-rose-500"
                        : "bg-muted-foreground"
                    }`}
                  />
                  {isApiHealthy === true
                    ? language === "kh"
                      ? "API ដំណើរការ"
                      : "API Online"
                    : isApiHealthy === false
                    ? language === "kh"
                      ? "API ដាច់"
                      : "API Offline"
                    : language === "kh"
                    ? "កំពុងត្រួតពិនិត្យ"
                    : "Connecting…"}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
                {t.dashboard.welcome}, {displayName} 👋
              </h1>

              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground">
                <span className="font-medium text-foreground">@{username}</span>
                <span>·</span>
                <span>{email}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Direct Profile View Button */}
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setIsProfileModalOpen(true)}
              className="rounded-xl border-border bg-card/70 hover:bg-secondary/80 font-medium gap-2 w-full sm:w-auto shadow-sm"
            >
              <User className="w-4 h-4 text-primary" />
              <span>{t.dashboard.profileTitle}</span>
            </Button>

            <Button
              asChild
              size="lg"
              className="rounded-xl bg-primary text-primary-foreground hover:opacity-95 shadow-md shadow-primary/20 transition-all font-semibold gap-2 w-full sm:w-auto"
            >
              <Link href="/translate">
                <Camera className="w-4 h-4" />
                <span>{language === "kh" ? "ចាប់ផ្តើមបកប្រែ" : "Start Translating"}</span>
                <ArrowRight className="w-4 h-4 ml-0.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Metric & Performance Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Translations */}
        <Card className="glass-card border-border/80 shadow-sm hover:border-primary/50 transition-colors bento-glow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t.dashboard.totalTranslations}
              </p>
              <p className="text-3xl font-extrabold text-foreground">128</p>
              <p className="text-xs text-emerald-500 font-medium flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+18% {language === "kh" ? "សប្តាហ៍នេះ" : "this week"}</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <Activity className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Calibrated Confidence */}
        <Card className="glass-card border-border/80 shadow-sm hover:border-primary/50 transition-colors bento-glow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t.dashboard.avgConfidence}
              </p>
              <p className="text-3xl font-extrabold text-foreground">94.8%</p>
              <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                <span>{language === "kh" ? "កម្រិតខ្ពស់" : "High Confidence"}</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <Zap className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Active Vocabulary */}
        <Card className="glass-card border-border/80 shadow-sm hover:border-primary/50 transition-colors bento-glow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t.dashboard.savedSigns}
              </p>
              <p className="text-3xl font-extrabold text-foreground">24</p>
              <p className="text-xs text-muted-foreground font-medium flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
                <span>{language === "kh" ? "កាយវិការគាំទ្រ" : "Supported Gestures"}</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
              <Award className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>

        {/* Practice Streak */}
        <Card className="glass-card border-border/80 shadow-sm hover:border-primary/50 transition-colors bento-glow">
          <CardContent className="p-5 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                {t.dashboard.streakDays}
              </p>
              <p className="text-3xl font-extrabold text-foreground">5 {language === "kh" ? "ថ្ងៃ" : "Days"}</p>
              <p className="text-xs text-orange-500 font-medium flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "សកម្មភាពទៀងទាត់" : "Daily streak active"}</span>
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-500">
              <Flame className="w-6 h-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 3. Quick Action Hub (Mode Launchers) ── */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {t.dashboard.quickActionsTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t.dashboard.quickActionsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Action 1: Camera */}
          <Link
            href="/translate"
            className="group relative flex flex-col justify-between p-6 rounded-2xl glass-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200 bento-glow"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                    {t.dashboard.liveCameraTitle}
                  </h3>
                  <Badge variant="secondary" className="text-[10px] px-2 py-0">
                    {language === "kh" ? "ផ្ទាល់" : "Live"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t.dashboard.liveCameraDesc}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary group-hover:translate-x-1 transition-transform">
              <span>{t.dashboard.startNow}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          {/* Action 2: Image */}
          <Link
            href="/translate"
            className="group relative flex flex-col justify-between p-6 rounded-2xl glass-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200 bento-glow"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <ImageIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                    {t.dashboard.imageTranslateTitle}
                  </h3>
                  <Badge variant="outline" className="text-[10px] px-2 py-0 border-border">
                    {language === "kh" ? "រូបភាព" : "Photos"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t.dashboard.imageTranslateDesc}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary group-hover:translate-x-1 transition-transform">
              <span>{t.dashboard.startNow}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Link>

          {/* Action 3: Video */}
          <Link
            href="/translate"
            className="group relative flex flex-col justify-between p-6 rounded-2xl glass-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200 bento-glow"
          >
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-primary/15 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Video className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">
                    {t.dashboard.videoTranslateTitle}
                  </h3>
                  <Badge variant="outline" className="text-[10px] px-2 py-0 border-border">
                    {language === "kh" ? "វីដេអូ" : "Continuous"}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t.dashboard.videoTranslateDesc}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 text-sm font-semibold text-primary group-hover:translate-x-1 transition-transform">
              <span>{t.dashboard.startNow}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </Link>
        </div>
      </div>

      {/* ── 4. Main Two-Column Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column (8 cols): Recent History & Quick Reference */}
        <div className="lg:col-span-8 space-y-8">
          {/* Recent Translation Feed */}
          <Card className="glass-card border-border/80 shadow-sm bento-glow">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div>
                <CardTitle className="text-lg font-bold text-foreground">
                  {t.dashboard.recentHistoryTitle}
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  {t.dashboard.recentHistorySub}
                </CardDescription>
              </div>
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-xs text-primary hover:text-primary hover:bg-primary/10"
              >
                <Link href="/translate" className="flex items-center gap-1">
                  <span>{language === "kh" ? "បកប្រែថ្មី" : "New Session"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </CardHeader>

            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-t border-border">
                  <thead>
                    <tr className="bg-muted/30 text-muted-foreground text-xs uppercase tracking-wider font-semibold border-b border-border">
                      <th className="py-3 px-4">{t.dashboard.colSign}</th>
                      <th className="py-3 px-4">{t.dashboard.colMeaning}</th>
                      <th className="py-3 px-4">{t.dashboard.colConfidence}</th>
                      <th className="py-3 px-4">{t.dashboard.colMode}</th>
                      <th className="py-3 px-4 text-right">{t.dashboard.colAction}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {history.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-base text-foreground">
                          {item.khmer}
                        </td>
                        <td className="py-3.5 px-4 text-muted-foreground font-medium">
                          {item.english}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant="secondary"
                            className={`text-xs font-semibold ${
                              item.confidence >= 0.9
                                ? "bg-emerald-500/15 text-emerald-500 border-emerald-500/20"
                                : "bg-amber-500/15 text-amber-500 border-amber-500/20"
                            }`}
                          >
                            {(item.confidence * 100).toFixed(0)}%
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground capitalize">
                            {item.mode === "camera" && <Camera className="w-3.5 h-3.5 text-primary" />}
                            {item.mode === "image" && <ImageIcon className="w-3.5 h-3.5 text-primary" />}
                            {item.mode === "video" && <Video className="w-3.5 h-3.5 text-primary" />}
                            {item.mode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-1.5 text-xs gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                              onClick={() => void handleSpeakText(item.khmer, item.english, "khmer")}
                              title="Pronounce in Khmer"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                              <span className="text-[10px] font-semibold">ខ្មែរ</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-1.5 text-xs gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                              onClick={() => void handleSpeakText(item.khmer, item.english, "english")}
                              title="Pronounce in English"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-primary" />
                              <span className="text-[10px] font-semibold">EN</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              onClick={() => handleCopyText(item.khmer, item.id)}
                              title="Copy Khmer text"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-4 h-4 text-emerald-500" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Everyday Khmer Signs Quick Reference */}
          <Card className="glass-card border-border/80 shadow-sm bento-glow">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-bold text-foreground">
                {t.dashboard.quickReferenceTitle}
              </CardTitle>
              <CardDescription className="text-xs sm:text-sm">
                {t.dashboard.quickReferenceSub}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {KHMER_ESSENTIAL_SIGNS.map((sign, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-border/70 bg-card/60 hover:bg-secondary/40 transition-colors flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-primary">
                          {language === "kh" ? sign.categoryKh : sign.category}
                        </span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                          {sign.difficulty}
                        </Badge>
                      </div>
                      <h4 className="text-xl font-extrabold text-foreground">{sign.khmer}</h4>
                      <p className="text-xs text-muted-foreground">{sign.english}</p>
                    </div>

                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="w-full text-xs font-medium rounded-lg h-8 border-border hover:bg-primary hover:text-primary-foreground transition-colors"
                    >
                      <Link href="/translate">
                        <Camera className="w-3.5 h-3.5 mr-1.5" />
                        {t.dashboard.practiceSign}
                      </Link>
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column (4 cols): Account Card, AI Diagnostics & Quick Links */}
        <div className="lg:col-span-4 space-y-6">
          {/* ── Prominent Profile & Account Card on Dashboard ── */}
          <Card className="glass-card border-border/80 shadow-sm overflow-hidden bento-glow">
            <CardHeader className="pb-3 border-b border-border/50 bg-secondary/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-primary" />
                  <CardTitle className="text-base font-bold text-foreground">
                    {t.dashboard.profileTitle}
                  </CardTitle>
                </div>
                <Badge variant="outline" className="text-[11px] text-emerald-500 border-emerald-500/30">
                  {t.dashboard.accountActive}
                </Badge>
              </div>
              <CardDescription className="text-xs">
                {t.dashboard.profileSubtitle}
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
              {/* Avatar & Summary */}
              <div className="flex items-center gap-3.5">
                <Avatar className="h-12 w-12 rounded-xl border border-primary/30">
                  <AvatarImage src={profileImageUrl} />
                  <AvatarFallback className="text-sm font-bold bg-primary/10 text-primary">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-foreground truncate">{displayName}</h4>
                  <p className="text-xs text-muted-foreground truncate">@{username}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{email}</p>
                </div>
              </div>

              {/* Account Metadata Fields */}
              <div className="rounded-xl bg-secondary/30 border border-border/60 p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.dashboard.email}</span>
                  <span className="inline-flex items-center gap-1 font-medium">
                    {isEmailVerified ? (
                      <span className="text-emerald-500 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {t.dashboard.verified}
                      </span>
                    ) : (
                      <span className="text-amber-500">{t.dashboard.unverified}</span>
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t.dashboard.roles}</span>
                  <div className="flex flex-wrap gap-1 justify-end max-w-[65%]">
                    {roles.length > 0 ? (
                      roles.slice(0, 3).map((r) => (
                        <Badge key={r} variant="secondary" className="text-[10px] px-1.5 py-0">
                          {r}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-muted-foreground">Standard User</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-border/40">
                  <span className="text-muted-foreground">{t.dashboard.userId}</span>
                  <div className="flex items-center gap-1">
                    <code className="text-[10px] font-mono text-muted-foreground">
                      {userId.slice(0, 8)}...
                    </code>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 text-muted-foreground hover:text-foreground"
                      onClick={() => handleCopyText(userId, "user-id-short")}
                      title="Copy User UUID"
                    >
                      {copiedId === "user-id-short" ? (
                        <Check className="w-3 h-3 text-emerald-500" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsProfileModalOpen(true)}
                className="w-full text-xs font-semibold rounded-xl border-primary/30 text-primary hover:bg-primary/10"
              >
                <User className="w-3.5 h-3.5 mr-1.5" />
                {t.dashboard.viewProfile}
              </Button>
            </CardContent>
          </Card>

          {/* Communication & System Status Card */}
          <Card className="glass-card border-border/80 shadow-sm bento-glow">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <CardTitle className="text-base font-bold text-foreground">
                  {t.dashboard.systemStatusTitle}
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                {t.dashboard.systemStatusSub}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4 pt-1">
              <div className="p-3 rounded-xl bg-muted/30 border border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">{t.dashboard.backendApi}</span>
                  <span
                    className={`font-semibold ${
                      isApiHealthy === true
                        ? "text-emerald-500"
                        : isApiHealthy === false
                        ? "text-rose-500"
                        : "text-muted-foreground"
                    }`}
                  >
                    {isApiHealthy === true
                      ? "Healthy · 200 OK"
                      : isApiHealthy === false
                      ? "Unreachable"
                      : "Connecting…"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Endpoint</span>
                  <code className="text-[11px] px-1.5 py-0.5 rounded bg-muted">
                    {apiUrl}
                  </code>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">{t.dashboard.modelEngine}</span>
                  <span className="text-emerald-500 font-semibold">
                    {activeModel ? `${activeModel.model_version} · Active` : "Active · WASM"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{language === "kh" ? "កាយវិការដែលស្គាល់" : "Recognized Vocabulary"}</span>
                  <span className="font-medium text-foreground">
                    {activeModel?.num_classes ? `${activeModel.num_classes} signs` : "21 Landmarks / 60 FPS"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Inference Mode</span>
                  <span className="font-medium text-foreground">
                    {activeModel?.frame_window ? `${activeModel.frame_window}-frame temporal window` : "Client-Side Accelerated"}
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-muted/30 border border-border/60 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">Security & Identity</span>
                  <span className="text-primary font-semibold">Keycloak 26.2</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Privacy</span>
                  <span className="text-foreground font-medium">No video leaves device</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Goal Card */}
          <Card className="bg-gradient-to-br from-primary/10 via-card to-card border-border/80 shadow-sm">
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold text-foreground">
                    {language === "kh" ? "គោលដៅអនុវត្តប្រចាំថ្ងៃ" : "Daily Practice Goal"}
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    {language === "kh" ? "បកប្រែ ៥ សញ្ញាក្នុងមួយថ្ងៃ" : "Translate 5 signs daily"}
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-primary/20 text-primary">
                  <Flame className="w-5 h-5" />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-muted-foreground">{language === "kh" ? "ដំណើរការ" : "Progress"}</span>
                  <span className="text-primary font-bold">4 / 5</span>
                </div>
                <Progress value={80} className="h-2" />
              </div>

              <p className="text-[11px] text-muted-foreground">
                {language === "kh"
                  ? "នៅសល់តែ ១ សញ្ញាទៀតប៉ុណ្ណោះ ដើម្បីបញ្ចប់គោលដៅថ្ងៃនេះ!"
                  : "Only 1 more sign left to complete today's goal!"}
              </p>
            </CardContent>
          </Card>

          {/* Admin Jump Card (Conditional) */}
          {isAdmin && (
            <Card className="bg-card border-amber-500/30 shadow-sm">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-500">
                  <Shield className="w-5 h-5" />
                  <h4 className="text-sm font-bold text-foreground">
                    {t.dashboard.adminJumpTitle}
                  </h4>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.dashboard.adminJumpDesc}
                </p>
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="w-full text-xs font-semibold rounded-xl border-amber-500/40 text-amber-500 hover:bg-amber-500/10 hover:text-amber-400"
                >
                  <Link href="/admin" className="flex items-center justify-center gap-1.5">
                    <span>{t.dashboard.goToAdmin}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ── 5. Detailed Interactive Profile Modal (Appears when clicking Profile) ── */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-md animate-in fade-in-50 duration-200">
          <div
            className="fixed inset-0"
            onClick={() => setIsProfileModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 rounded-2xl border-2 border-primary/40 shadow-md">
                  <AvatarImage src={profileImageUrl} />
                  <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-xl font-bold text-foreground">{displayName}</h3>
                    {isAdmin && (
                      <Badge className="bg-amber-500/15 text-amber-500 border border-amber-500/20 text-[10px]">
                        Admin
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">@{username}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{email}</p>
                </div>
              </div>

              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setIsProfileModalOpen(false)}
                className="rounded-full h-8 w-8 text-muted-foreground hover:text-foreground"
                title="Close"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {profileLoading && !profile ? (
              <div className="rounded-xl border border-border/60 bg-secondary/20 p-5 text-sm text-muted-foreground flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {language === "kh" ? "កំពុងផ្ទុកព័ត៌មានប្រវត្តិរូប…" : "Loading profile…"}
              </div>
            ) : isEditingProfile ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="profile-display-name" className="text-xs font-medium text-muted-foreground">{t.dashboard.fullName}</label>
                  <Input id="profile-display-name" value={draftDisplayName} onChange={(event) => setDraftDisplayName(event.target.value)} maxLength={120} autoFocus disabled={isSavingProfile} className="h-10 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="profile-image" className="text-xs font-medium text-muted-foreground">{language === "kh" ? "រូបភាពប្រវត្តិរូប" : "Profile image"}</label>
                  <Input id="profile-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleProfileImageChange} disabled={isSavingProfile} className="h-11 rounded-xl file:mr-3 file:rounded-lg file:bg-primary/10 file:px-3 file:py-1.5 file:font-medium file:text-primary" />
                  <p className="text-[11px] text-muted-foreground">{language === "kh" ? "JPG, PNG ឬ WEBP · តិចជាង ៥MB" : "JPG, PNG, or WEBP · smaller than 5 MB"}</p>
                </div>
                {(profileImagePreview || profile?.imageUrl) && (
                  <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-secondary/20 p-3">
                    <Avatar className="h-14 w-14 rounded-xl border border-primary/30">
                      <AvatarImage src={profileImagePreview || profile?.imageUrl || undefined} />
                      <AvatarFallback>{displayName.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <ImagePlus className="h-4 w-4 text-primary" />
                      {language === "kh" ? "ការមើលជាមុនរូបភាព" : "Image preview"}
                    </div>
                  </div>
                )}
                {(profileFormError || profileError) && <p role="alert" className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-500">{profileFormError || profileError}</p>}
              </div>
            ) : (
              <div className="space-y-3">
                {profileError && <p role="status" className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-600">{language === "kh" ? "មិនអាចផ្ទុកព័ត៌មានថ្មីបានទេ។ កំពុងបង្ហាញព័ត៌មានពីសម័យប្រជុំ។" : "Could not load the latest profile. Showing session information instead."}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-secondary/30 p-3 border border-border/60">
                    <span className="text-[11px] font-medium text-muted-foreground block">{t.dashboard.fullName}</span>
                    <p className="text-sm font-semibold text-foreground mt-0.5">{displayName}</p>
                  </div>
                  <div className="rounded-xl bg-secondary/30 p-3 border border-border/60">
                    <span className="text-[11px] font-medium text-muted-foreground block">{t.dashboard.username}</span>
                    <p className="text-sm font-semibold text-foreground mt-0.5">{username}</p>
                  </div>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3.5 border border-border/60 space-y-1">
                  <span className="text-[11px] font-medium text-muted-foreground block">{t.dashboard.email}</span>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-foreground break-all">{email}</span>
                    <span className={isEmailVerified ? "inline-flex items-center gap-1 text-xs font-semibold text-emerald-500" : "inline-flex items-center gap-1 text-xs font-semibold text-amber-500"}>
                      {isEmailVerified ? <><CheckCircle2 className="w-3.5 h-3.5" />{t.dashboard.verified}</> : t.dashboard.unverified}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3.5 border border-border/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-muted-foreground">{t.dashboard.userId}</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => handleCopyText(userId, "modal-uuid")} className="h-6 px-2 text-[11px] text-primary hover:text-primary hover:bg-primary/10 gap-1">
                      {copiedId === "modal-uuid" ? <><Check className="w-3 h-3 text-emerald-500" /><span>{language === "kh" ? "បានចម្លង" : "Copied"}</span></> : <><Copy className="w-3 h-3" /><span>{language === "kh" ? "ចម្លង" : "Copy"}</span></>}
                    </Button>
                  </div>
                  <p className="text-xs font-mono text-foreground break-all bg-background/50 p-2 rounded-lg border border-border/40">{userId}</p>
                </div>
                <div className="rounded-xl bg-secondary/30 p-3.5 border border-border/60 space-y-2">
                  <span className="text-[11px] font-medium text-muted-foreground block">{t.dashboard.roles}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {roles.length > 0 ? roles.map((role) => <Badge key={role} variant="outline" className="text-xs px-2.5 py-0.5 border-border bg-card font-medium">{role}</Badge>) : <span className="text-xs text-muted-foreground">Standard User</span>}
                  </div>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60">
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Button asChild variant="outline" size="sm" className="rounded-xl text-xs">
                    <Link href="/admin"><Shield className="w-3.5 h-3.5 mr-1.5 text-amber-500" /><span>{t.dashboard.goToAdmin}</span></Link>
                  </Button>
                )}
              </div>
              <div className="flex items-center gap-2">
                {isAuthenticated && !isEditingProfile && (
                  <Button type="button" variant="outline" size="sm" onClick={beginProfileEdit} className="rounded-xl text-xs gap-1.5">
                    <Pencil className="w-3.5 h-3.5" />{language === "kh" ? "កែព័ត៌មាន" : "Edit profile"}
                  </Button>
                )}
                {isEditingProfile ? (
                  <>
                    <Button type="button" variant="outline" size="sm" onClick={cancelProfileEdit} disabled={isSavingProfile} className="rounded-xl text-xs">{language === "kh" ? "បោះបង់" : "Cancel"}</Button>
                    <Button type="button" size="sm" onClick={() => void handleSaveProfile()} disabled={isSavingProfile} className="rounded-xl text-xs gap-1.5">
                      {isSavingProfile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      {isSavingProfile ? (language === "kh" ? "កំពុងរក្សាទុក…" : "Saving…") : (language === "kh" ? "រក្សាទុក" : "Save")}
                    </Button>
                  </>
                ) : (
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsProfileModalOpen(false)} className="rounded-xl text-xs">{t.dashboard.closeProfile}</Button>
                )}
                {isAuthenticated ? (
                  <Button type="button" variant="destructive" size="sm" onClick={() => logout()} className="rounded-xl text-xs gap-1.5"><LogOut className="w-3.5 h-3.5" /><span>{t.nav.signOut}</span></Button>
                ) : (
                  <Button type="button" size="sm" onClick={() => login()} className="rounded-xl text-xs bg-primary text-primary-foreground gap-1.5">{t.nav.signIn}</Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
