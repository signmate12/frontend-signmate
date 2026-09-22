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
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  const { isReady, isAuthenticated, user, login, logout } = useAuth();
  const { language, t } = useLanguage();

  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(DEFAULT_HISTORY);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Check backend health
  useEffect(() => {
    let mounted = true;
    const checkApi = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/v1/health`, { cache: "no-store" });
        if (mounted) setIsApiHealthy(res.ok);
      } catch {
        if (mounted) setIsApiHealthy(false);
      }
    };
    checkApi();
    return () => {
      mounted = false;
    };
  }, []);

  const roles: string[] = user?.realm_access?.roles ?? [];
  const isAdmin = roles.includes("admin");

  const displayName =
    user?.profile?.name ||
    user?.profile?.preferred_username ||
    user?.profile?.email?.split("@")[0] ||
    (language === "kh" ? "អ្នកប្រើប្រាស់" : "User");

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success(language === "kh" ? "បានចម្លងអត្ថបទ!" : "Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSpeakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("Text-to-speech is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "kh" ? "km-KH" : "en-US";
    utterance.rate = 0.9;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-8 animate-in">
      {/* ── 1. Top Welcome Banner ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card/90 to-primary/5 p-6 sm:p-8 shadow-sm">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <Avatar className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl border-2 border-primary/30 shadow-md">
              <AvatarImage src={`https://api.dicebear.com/7.x/bottts/svg?seed=${displayName}`} />
              <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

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
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl">
                {t.dashboard.welcomeSub}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <Button
              asChild
              size="lg"
              className="rounded-xl bg-primary text-primary-foreground hover:opacity-95 shadow-md shadow-primary/20 transition-all font-semibold gap-2 w-full sm:w-auto"
            >
              <Link href="/translate">
                <Camera className="w-4 h-4" />
                <span>{language === "kh" ? "ចាប់ផ្តើមបកប្រែផ្ទាល់" : "Start Live Camera"}</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </Button>

            {!isAuthenticated && (
              <Button
                onClick={login}
                variant="outline"
                size="lg"
                className="rounded-xl border-border hover:bg-secondary w-full sm:w-auto font-medium"
              >
                {t.nav.signIn}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ── 2. Metric & Performance Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Total Translations */}
        <Card className="bg-card border-border/80 shadow-sm hover:border-primary/40 transition-colors">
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
        <Card className="bg-card border-border/80 shadow-sm hover:border-primary/40 transition-colors">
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
        <Card className="bg-card border-border/80 shadow-sm hover:border-primary/40 transition-colors">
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
        <Card className="bg-card border-border/80 shadow-sm hover:border-primary/40 transition-colors">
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
            className="group relative flex flex-col justify-between p-6 rounded-2xl bg-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200"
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
            className="group relative flex flex-col justify-between p-6 rounded-2xl bg-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200"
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
            className="group relative flex flex-col justify-between p-6 rounded-2xl bg-card border border-border/80 hover:border-primary/50 shadow-sm hover:shadow-md transition-all duration-200"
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
          <Card className="bg-card border-border/80 shadow-sm">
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
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              onClick={() => handleSpeakText(item.khmer)}
                              title="Pronounce sign"
                            >
                              <Volume2 className="w-4 h-4" />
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
          <Card className="bg-card border-border/80 shadow-sm">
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

        {/* Right Column (4 cols): AI Health Diagnostics & Quick Links */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI & Backend Diagnostics Card */}
          <Card className="bg-card border-border/80 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary" />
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
                  <span className="text-emerald-500 font-semibold">Active · WASM</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Hand Tracking</span>
                  <span className="font-medium text-foreground">21 Landmarks / 60 FPS</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Inference Mode</span>
                  <span className="font-medium text-foreground">Client-Side Accelerated</span>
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
    </div>
  );
}
