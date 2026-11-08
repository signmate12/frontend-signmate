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
  Play,
  SkipBack,
  SkipForward,
  Repeat,
  Film,
  Plus,
  Bookmark,
  BookmarkCheck,
  Star,
  Flag,
  Download,
  Maximize,
  Minimize,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/app/auth-provider";
import { ProfileApiError, updateMyProfile } from "@/lib/profile";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import {
  checkHealth,
  getActiveModel,
  predictMediaFile,
  predictSentenceVideo,
  getSignPhrases,
  getSignClipUrl,
  renderSignPhrase,
  getPredictionHistory,
  savePredictionHistory,
  deletePredictionHistory,
  reloadActiveModel,
  listFavorites,
  addFavorite,
  removeFavorite,
  getUserPreferences,
  updateUserPreferences,
  type ActiveModelInfo,
  type Prediction,
  type MediaPredictionResult,
  type SentencePredictionResult,
  type SignPhraseOption,
  type SignRenderResult,
  type FavoriteSignItem,
} from "@/lib/api";
import { PredictionEventGate } from "@/lib/recognition";
import {
  buildEnglishSentence,
  buildKhmerSentence,
  coalesceTokens,
  deduplicateConsecutiveWords,
  exportSentenceToSrt,
  exportSessionTranscript,
  CADT20_SAMPLE_PRESETS,
} from "@/lib/grammar";
import { CameraPredictor } from "@/components/camera-predictor";
import { VolumetricHologramHand } from "@/components/volumetric-hologram-hand";
import { AuthRequiredSplitCard } from "@/components/auth-required-split-card";
import { useLanguage } from "@/components/language-provider";
import { useTheme } from "@/components/theme-provider";
import { DatasetResearchWorkspace } from "@/components/dataset-research-workspace";
import { DatasetAdminReviews } from "@/components/dataset-admin-reviews";
import { AdminPortalSuite } from "@/components/admin-portal-suite";
import { RoleCapabilitiesModal } from "@/components/role-capabilities-modal";
import { UserProfileModal } from "@/components/user-profile-modal";
import { AdminUploadSignModal } from "@/components/admin-upload-sign-modal";
import { PredictionFeedbackModal } from "@/components/prediction-feedback-modal";
import { SignPracticeQuizModal } from "@/components/sign-practice-quiz-modal";
import { MeetingExtensionModal } from "@/components/meeting-extension-modal";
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
    key: "help",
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
    key: "love",
    khmer: "ស្រឡាញ់",
    english: "Love / Care",
    phonetic: "Srolanh",
    categoryKh: "អារម្មណ៍",
    categoryEn: "Emotion",
    categoryKey: "courtesy",
    confidence: 0.97,
    difficulty: "Beginner",
    descKh: "លាតមេដៃ ចង្អុលដៃ និងកូនដៃ បង្ហាញក្តីស្រឡាញ់",
    descEn: "Thumb, index, and pinky extended in the universal I-Love-You handshape.",
  },
  {
    key: "sorry",
    khmer: "សុំទោស",
    english: "Excuse me / Sorry",
    phonetic: "Som toh",
    categoryKh: "ការគួរសម",
    categoryEn: "Courtesy",
    categoryKey: "courtesy",
    confidence: 0.95,
    difficulty: "Beginner",
    descKh: "កណ្តាប់ដៃត្រដុសជារង្វង់តូចលើដើមទ្រូងដោយសុភាព",
    descEn: "Closed S-hand rubbing gently in a small circular motion.",
  },
  {
    key: "water",
    khmer: "ទឹក",
    english: "Water",
    phonetic: "Tuek",
    categoryKh: "ជីវិតប្រចាំថ្ងៃ",
    categoryEn: "Daily Life",
    categoryKey: "conversation",
    confidence: 0.95,
    difficulty: "Beginner",
    descKh: "ម្រាមដៃបី (W handshape) ប៉ះចង្កាពីរដង",
    descEn: "Three fingers extended (W-handshape) tapping twice near the chin.",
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

type DashboardTab = "dashboard" | "detection" | "media" | "text-to-sign" | "vocabulary" | "researcher" | "admin";

export default function DashboardPage() {
  const { isReady, isAuthenticated, user, profile, refreshProfile, handleSessionExpired, login, logout, token } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { theme, toggleTheme, setTheme } = useTheme();

  const [activeNavTab, setActiveNavTab] = useState<DashboardTab>("dashboard");
  const [selectedSampleIndex, setSelectedSampleIndex] = useState(0);
  const [sampleCategoryFilter, setSampleCategoryFilter] = useState<string>("all");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  // Close mobile sidebar on ESC key or navigation, with body scroll-lock
  useEffect(() => {
    if (!isMobileSidebarOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileSidebarOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileSidebarOpen]);

  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);
  const [activeModel, setActiveModel] = useState<ActiveModelInfo | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Profile modal state
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [organization, setOrganization] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en-US");

  // User Favorites state
  const [favoriteSigns, setFavoriteSigns] = useState<FavoriteSignItem[]>([]);
  const [isFavoritesLoading, setIsFavoritesLoading] = useState(false);

  // Prediction Feedback Modal state
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [isPracticeQuizOpen, setIsPracticeQuizOpen] = useState(false);
  const [isMeetingExtensionOpen, setIsMeetingExtensionOpen] = useState(false);
  const [feedbackMeta, setFeedbackMeta] = useState<{
    predictedLabel: string;
    khmerLabel?: string;
    confidence?: number;
    modelVersion?: string;
    inputMode?: string;
  }>({
    predictedLabel: "",
  });

  const openFeedbackModal = (meta: {
    predictedLabel: string;
    khmerLabel?: string;
    confidence?: number;
    modelVersion?: string;
    inputMode?: string;
  }) => {
    setFeedbackMeta(meta);
    setFeedbackModalOpen(true);
  };

  // In-Dashboard Detection Lab state
  const [labPrediction, setLabPrediction] = useState<Prediction | null>(null);
  const [labStatus, setLabStatus] = useState<string>("Ready");
  const [cameraHasHand, setCameraHasHand] = useState(false);
  const cameraHasHandRef = useRef(false);
  const [detectionInputTab, setDetectionInputTab] = useState<"camera" | "image" | "video">("camera");
  const detectionInputTabRef = useRef<"camera" | "image" | "video">("camera");
  detectionInputTabRef.current = detectionInputTab;
  const [labSentence, setLabSentence] = useState<Prediction[]>([]);
  const [sentenceDisplayMode, setSentenceDisplayMode] = useState<"smoothed" | "raw">("smoothed");
  const [isSavingSentence, setIsSavingSentence] = useState(false);
  const [targetPracticeSign, setTargetPracticeSign] = useState<string>("ជំរាបសួរ");
  const [hasMatchedTarget, setHasMatchedTarget] = useState(false);
  const [labCopied, setLabCopied] = useState(false);
  const [isLabUploading, setIsLabUploading] = useState(false);
  const [labUploadStatus, setLabUploadStatus] = useState("");
  const labImageInputRef = useRef<HTMLInputElement>(null);
  const labVideoInputRef = useRef<HTMLInputElement>(null);
  const [labImagePreviewUrl, setLabImagePreviewUrl] = useState<string | null>(null);
  const [labVideoPreviewUrl, setLabVideoPreviewUrl] = useState<string | null>(null);
  const [isDetectionStudioFullscreen, setIsDetectionStudioFullscreen] = useState(false);
  const detectionStudioRef = useRef<HTMLDivElement>(null);
  const eventGateRef = useRef(new PredictionEventGate());
  const labIdleResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveSentenceVotesRef = useRef<{
    recent: Prediction[];
    lastPredictionAt: number;
    lastEmittedText: string | null;
  }>({ recent: [], lastPredictionAt: 0, lastEmittedText: null });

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
  const [selectedPhraseMeta, setSelectedPhraseMeta] = useState<{ textKh: string; textEn: string } | null>(null);
  const [vocabVideoBlobUrl, setVocabVideoBlobUrl] = useState<string | null>(null);
  const [isVocabVideoLoading, setIsVocabVideoLoading] = useState(false);
  const [vocabVideoError, setVocabVideoError] = useState<string | null>(null);

  // In-Dashboard Text to Sign state
  const [textToSignInput, setTextToSignInput] = useState("");
  const [isRenderingSign, setIsRenderingSign] = useState(false);
  const [renderedSignResult, setRenderedSignResult] = useState<SignRenderResult | null>(null);
  const [textToSignFilter, setTextToSignFilter] = useState("");
  const [videoBlobUrl, setVideoBlobUrl] = useState<string | null>(null);
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [playlistIndex, setPlaylistIndex] = useState(0);
  const [isPlaylistLooping, setIsPlaylistLooping] = useState(true);

  // Admin Sign Demonstration Clip Upload State
  const [isUploadClipModalOpen, setIsUploadClipModalOpen] = useState(false);
  const [uploadClipPrefillText, setUploadClipPrefillText] = useState("");
  const [isFabOpen, setIsFabOpen] = useState(false);

  // Active playlist clip computation
  const activePlaylistItem = useMemo(() => {
    const list = renderedSignResult?.segments || renderedSignResult?.playlist;
    if (!list || list.length === 0) {
      return null;
    }
    const idx = Math.min(Math.max(0, playlistIndex), list.length - 1);
    return list[idx] || list[0];
  }, [renderedSignResult?.segments, renderedSignResult?.playlist, playlistIndex]);

  const activeClipUrl = activePlaylistItem?.clip_url || renderedSignResult?.clip_url || null;

  // Resolve and buffer sign video clip for seamless HTML5 playback
  useEffect(() => {
    let isSubscribed = true;
    let localBlobUrl: string | null = null;

    if (!activeClipUrl) {
      setVideoBlobUrl(null);
      setIsVideoLoading(false);
      setVideoLoadError(false);
      return;
    }

    const fullUrl = activeClipUrl.startsWith("http")
      ? activeClipUrl
      : `${apiUrl}${activeClipUrl}`;

    setIsVideoLoading(true);
    setVideoLoadError(false);

    const headers: HeadersInit = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(fullUrl, { headers })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Video fetch returned status ${res.status}`);
        }
        const blob = await res.blob();
        if (!isSubscribed) return;
        localBlobUrl = URL.createObjectURL(blob);
        setVideoBlobUrl(localBlobUrl);
        setIsVideoLoading(false);
      })
      .catch(() => {
        if (!isSubscribed) return;
        // Fallback to direct URL if blob streaming fails
        setVideoBlobUrl(fullUrl);
        setIsVideoLoading(false);
      });

    return () => {
      isSubscribed = false;
      if (localBlobUrl) {
        URL.revokeObjectURL(localBlobUrl);
      }
    };
  }, [activeClipUrl, apiUrl, token]);

  // Resolve and buffer vocabulary sign clip for reliable HTML5 modal playback
  useEffect(() => {
    let isSubscribed = true;
    let localBlob: string | null = null;

    if (!selectedPhraseClip) {
      setVocabVideoBlobUrl(null);
      setIsVocabVideoLoading(false);
      setVocabVideoError(null);
      return;
    }

    const fullUrl = selectedPhraseClip.startsWith("http")
      ? selectedPhraseClip
      : `${apiUrl}${selectedPhraseClip}`;

    setIsVocabVideoLoading(true);
    setVocabVideoError(null);

    const headers: HeadersInit = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    fetch(fullUrl, { headers })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Video fetch returned status ${res.status}`);
        }
        const blob = await res.blob();
        if (!isSubscribed) return;
        localBlob = URL.createObjectURL(blob);
        setVocabVideoBlobUrl(localBlob);
        setIsVocabVideoLoading(false);
      })
      .catch(() => {
        if (!isSubscribed) return;
        // Fallback to direct URL if blob streaming fails
        setVocabVideoBlobUrl(fullUrl);
        setIsVocabVideoLoading(false);
      });

    return () => {
      isSubscribed = false;
      if (localBlob) {
        URL.revokeObjectURL(localBlob);
      }
    };
  }, [selectedPhraseClip, apiUrl, token]);

  const handleClipEnded = () => {
    const list = renderedSignResult?.segments || renderedSignResult?.playlist;
    if (!list || list.length <= 1) {
      return;
    }
    if (playlistIndex < list.length - 1) {
      setPlaylistIndex((prev) => prev + 1);
    } else if (isPlaylistLooping) {
      setPlaylistIndex(0);
    }
  };

  // Vocabulary search
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabCategory, setVocabCategory] = useState("all");

  // Admin state
  const [isReloadingModel, setIsReloadingModel] = useState(false);
  const [adminSubView, setAdminSubView] = useState<"reviews" | "users" | "models" | "training" | "messages">("users");
  const [selectedTrainingDatasetId, setSelectedTrainingDatasetId] = useState<string | null>(null);

  // Role Capabilities Reference Modal state
  const [isRoleCapabilitiesModalOpen, setIsRoleCapabilitiesModalOpen] = useState(false);
  // Researcher workspace focused sub-view (datasets, community hub, or peer reviews)
  const [researcherSubView, setResearcherSubView] = useState<"mine" | "community" | "reviews">("mine");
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
      if (tabParam === "detection" || tabParam === "media" || tabParam === "text-to-sign" || tabParam === "vocabulary" || tabParam === "researcher" || tabParam === "admin") {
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

  // Load User Prediction History from API & Local Storage
  useEffect(() => {
    // 1. Immediate hydration from localStorage
    try {
      if (typeof window !== "undefined") {
        const stored = localStorage.getItem("signmate_recent_history");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setHistory(parsed);
          }
        }
      }
    } catch {
      // ignore storage error
    }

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

        if (mapped.length > 0) {
          setHistory((prev) => {
            const remoteIds = new Set(mapped.map((m) => m.id));
            const remoteTexts = new Set(mapped.map((m) => m.english.toLowerCase()));
            const localOnly = prev.filter((p) => !remoteIds.has(p.id) && !remoteTexts.has(p.english.toLowerCase()));
            const merged = [...localOnly, ...mapped].slice(0, 30);
            try {
              if (typeof window !== "undefined") {
                localStorage.setItem("signmate_recent_history", JSON.stringify(merged));
              }
            } catch {}
            return merged;
          });
        }
      } catch {
        // Keep existing history if API is offline
      }
    };
    void loadHistory();
    return () => {
      mounted = false;
    };
  }, [token]);

  // Central helper to record translation history (React state + LocalStorage + optional API sync)
  const recordHistoryItem = (newItem: {
    id?: string;
    khmer: string;
    english: string;
    confidence: number;
    mode: "camera" | "image" | "video";
    time?: string;
  }) => {
    const id = newItem.id || `lab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const time = newItem.time || (language === "kh" ? "ទើបតែឥឡូវ" : "Just now");
    const entry: HistoryItem = {
      id,
      khmer: newItem.khmer,
      english: newItem.english,
      confidence: newItem.confidence,
      mode: newItem.mode,
      time,
    };

    setHistory((prev) => {
      // Avoid immediate duplicate if top item has same text and mode
      if (
        prev.length > 0 &&
        prev[0].english.toLowerCase() === entry.english.toLowerCase() &&
        prev[0].mode === entry.mode
      ) {
        const updated = [entry, ...prev.slice(1)];
        try {
          if (typeof window !== "undefined") {
            localStorage.setItem("signmate_recent_history", JSON.stringify(updated));
          }
        } catch {}
        return updated;
      }
      const updated = [entry, ...prev.slice(0, 29)];
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem("signmate_recent_history", JSON.stringify(updated));
        }
      } catch {}
      return updated;
    });

    if (token) {
      void savePredictionHistory(
        apiUrl,
        {
          kind: "sign_result",
          text: entry.english,
          khmer_text: entry.khmer || null,
          category: entry.mode,
          confidence: entry.confidence,
        },
        token
      ).catch(() => {});
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("signmate_recent_history");
      }
    } catch {}
  };



  // Load Reviewed Sign Phrases from backend when Vocabulary, Text-to-Sign, or Overview tab selected
  useEffect(() => {
    if ((activeNavTab !== "vocabulary" && activeNavTab !== "text-to-sign" && activeNavTab !== "dashboard") || !token) return;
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

  // Load User Favorite Signs from backend
  useEffect(() => {
    if (!token) {
      setFavoriteSigns([]);
      return;
    }
    let mounted = true;
    setIsFavoritesLoading(true);
    listFavorites(apiUrl, token, fetch)
      .then((data) => {
        if (mounted && Array.isArray(data)) {
          setFavoriteSigns(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setIsFavoritesLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [token]);

  // Load User Preferences on sign in
  useEffect(() => {
    if (!token) return;
    let mounted = true;
    getUserPreferences(apiUrl, token, fetch)
      .then((prefs) => {
        if (!mounted || !prefs) return;
        if (prefs.theme && (prefs.theme === "dark" || prefs.theme === "light")) {
          setTheme(prefs.theme);
        }
        if (prefs.display_language && (prefs.display_language === "en" || prefs.display_language === "kh")) {
          setLanguage(prefs.display_language);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [token]);

  const isFavorite = useCallback(
    (label: string) => {
      if (!label) return false;
      const clean = label.trim().toLowerCase();
      return favoriteSigns.some((f) => f.label.toLowerCase() === clean);
    },
    [favoriteSigns]
  );

  const handleToggleFavorite = async (
    label: string,
    metadata?: { text_en?: string; text_kh?: string; notes?: string }
  ) => {
    if (!token) {
      toast.error(language === "kh" ? "សូមចូលគណនីជាមុនសិន" : "Please log in to save favorites");
      return;
    }
    const clean = label.trim();
    if (!clean) return;
    const alreadySaved = isFavorite(clean);
    try {
      if (alreadySaved) {
        await removeFavorite(apiUrl, token, clean, fetch);
        setFavoriteSigns((prev) => prev.filter((f) => f.label.toLowerCase() !== clean.toLowerCase()));
        toast.success(language === "kh" ? "បានលុបចេញពីចំណូលចិត្ត" : `Removed "${clean}" from favorites`);
      } else {
        const saved = await addFavorite(apiUrl, token, clean, metadata, fetch);
        setFavoriteSigns((prev) => [saved, ...prev.filter((f) => f.label.toLowerCase() !== clean.toLowerCase())]);
        toast.success(language === "kh" ? "បានរក្សាទុកក្នុងចំណូលចិត្ត" : `Saved "${clean}" to favorites`);
      }
    } catch (err: any) {
      toast.error(err?.message || (language === "kh" ? "បរាជ័យក្នុងការកែប្រែចំណូលចិត្ត" : "Failed to update favorite"));
    }
  };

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

  // Filter out internal Keycloak realm technical roles and display only the specific primary role
  const applicationRoles = useMemo(() => {
    const INTERNAL_KEYCLOAK_ROLES = new Set([
      "default-roles-signmate",
      "offline_access",
      "uma_authorization",
    ]);
    const filtered = roles.filter((r) => !INTERNAL_KEYCLOAK_ROLES.has(r.toLowerCase()));
    const lower = filtered.map((r) => r.toLowerCase().trim());
    if (lower.includes("admin")) return ["admin"];
    if (lower.includes("researcher")) return ["researcher"];
    return ["user"];
  }, [roles]);

  const accountSub = profile?.id || user?.sub || "";
  const primaryRole = useMemo(() => {
    if (isAdmin) return "admin";
    if (hasResearcherRole) return "researcher";
    if (profile?.primaryRole) return profile.primaryRole.toLowerCase();
    return "user";
  }, [isAdmin, hasResearcherRole, profile?.primaryRole]);
  const accountStatus = profile?.accountStatus || "ACTIVE";
  const prevAccountStatusRef = useRef(accountStatus);
  const [isCheckingSuspension, setIsCheckingSuspension] = useState(false);

  useEffect(() => {
    if (prevAccountStatusRef.current === "SUSPENDED" && accountStatus === "ACTIVE") {
      toast.success(
        language === "kh"
          ? "ការផ្អាកត្រូវបានបញ្ចប់! សូមស្វាគមន៍មកកាន់ SignMate វិញ។"
          : "Suspension lifted! Welcome back to SignMate."
      );
    }
    prevAccountStatusRef.current = accountStatus;
  }, [accountStatus, language]);

  const handleCheckSuspensionNow = async () => {
    setIsCheckingSuspension(true);
    try {
      const p = await refreshProfile();
      if (p?.accountStatus === "ACTIVE") {
        toast.success(
          language === "kh"
            ? "គណនីរបស់អ្នកបានដំណើរការឡើងវិញហើយ!"
            : "Your account is active again!"
        );
      } else {
        toast.info(
          language === "kh"
            ? "គណនីនៅតែស្ថិតក្នុងស្ថានភាពផ្អាកនៅឡើយ។"
            : "Your account is still suspended."
        );
      }
    } catch {
      toast.error("Unable to check status");
    } finally {
      setIsCheckingSuspension(false);
    }
  };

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
    const pref = profile?.profilePreferences as Record<string, string> | undefined;
    const isLegacyPhone = (p?: string) => !p || p === "+855 96 821 4590";
    const isLegacyOrg = (o?: string) =>
      !o ||
      o === "SignMate Citizen Community" ||
      o === "SignMate Research Lab · RUPP" ||
      o === "SignMate Systems Administration";

    if (pref?.phoneNumber && !isLegacyPhone(pref.phoneNumber)) {
      setPhoneNumber(pref.phoneNumber);
    }
    if (pref?.organization && !isLegacyOrg(pref.organization)) {
      setOrganization(pref.organization);
    }
    if (pref?.preferredLanguage) {
      setPreferredLanguage(pref.preferredLanguage);
    }

    try {
      const saved = localStorage.getItem(`signmate_user_profile_meta_${accountSub}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!pref?.phoneNumber && parsed.phoneNumber && !isLegacyPhone(parsed.phoneNumber)) {
          setPhoneNumber(parsed.phoneNumber);
        }
        if (!pref?.organization && parsed.organization && !isLegacyOrg(parsed.organization)) {
          setOrganization(parsed.organization);
        }
        if (!pref?.preferredLanguage && parsed.preferredLanguage) {
          setPreferredLanguage(parsed.preferredLanguage);
        }
      }
    } catch {
      // Ignore parsing errors
    }
  }, [accountSub, primaryRole, profile?.profilePreferences]);

  useEffect(() => {
    return () => {
      if (mediaPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(mediaPreviewUrl);
      if (labImagePreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(labImagePreviewUrl);
      if (labVideoPreviewUrl?.startsWith("blob:")) URL.revokeObjectURL(labVideoPreviewUrl);
    };
  }, [mediaPreviewUrl, labImagePreviewUrl, labVideoPreviewUrl]);

  const toggleDetectionStudioFullscreen = useCallback(async () => {
    if (!detectionStudioRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await detectionStudioRef.current.requestFullscreen();
        setIsDetectionStudioFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsDetectionStudioFullscreen(false);
      }
    } catch (err) {
      console.warn("Detection studio fullscreen toggle failed:", err);
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsDetectionStudioFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);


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
  const clearLabIdleResetTimer = () => {
    if (labIdleResetTimeoutRef.current) {
      clearTimeout(labIdleResetTimeoutRef.current);
      labIdleResetTimeoutRef.current = null;
    }
  };

  const scheduleLabIdleReset = (delayMs = 5000) => {
    clearLabIdleResetTimer();
    labIdleResetTimeoutRef.current = setTimeout(() => {
      setLabPrediction(null);
      setLabSentence([]);
      setLabStatus("Ready");
      eventGateRef.current.reset();
      liveSentenceVotesRef.current = { recent: [], lastPredictionAt: 0, lastEmittedText: null };
    }, delayMs);
  };

  useEffect(() => {
    return () => {
      if (labIdleResetTimeoutRef.current) {
        clearTimeout(labIdleResetTimeoutRef.current);
      }
    };
  }, []);

  const handleCameraHandPresence = (hasHand: boolean) => {
    cameraHasHandRef.current = hasHand;
    setCameraHasHand(hasHand);
    eventGateRef.current.observeHandPresence(hasHand, Date.now());
    scheduleLabIdleReset(5000);
    if (!hasHand) {
      setLabPrediction(null);
      eventGateRef.current.reset();
      liveSentenceVotesRef.current.recent = [];
      liveSentenceVotesRef.current.lastEmittedText = null;
    }
  };

  const handleLabPrediction = (
    pred: Prediction,
    options?: { isManual?: boolean; mode?: "camera" | "image" | "video" }
  ) => {
    const isManual = options?.isManual ?? (pred.model === "signmate_preset" || pred.model === "cadt20_v1");
    const mode = options?.mode ?? detectionInputTabRef.current;

    if (!isManual && mode === "camera" && !cameraHasHandRef.current) {
      return;
    }
    const isRecognizedSign =
      Boolean(pred?.text) &&
      pred.text !== "waiting" &&
      pred.text !== "model_unavailable" &&
      pred.text !== "invalid_features" &&
      pred.confidence >= 0.2;

    if (isRecognizedSign) {
      setLabPrediction(pred);
      scheduleLabIdleReset(5000);
    }
    const now = Date.now();
    const sentenceVotes = liveSentenceVotesRef.current;
    let newlyConfirmedWord: Prediction | undefined;

    if (!isRecognizedSign) {
      if (sentenceVotes.lastPredictionAt && now - sentenceVotes.lastPredictionAt > 5000) {
        sentenceVotes.recent = [];
        sentenceVotes.lastEmittedText = null;
      }
    } else {
      if (sentenceVotes.lastPredictionAt && now - sentenceVotes.lastPredictionAt > 5000) {
        sentenceVotes.recent = [];
        sentenceVotes.lastEmittedText = null;
      }
      sentenceVotes.lastPredictionAt = now;
      sentenceVotes.recent = [...sentenceVotes.recent, pred].slice(-4);

      // Confirm word: manual clicks, high-confidence (>= 0.55), or >= 2 matching smoothed frames
      const confirmedWord = isManual
        ? pred
        : pred.confidence >= 0.55
        ? pred
        : [...sentenceVotes.recent].reverse().find((candidate) =>
            sentenceVotes.recent.filter((item) => item.text === candidate.text).length >= 2
          );

      if (confirmedWord && confirmedWord.text !== sentenceVotes.lastEmittedText) {
        sentenceVotes.lastEmittedText = confirmedWord.text;
        newlyConfirmedWord = confirmedWord;
        setLabSentence((prev) => {
          if (prev.length > 0 && prev[prev.length - 1].text === confirmedWord.text) return prev;
          return [...prev, confirmedWord].slice(-40);
        });
      }
    }

    const acceptedByGate = isManual || eventGateRef.current.accept(pred, now);
    if (!acceptedByGate && !newlyConfirmedWord) return;

    const activePred = newlyConfirmedWord ?? pred;
    const detectedText = activePred.khmer_text || activePred.text;
    if (
      targetPracticeSign &&
      (detectedText.includes(targetPracticeSign) || targetPracticeSign.includes(detectedText)) &&
      activePred.confidence >= 0.55
    ) {
      if (!hasMatchedTarget) {
        setHasMatchedTarget(true);
        playAudioChime();
        toast.success(
          language === "kh"
            ? `អបអរសាទរ! អ្នកបានធ្វើកាយវិការ "${targetPracticeSign}" បានត្រឹមត្រូវ (${Math.round(activePred.confidence * 100)}%)!`
            : `Target match! Correctly signed "${targetPracticeSign}" (${Math.round(activePred.confidence * 100)}%)!`
        );
      }
    }

    if (isRecognizedSign) {
      recordHistoryItem({
        khmer: activePred.khmer_text || activePred.text,
        english: activePred.text,
        confidence: activePred.confidence,
        mode: mode,
      });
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
    const previewUrl = URL.createObjectURL(file);
    if (type === "image") {
      setLabImagePreviewUrl(previewUrl);
    } else {
      setLabVideoPreviewUrl(previewUrl);
    }
    setIsLabUploading(true);
    setLabUploadStatus(language === "kh" ? "កំពុងវិភាគឯកសារ..." : "Analyzing media file...");
    try {
      const result = await predictMediaFile(apiUrl, file, type, fetch, token);
      handleLabPrediction(result, { isManual: true, mode: type });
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
    if (mode === "khmer" && labSentence.some((word) => !word.khmer_text?.trim())) {
      toast.info(language === "kh" ? "មិនមានសំឡេងខ្មែរសម្រាប់សញ្ញាខ្លះទេ។" : "Khmer audio is unavailable because one or more signs have no Khmer label.");
      return;
    }
    const khmerSentence = buildKhmerSentence(labSentence);
    const engSentence = buildEnglishSentence(labSentence);
    void handleSpeak(khmerSentence, engSentence, mode);
  };

  const clearLabSentence = () => {
    clearLabIdleResetTimer();
    setLabPrediction(null);
    setLabSentence([]);
    setLabStatus("Ready");
    eventGateRef.current.reset();
    liveSentenceVotesRef.current = { recent: [], lastPredictionAt: 0, lastEmittedText: null };
  };

  const removeSentenceToken = (indexToRemove: number) => {
    setLabSentence((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const popSentenceToken = () => {
    if (labSentence.length === 0) return;
    setLabSentence((prev) => prev.slice(0, -1));
  };

  const copyLabSentence = () => {
    if (labSentence.length === 0) return;
    const khmerSentence = buildKhmerSentence(labSentence);
    const engSentence = buildEnglishSentence(labSentence);
    const copyVal = language === "kh" && khmerSentence ? `${khmerSentence} (${engSentence})` : engSentence;
    navigator.clipboard.writeText(copyVal);
    toast.success(language === "kh" ? "បានចម្លងប្រយោគទៅក្ដារតម្បៀតខ្ទាស់" : "Sentence copied to clipboard");
  };

  const downloadLabSentenceSrt = () => {
    if (labSentence.length === 0) return;
    const srtContent = exportSentenceToSrt(labSentence);
    const blob = new Blob([srtContent], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `signmate-subtitles-${Date.now()}.srt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      language === "kh"
        ? "បានទាញយកឯកសារអក្សររត់ (.SRT) ដោយជោគជ័យ"
        : "Downloaded bilingual subtitle file (.SRT)"
    );
  };

  const downloadSessionTranscript = (format: "markdown" | "txt" | "json" = "markdown") => {
    const title =
      language === "kh"
        ? "កំណត់ត្រាការបកប្រែ SignMate (Session Transcript)"
        : "SignMate Translation Session Transcript";

    let itemsToExport: Array<{
      text: string;
      khmer_text?: string;
      confidence?: number;
      timestamp?: string;
    }> = [];

    if (labSentence.length > 0) {
      itemsToExport = labSentence.map((tok) => ({
        text: tok.text,
        khmer_text: tok.khmer_text || tok.text,
        confidence: tok.confidence ?? 0.9,
        timestamp: new Date().toISOString(),
      }));
    } else if (history.length > 0) {
      itemsToExport = history.map((h) => ({
        text: h.english,
        khmer_text: h.khmer,
        confidence: h.confidence,
        timestamp: h.time,
      }));
    }

    if (itemsToExport.length === 0) {
      toast.info(
        language === "kh"
          ? "មិនមានទិន្នន័យដើម្បីទាញយកទេ"
          : "No translation entries to export"
      );
      return;
    }

    const content = exportSessionTranscript(itemsToExport, format, title);
    const mimeTypes = {
      markdown: "text/markdown;charset=utf-8",
      txt: "text/plain;charset=utf-8",
      json: "application/json;charset=utf-8",
    };
    const extensions = {
      markdown: "md",
      txt: "txt",
      json: "json",
    };

    const blob = new Blob([content], { type: mimeTypes[format] });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `signmate-session-${Date.now()}.${extensions[format]}`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success(
      language === "kh"
        ? `បានទាញយកកំណត់ត្រា (${extensions[format].toUpperCase()}) ដោយជោគជ័យ`
        : `Exported session transcript (${extensions[format].toUpperCase()})`
    );
  };

  const saveLabSentenceToHistory = async () => {
    if (labSentence.length === 0) {
      toast.info(language === "kh" ? "មិនទាន់មានពាក្យក្នុងប្រយោគទេ" : "No words in sentence yet");
      return;
    }
    const khmerSentence = buildKhmerSentence(labSentence);
    const engSentence = buildEnglishSentence(labSentence);
    const avgConfidence = labSentence.reduce((sum, w) => sum + (w.confidence || 0.8), 0) / labSentence.length;

    setIsSavingSentence(true);
    try {
      recordHistoryItem({
        id: `sentence-${Date.now()}`,
        khmer: khmerSentence || engSentence,
        english: engSentence,
        confidence: avgConfidence,
        mode: detectionInputTabRef.current,
      });

      if (token) {
        await savePredictionHistory(
          apiUrl,
          {
            kind: "sentence",
            text: engSentence,
            khmer_text: khmerSentence || null,
            category: detectionInputTabRef.current,
            confidence: avgConfidence,
          },
          token
        ).catch(() => {});
      }
      playAudioChime();
      toast.success(
        language === "kh" ? "បានរក្សាទុកប្រយោគក្នុងប្រវត្តិដោយជោគជ័យ!" : "Sentence saved to history successfully!"
      );
    } catch {
      toast.error(language === "kh" ? "មិនអាចរក្សាទុកប្រយោគបានទេ" : "Failed to save sentence to history");
    } finally {
      setIsSavingSentence(false);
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
    setSentenceResult(null);
    try {
      if (mediaAnalysisMode === "sentence" && mediaFileType === "video") {
        const res = await predictSentenceVideo(apiUrl, mediaFile, fetch, token);
        setSentenceResult(res);
        playAudioChime();
        toast.success(language === "kh" ? "ការវិភាគប្រយោគបានជោគជ័យ!" : "Sentence video analysis successful!");

        recordHistoryItem({
          id: `sentence-${Date.now()}`,
          khmer: res.khmer_text || res.text,
          english: res.text,
          confidence: res.confidence,
          mode: "video",
        });
      } else {
        const res = await predictMediaFile(apiUrl, mediaFile, mediaFileType, fetch, token);
        setMediaResult(res);
        playAudioChime();
        toast.success(language === "kh" ? "ការវិភាគបានជោគជ័យ!" : "Media analysis successful!");

        recordHistoryItem({
          id: `media-${Date.now()}`,
          khmer: res.khmer_text || res.text,
          english: res.text,
          confidence: res.confidence,
          mode: mediaFileType,
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Media analysis failed";
      toast.error(msg);
    } finally {
      setIsAnalyzingMedia(false);
    }
  };

  const handleDeleteHistoryItem = async (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        if (typeof window !== "undefined") {
          localStorage.setItem("signmate_recent_history", JSON.stringify(next));
        }
      } catch {}
      return next;
    });
    if (token && !id.startsWith("h-") && !id.startsWith("lab-") && !id.startsWith("media-") && !id.startsWith("sentence-") && !id.startsWith("hist-")) {
      try {
        await deletePredictionHistory(apiUrl, id, token);
      } catch {
        // Non-blocking
      }
    }
  };

  // Admin Demonstration Clip Upload handlers
  const openUploadClipModal = (prefilledQuery?: string) => {
    setUploadClipPrefillText(prefilledQuery || "");
    setIsUploadClipModalOpen(true);
  };

  const handleUploadClipSuccess = async (created: SignPhraseOption) => {
    try {
      const phrases = await getSignPhrases(apiUrl, fetch, token);
      setApiSignPhrases(phrases);
    } catch {
      // Non-blocking
    }
    setTextToSignInput(created.text_kh);
    void handleRenderTextToSign(created.text_kh);
  };

  // Text to Sign handler
  const handleRenderTextToSign = async (queryText?: string) => {
    const text = (queryText !== undefined ? queryText : textToSignInput).trim();
    if (!text) {
      toast.error(language === "kh" ? "សូមបញ្ចូលពាក្យ ឬឃ្លាដើម្បីបកប្រែ" : "Please enter a word or phrase to translate");
      return;
    }
    if (queryText !== undefined) {
      setTextToSignInput(queryText);
    }
    setIsRenderingSign(true);
    try {
      const isKhmer = /[\u1780-\u17FF]/.test(text);
      const targetLang: "kh" | "en" = isKhmer ? "kh" : "en";
      let result = await renderSignPhrase(apiUrl, text, targetLang, fetch, token);
      if (!result.supported && !isKhmer) {
        try {
          const fallbackResult = await renderSignPhrase(apiUrl, text, "kh", fetch, token);
          if (fallbackResult.supported) {
            result = fallbackResult;
          }
        } catch {
          // ignore fallback error
        }
      }
      setRenderedSignResult(result);
      setPlaylistIndex(0);
      const list = result.segments || result.playlist || [];
      if (result.supported || list.length > 0) {
        playAudioChime();
        if (list.length > 1) {
          toast.success(
            language === "kh"
              ? `បានបង្កើតបញ្ជីចាក់កាយវិការ ${list.length} ឈុត`
              : `Generated sign playlist with ${list.length} clips`
          );
        } else {
          toast.success(
            language === "kh"
              ? `រកឃើញវីដេអូកាយវិការ "${result.khmer_text}"`
              : `Found verified sign clip for "${result.text}"`
          );
        }
      } else {
        toast.info(
          language === "kh"
            ? `ពាក្យ "${result.unsupported_text || text}" មិនទាន់មានវីដេអូកាយវិការនៅក្នុងប្រព័ន្ធនៅឡើយទេ`
            : `No verified sign recording available for "${result.unsupported_text || text}" yet.`
        );
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to render sign";
      toast.error(message);
    } finally {
      setIsRenderingSign(false);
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
      const isFav = isFavorite(sign.english) || isFavorite(sign.khmer);
      const matchesCategory =
        vocabCategory === "all" ||
        (vocabCategory === "favorites" && isFav) ||
        sign.category.toLowerCase() === vocabCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [vocabSearch, vocabCategory, isFavorite]);

  const avgConfidence = useMemo(() => {
    if (history.length === 0) return 95;
    const sum = history.reduce((acc, curr) => acc + curr.confidence, 0);
    return Math.round((sum / history.length) * 100);
  }, [history]);

  if (!isReady) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#060911] flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 text-emerald-500 dark:text-emerald-400 animate-spin mb-3" />
        <p className="text-xs text-slate-500 dark:text-slate-400">{t.dashboard.sessionStatus}...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthRequiredSplitCard
        onLogin={() => login()}
        language={language}
        backHref="/"
      />
    );
  }

  // Navigation Items Component
  const renderNavLinks = (onSelect?: () => void) => (
    <div className="space-y-5">
      {/* Group 1: Signer Studio */}
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
          {language === "kh" ? "ស្ទូឌីយោកាយវិការដៃ SignMate" : "SignMate Gesture Studio"}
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
            <Hand className="w-4.5 h-4.5 text-emerald-500 dark:text-emerald-400" />
            <span>{language === "kh" ? "ចាប់កាយវិការដៃ (Live)" : "Live Hand Detection"}</span>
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
          <span>{language === "kh" ? "វិភាគរូបថត & វីដេអូកាយវិការ" : "Sign Photo & Video"}</span>
        </button>

        {/* Tab 3.5: Text to Sign */}
        <button
          type="button"
          onClick={() => {
            setActiveNavTab("text-to-sign");
            onSelect?.();
          }}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
            activeNavTab === "text-to-sign"
              ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-semibold"
              : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
          }`}
        >
          <div className="flex items-center gap-3">
            <Languages className="w-4.5 h-4.5 text-indigo-500 dark:text-indigo-400" />
            <span>{language === "kh" ? "កាយវិការដៃ 3D (Text-to-Sign)" : "3D Hand Signer"}</span>
          </div>
          <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-indigo-500/30 text-indigo-500 dark:text-indigo-400">
            {language === "kh" ? "ទ្វេទិស" : "Dual"}
          </Badge>
        </button>
      </div>

      {/* Group 2: Learning & Reference */}
      <div className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
          {language === "kh" ? "បណ្ណាល័យកាយវិការដៃខ្មែរ" : "KSL Hand Sign Library"}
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
          <span>{language === "kh" ? "វចនានុក្រមកាយវិការដៃ" : "KSL Sign Dictionary"}</span>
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

          {/* Sub-feature 4: Community Datasets */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("researcher");
              setResearcherSubView("community");
              setResearcherStage("list");
              onSelect?.();
            }}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "researcher" && researcherSubView === "community"
                ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <Globe className="w-4.5 h-4.5 text-sky-500 dark:text-sky-400" />
            <span>{language === "kh" ? "សំណុំទិន្នន័យសហគមន៍" : "Community Datasets"}</span>
          </button>


        </div>
      )}

      {/* ── For Admin: Expanded Admin Console ── */}
      {isAdmin && (
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3.5 pb-1.5">
            {language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}
          </p>

          {/* Admin Feature 1: User Access & Roles */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("users");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "users"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <Users className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "គ្រប់គ្រងអ្នកប្រើ & សិទ្ធិ" : "User Access & Roles"}</span>
            </div>
            {activeNavTab === "admin" && adminSubView === "users" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Admin Feature 2: Dataset Reviews */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("reviews");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "reviews"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "ការអនុម័តសំណុំទិន្នន័យ" : "Dataset Reviews"}</span>
            </div>
            {activeNavTab === "admin" && adminSubView === "reviews" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Admin Feature 3: AI Models & Versions */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("models");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "models"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <Cpu className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "ម៉ូដែល AI & កំណែ" : "AI Models & Versions"}</span>
            </div>
            {activeNavTab === "admin" && adminSubView === "models" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Admin Feature 4: Training Studio */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("training");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "training"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <FlaskConical className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "ស្ទូឌីយោបង្វឹកម៉ូដែល" : "Continuous Training"}</span>
            </div>
            {activeNavTab === "admin" && adminSubView === "training" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Admin Feature 5: Direct Messages */}
          <button
            type="button"
            onClick={() => {
              setActiveNavTab("admin");
              setAdminSubView("messages");
              onSelect?.();
            }}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-150 cursor-pointer ${
              activeNavTab === "admin" && adminSubView === "messages"
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 font-semibold"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50"
            }`}
          >
            <div className="flex items-center gap-3">
              <Mail className="w-4.5 h-4.5 text-amber-500 dark:text-amber-400" />
              <span>{language === "kh" ? "សារពីអ្នកប្រើប្រាស់" : "Direct Messages"}</span>
            </div>
            {activeNavTab === "admin" && adminSubView === "messages" && (
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
            )}
          </button>

          {/* Admin Feature 6: Reload AI Model */}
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
        </div>
      )}
    </div>
  );

  return (
    <div className="h-screen w-full bg-slate-50 dark:bg-[#060913] text-slate-900 dark:text-slate-100 flex flex-col md:flex-row overflow-hidden antialiased selection:bg-emerald-500/20 selection:text-emerald-400 transition-colors">
      {/* ── Mobile Sticky Top App Bar (Visible only on screens < md) ── */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 bg-white dark:bg-[#090e1c] border-b border-slate-200 dark:border-slate-800 z-30 shrink-0">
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
        <div role="dialog" aria-modal="true" aria-label={language === "kh" ? "ម៉ឺនុយរុករក" : "Navigation menu"} className="fixed inset-0 z-50 flex md:hidden" tabIndex={-1}>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200"
            aria-hidden="true"
            onClick={() => setIsMobileSidebarOpen(false)}
          />

          {/* Drawer Panel */}
          <aside className="relative w-72 max-w-[80vw] bg-white dark:bg-[#0e1526] border-r border-slate-200 dark:border-slate-800 flex flex-col h-full z-10 animate-in slide-in-from-left duration-200 shadow-2xl overflow-hidden">
            {/* Pinned Drawer Header */}
            <div className="p-5 pb-3 border-b border-slate-200 dark:border-slate-800/80 shrink-0 flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center shadow-md shadow-emerald-500/20 text-white shrink-0">
                  <Hand className="w-5 h-5 text-white" />
                </div>
                <div>
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">SignMate</span>
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">{language === "kh" ? "ស្ទូឌីយោគណនាកាយវិការដៃ" : "AI Hand Sign Studio"}</p>
                </div>
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsMobileSidebarOpen(false)}
                aria-label={language === "kh" ? "កែនុត" : "Close"}
                className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Scrollable Navigation Items */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 py-4 space-y-6">
              {renderNavLinks(() => setIsMobileSidebarOpen(false))}
            </div>

            {/* Sticky Drawer Footer */}
            <div className="p-5 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 shrink-0 bg-white dark:bg-[#0e1526]">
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
              {!isAdmin && (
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
              )}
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
      <aside className="hidden md:flex w-64 lg:w-72 bg-white dark:bg-[#090e1c] border-r border-slate-200 dark:border-slate-800/90 flex-col h-screen shrink-0 overflow-hidden transition-colors">
        {/* Pinned Top Brand Logo Header */}
        <div className="p-4 lg:p-5 pb-3 border-b border-slate-100 dark:border-slate-800/70 shrink-0">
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
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{language === "kh" ? "ស្ទូឌីយោគណនាកាយវិការដៃ" : "AI Hand Sign Studio"}</p>
            </div>
          </Link>
        </div>

        {/* Scrollable Navigation Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 lg:p-5 py-3 space-y-6">
          {renderNavLinks()}
        </div>

        {/* Sticky Pinned Footer */}
        <div className="p-4 lg:p-5 pt-3 border-t border-slate-200 dark:border-slate-800/90 space-y-2 shrink-0 bg-white dark:bg-[#090e1c] z-10">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => setIsRoleCapabilitiesModalOpen(true)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-all cursor-pointer group"
            >
              <Award className="w-4 h-4 text-emerald-500 dark:text-emerald-400 group-hover:scale-110 transition-transform" />
              <span>{language === "kh" ? "សមត្ថភាពតួនាទី" : "Role Capabilities"}</span>
            </button>
          )}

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
            className="w-full flex items-center justify-between p-3 rounded-2xl bg-slate-100/80 dark:bg-[#121b2f]/90 hover:bg-slate-200/80 dark:hover:bg-[#17233b] border border-slate-200 dark:border-slate-700/80 transition-all group text-left cursor-pointer shadow-2xs"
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
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800/90">
          {/* Breadcrumb Path & Role Badge */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="text-slate-500 font-medium">SignMate</span>
            <span className="text-slate-400 dark:text-slate-600">/</span>
            <span className="font-semibold text-slate-900 dark:text-white capitalize">
              {activeNavTab === "dashboard"
                ? language === "kh" ? "ទិដ្ឋភាពទូទៅ" : "Overview"
                : activeNavTab === "detection"
                ? language === "kh" ? "ចាប់កាយវិការដៃ (Live Detection)" : "Live Hand Sign Detection"
                : activeNavTab === "media"
                ? language === "kh" ? "វិភាគរូបថត & វីដេអូកាយវិការ" : "Sign Photo & Video"
                : activeNavTab === "text-to-sign"
                ? language === "kh" ? "កាយវិការដៃ 3D" : "3D Hand Signer"
                : activeNavTab === "vocabulary"
                ? language === "kh" ? "វចនានុក្រមកាយវិការដៃ" : "KSL Sign Dictionary"
                : activeNavTab === "researcher"
                ? "Researcher Lab"
                : language === "kh" ? "ផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ" : "Admin Console"}
            </span>

            {/* Role Badge */}
            <button
              type="button"
              onClick={() => {
                if (isAdmin) {
                  setActiveNavTab("admin");
                } else {
                  setIsRoleCapabilitiesModalOpen(true);
                }
              }}
              className="cursor-pointer transition-transform hover:scale-105 active:scale-95"
              title={
                isAdmin
                  ? language === "kh"
                    ? "បើកផ្ទាំងគ្រប់គ្រងប្រព័ន្ធ (Admin Console)"
                    : "Open Admin Console"
                  : language === "kh"
                  ? "ចុចដើម្បីមើលសមត្ថភាពតួនាទីទាំងអស់"
                  : "Click to view role capabilities & permissions"
              }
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
                {!isAdmin && <span className="ml-1 opacity-70">ⓘ</span>}
              </Badge>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              <span>{language === "kh" ? "បើកស្ទូឌីយោចាប់កាយវិការដៃ" : "Launch Hand Studio"}</span>
              <ArrowRight className="w-3 h-3" />
            </Button>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════
            VIEW A: OVERVIEW & 3D GESTURE SAMPLES (activeNavTab === "dashboard")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "dashboard" && (
          <div className="space-y-6 animate-page-enter animate-stagger-up">
            {/* ── Modernized Glassmorphic Welcome Card ── */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-50/90 via-white to-slate-50 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-[#080c18] border border-emerald-200/80 dark:border-emerald-500/20 p-6 sm:p-7 shadow-lg dark:shadow-xl animate-stagger-up" style={{ animationDelay: "40ms" }}>
              <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1">
                    <Sparkles className="w-3 h-3" />
                    <span>
                      {isAdmin
                        ? language === "kh"
                          ? "SignMate AI · ផ្ទាំងគ្រប់គ្រងអ្នកគ្រប់គ្រង"
                          : "SignMate AI · Administrator Workspace"
                        : hasResearcherRole
                        ? language === "kh"
                          ? "SignMate AI · បន្ទប់ស្រាវជ្រាវកាយវិការដៃ"
                          : "SignMate AI · Hand Sign Researcher Workspace"
                        : language === "kh"
                        ? "SignMate AI · ស្ទូឌីយោគណនាកាយវិការដៃ"
                        : "SignMate AI · Hand Sign Detection Workspace"}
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
                          <span>{language === "kh" ? "ចាប់កាយវិការដៃ (Live)" : "Live Hand Detection"}</span>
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
                          <span>{language === "kh" ? "ចាប់កាយវិការដៃ (Live)" : "Live Hand Detection"}</span>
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
                          <span>{language === "kh" ? "ចាប់ផ្តើមចាប់កាយវិការដៃ" : "Start Hand Detection"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("media")}
                          className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "វិភាគរូបថត & វីដេអូ" : "Sign Photo & Video"}</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setActiveNavTab("vocabulary")}
                          className="rounded-xl text-xs border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "វចនានុក្រមកាយវិការដៃ" : "KSL Sign Dictionary"}</span>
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
                        {language === "kh" ? "សិទ្ធិស្រាវជ្រាវសកម្ម (Researcher Active)" : "Researcher Workspace"}
                      </span>
                      <Badge variant="outline" className="text-[9px] border-teal-500/40 text-teal-400 bg-teal-500/10">
                        Researcher Privileges
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === "kh"
                        ? "ចូលដំណើរការបន្ទប់ពិសោធន៍ AI បង្កើត Version សំណុំទិន្នន័យ និងចូលរួមវាយតម្លៃ Peer-Review"
                        : "Create dataset versions and participate in peer reviews."}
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
                className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group card-cinematic space-y-2.5 shadow-xs animate-stagger-up"
                style={{ animationDelay: "60ms" }}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Hand className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                    {language === "kh" ? "ចាប់កាយវិការដៃ (Live)" : "Live Hand Detection"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "ចាប់សន្លាក់ដៃ 21 ចំណុច និងបកប្រែកាយវិការផ្ទាល់" : "Real-time 21 hand landmarks detection & inference"}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setActiveNavTab("media")}
                className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 hover:border-cyan-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group card-cinematic space-y-2.5 shadow-xs animate-stagger-up"
                style={{ animationDelay: "140ms" }}
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-500 dark:group-hover:text-cyan-400 transition-colors">
                    {language === "kh" ? "វិភាគរូបថត & វីដេអូកាយវិការ" : "Sign Photo & Video"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "បញ្ចូលរូបថត ឬវីដេអូដើម្បីវិភាគកាយវិការដៃ" : "Upload photos or video clips for hand gesture analysis"}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setActiveNavTab("vocabulary")}
                className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 hover:border-amber-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group card-cinematic space-y-2.5 shadow-xs animate-stagger-up"
                style={{ animationDelay: "220ms" }}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-500 dark:group-hover:text-amber-400 transition-colors">
                    {language === "kh" ? "វចនានុក្រមកាយវិការដៃ" : "KSL Hand Sign Library"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "រៀនពាក្យកាយវិការខ្មែរ និងមើលគំរូដៃស្តង់ដារ" : "Learn core KSL signs with native audio & hand guides"}
                  </p>
                </div>
              </div>

              <div
                onClick={() => setActiveNavTab("text-to-sign")}
                className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-all cursor-pointer group card-cinematic space-y-2.5 shadow-xs animate-stagger-up"
                style={{ animationDelay: "300ms" }}
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 border border-indigo-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <Languages className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-500 dark:group-hover:text-indigo-400 transition-colors">
                    {language === "kh" ? "កាយវិការដៃ 3D (Text to Sign)" : "3D Hand Signer"}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {language === "kh" ? "បម្លែងអត្ថបទទៅជាកាយវិការដៃចលនា 3D" : "Convert text into expressive 3D hand signing motions"}
                  </p>
                </div>
              </div>
            </div>

            {/* ── 3D GESTURE SAMPLE PLAYGROUND (Side-by-Side: Info + VolumetricHologramHand) ── */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] p-5 sm:p-6 space-y-4 shadow-xs animate-stagger-up" style={{ animationDelay: "120ms" }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-500 dark:text-emerald-400">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === "kh" ? "អនុវត្តកាយវិការដៃ 3D ជាមួយ SignMate" : "SignMate Interactive 3D Hand Studio"}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {language === "kh"
                        ? "ស្វែងយល់ពីកាយវិការដៃ KSL ជាមួយនឹងគំរូដៃ 3D និងសំឡេងស្តង់ដារ"
                        : "Explore standard KSL signs with real-time 3D hand landmarks animation and native audio"}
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
                  <span>{language === "kh" ? "អនុវត្តកាយវិការដៃនេះក្នុង Studio" : "Practice Hand Sign in Studio"}</span>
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
                    className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200 cursor-pointer flex items-center gap-2 animate-count-up ${
                      selectedSampleIndex === idx
                        ? "bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20 scale-[1.02]"
                        : "bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white hover:scale-105"
                    }`}
                    style={{ animationDelay: `${idx * 40}ms` }}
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
                      {language === "kh" ? "មកដែលដឹង" : "Demo match"}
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
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleToggleFavorite(currentSample.english, { text_en: currentSample.english, text_kh: currentSample.khmer, notes: currentSample.categoryEn })}
                      className={`h-10 rounded-xl text-sm gap-2 border cursor-pointer font-semibold px-4 transition-all ${
                        isFavorite(currentSample.english) || isFavorite(currentSample.khmer)
                          ? "border-amber-500/50 text-amber-500 bg-amber-500/10 hover:bg-amber-500/20"
                          : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title={isFavorite(currentSample.english) || isFavorite(currentSample.khmer) ? "Remove from favorites" : "Save to favorites"}
                    >
                      <Bookmark className={`w-4 h-4 ${isFavorite(currentSample.english) || isFavorite(currentSample.khmer) ? "fill-amber-500" : ""}`} />
                      <span>
                        {isFavorite(currentSample.english) || isFavorite(currentSample.khmer)
                          ? (language === "kh" ? "បានរក្សាទុក" : "Saved")
                          : (language === "kh" ? "ចំណូលចិត្ត" : "Save Sign")}
                      </span>
                    </Button>
                  </div>
                </div>

                {/* Right: Embedded 3D Volumetric Hologram Hand (7 cols) */}
                <div className="lg:col-span-7 h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#030712] relative shadow-inner animate-stagger-up neon-glow-emerald" style={{ animationDelay: "200ms" }}>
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
              <div className="flex items-center justify-between pb-3 flex-wrap gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                  <span>{language === "kh" ? "ស្ថិតិវឌ្ឍនភាពការងារ" : "Workspace Analytics"}</span>
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsMeetingExtensionOpen(true)}
                    className="h-8 rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold gap-1.5 cursor-pointer shadow-xs"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>
                      {language === "kh"
                        ? "កម្មវិធីបន្ថែមសម្រាប់ការហៅវីដេអូ (Extension)"
                        : "Video Call Extension"}
                    </span>
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const report = {
                        generated_at: new Date().toISOString(),
                        user: user?.name || "SignMate Signer",
                        active_model: activeModel?.model_version || "Not loaded",
                        signs_recognized_count: history.length,
                        average_confidence_pct: avgConfidence,
                        saved_favorites_count: favoriteSigns.length,
                        recent_transcript: history.slice(0, 25),
                      };
                      const blob = new Blob([JSON.stringify(report, null, 2)], {
                        type: "application/json",
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "signmate-session-summary-report.json";
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success(
                        language === "kh"
                          ? "បានទាញយករបាយការណ៍សង្ខេបវគ្គសិក្សា"
                          : "Session summary report downloaded",
                      );
                    }}
                    className="h-8 rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>
                      {language === "kh"
                        ? "ទាញយករបាយការណ៍សង្ខេប"
                        : "Download Session Report"}
                    </span>
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between card-cinematic animate-stagger-up" style={{ animationDelay: "80ms" }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "កាយវិការបានស្គាល់" : "Signs Recognized"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-500 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Scan className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-slate-900 dark:text-white">{history.length}</span>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {language === "kh" ? "ក្នុងវគ្គបច្ចុប្បន្ន" : "Active session records"}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between card-cinematic animate-stagger-up" style={{ animationDelay: "160ms" }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "កម្រិតភាពជឿជាក់ជាមធ្យម" : "Avg Confidence"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-500 dark:text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform">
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

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between card-cinematic animate-stagger-up" style={{ animationDelay: "240ms" }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "វាក្យសព្ទស្តង់ដារ" : "KSL Vocabulary"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-500 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <BookOpen className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-3xl font-black text-slate-900 dark:text-white">{activeModel?.num_classes ?? "—"}</span>
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                      {language === "kh" ? "កាយវិការមូលដ្ឋាន" : "Standard signs library"}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800/90 shadow-xs flex flex-col justify-between card-cinematic animate-stagger-up" style={{ animationDelay: "320ms" }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      {language === "kh" ? "ម៉ាស៊ីន AI សកម្ម" : "Active AI Engine"}
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-purple-500/10 text-purple-500 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Cpu className="w-4 h-4" />
                    </div>
                  </div>
                  <div>
                    <span className="text-lg font-black text-slate-900 dark:text-white truncate block">
                      {activeModel?.model_version || "Not loaded"}
                    </span>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 mt-1 flex items-center gap-1 font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
                      {activeModel?.frame_window || 30} {language === "kh" ? "ស៊ុមបន្តគ្នា" : "Frame window"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Recent Translation Activity Feed ── */}
            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] p-5 sm:p-6 space-y-4 shadow-xs">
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
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const headers = ["time", "khmer", "english", "confidence_pct"];
                          const rows = history.map((h) => [
                            `"${(h.time || "").replace(/"/g, '""')}"`,
                            `"${(h.khmer || "").replace(/"/g, '""')}"`,
                            `"${(h.english || "").replace(/"/g, '""')}"`,
                            Math.round((h.confidence || 0) * 100),
                          ]);
                          const csv = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
                          const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `signmate-translation-transcript.csv`;
                          a.click();
                          URL.revokeObjectURL(url);
                          toast.success(language === "kh" ? "បានទាញយកប្រវត្តិបកប្រែ CSV" : "Translation transcript CSV exported");
                        }}
                        className="h-6 px-2 text-[10px] rounded-lg border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        {language === "kh" ? "ទាញយក CSV" : "Export CSV"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadSessionTranscript("markdown")}
                        className="h-6 px-2 text-[10px] rounded-lg border-slate-300 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 cursor-pointer"
                        title={language === "kh" ? "ទាញយកកំណត់ត្រាជា Markdown" : "Export session notes as Markdown"}
                      >
                        {language === "kh" ? "ទាញយក MD" : "Export MD"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => downloadSessionTranscript("json")}
                        className="h-6 px-2 text-[10px] rounded-lg border-slate-300 dark:border-slate-700 text-cyan-600 dark:text-cyan-400 cursor-pointer"
                        title={language === "kh" ? "ទាញយកជា JSON" : "Export session as JSON"}
                      >
                        {language === "kh" ? "ទាញយក JSON" : "Export JSON"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={handleClearHistory}
                        className="h-6 text-[10px] text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        {language === "kh" ? "សម្អាត" : "Clear"}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {history.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500 space-y-2">
                  <p>
                    {language === "kh"
                      ? "មិនទាន់មានប្រវត្តិបកប្រែទេ។ ចាប់ផ្តើមអនុវត្តក្នុង Detection Lab ឬជ្រើសរើសកាយវិការគំរូខាងក្រោម៖"
                      : "No recent activity yet. Start practicing in Detection Lab or try a sample gesture below:"}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    {[
                      { khmer: "ជំរាបសួរ", english: "Hello" },
                      { khmer: "អរគុណ", english: "Thank you" },
                      { khmer: "ស្រឡាញ់", english: "Love" },
                    ].map((sample) => (
                      <button
                        key={sample.english}
                        type="button"
                        onClick={() =>
                          recordHistoryItem({
                            khmer: sample.khmer,
                            english: sample.english,
                            confidence: 0.98,
                            mode: "camera",
                          })
                        }
                        className="px-2.5 py-1 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 hover:border-emerald-500/50 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                      >
                        {sample.khmer} ({sample.english})
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {history.map((item, idx) => (
                    <div key={item.id} className={`p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 card-cinematic space-y-2 animate-stagger-up`} style={{ animationDelay: `${idx * 60}ms` }}>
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
                            onClick={() =>
                              openFeedbackModal({
                                predictedLabel: item.english,
                                khmerLabel: item.khmer,
                                confidence: item.confidence,
                                modelVersion: activeModel?.model_version,
                                inputMode: item.mode,
                              })
                            }
                            className="h-8 w-8 text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 rounded-lg cursor-pointer"
                            title={language === "kh" ? "រាយការណ៍ ឬកែតម្រូវ" : "Report or correct translation"}
                          >
                            <Flag className="w-3.5 h-3.5" />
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
          <div className="space-y-6 animate-page-enter animate-stagger-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Hand className="w-6 h-6 text-emerald-500 dark:text-emerald-400" />
                  <span>{language === "kh" ? "ស្ទូឌីយោគណនាកាយវិការដៃ SignMate AI" : "SignMate AI Hand Detection Studio"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === "kh"
                    ? "តាមដានសន្លាក់ដៃ 21 ចំណុច និងបកប្រែកាយវិការដៃខ្មែរ (KSL) ក្នុងពេលជាក់ស្តែង"
                    : "Real-time 21-point hand landmark tracking and Khmer Sign Language inference"}
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsMeetingExtensionOpen(true)}
                  className="rounded-xl text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-bold gap-1.5 cursor-pointer shadow-xs"
                >
                  <Video className="w-3.5 h-3.5" />
                  <span>
                    {language === "kh"
                      ? "ប្រើក្នុងការហៅវីដេអូ (Meet / Zoom)"
                      : "Use in Video Call (Extension / PiP)"}
                  </span>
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

            <div
              ref={detectionStudioRef}
              className={`w-full transition-all ${
                isDetectionStudioFullscreen
                  ? "fixed inset-0 z-50 bg-slate-950 p-4 sm:p-6 overflow-y-auto flex flex-col justify-between"
                  : ""
              }`}
            >
              {isDetectionStudioFullscreen && (
                <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-sm font-bold text-white">
                      {language === "kh" ? "ទម្រង់ពេញអេក្រង់ (Studio Presenter Mode)" : "Studio Fullscreen Mode"}
                    </span>
                    <Badge variant="outline" className="text-xs border-emerald-500/40 text-emerald-400 bg-emerald-500/10 uppercase">
                      {detectionInputTab}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={toggleDetectionStudioFullscreen}
                    className="h-9 px-3 rounded-xl border-white/20 bg-white/10 text-white hover:bg-white/20 cursor-pointer text-xs font-semibold gap-1.5"
                  >
                    <Minimize className="h-4 w-4" />
                    <span>{language === "kh" ? "ចាកចេញពីពេញអេក្រង់ (ESC)" : "Exit Fullscreen (ESC)"}</span>
                  </Button>
                </div>
              )}

              <div className={`grid grid-cols-1 ${isDetectionStudioFullscreen ? "lg:grid-cols-12 gap-6 flex-1 items-start" : "lg:grid-cols-12 gap-6 w-full"}`}>
                {/* Left Column (7 cols): Input Area (Camera / Image / Video Tabs) */}
                <div className="lg:col-span-7 space-y-4">
                  <Tabs value={detectionInputTab} onValueChange={(v) => setDetectionInputTab(v as "camera" | "image" | "video")} className="w-full">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <TabsList className="grid flex-1 grid-cols-3 h-11 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1">
                        <TabsTrigger value="camera" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                          <Hand className="mr-2 h-4 w-4" /> {language === "kh" ? "កាមេរ៉ាចាប់ដៃ" : "Live Hand Camera"}
                        </TabsTrigger>
                        <TabsTrigger value="image" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                          <ImageIcon className="mr-2 h-4 w-4" /> {language === "kh" ? "រូបថតកាយវិការ" : "Hand Sign Photo"}
                        </TabsTrigger>
                        <TabsTrigger value="video" className="h-full data-[state=active]:bg-white dark:data-[state=active]:bg-slate-800 data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400 font-semibold text-xs sm:text-sm">
                          <Video className="mr-2 h-4 w-4" /> {language === "kh" ? "វីដេអូកាយវិការ" : "Hand Sign Video"}
                        </TabsTrigger>
                      </TabsList>

                      {/* Universal Fullscreen Button */}
                      <Button
                        type="button"
                        variant="outline"
                        onClick={toggleDetectionStudioFullscreen}
                        className="h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:text-emerald-500 hover:border-emerald-500/40 shrink-0 cursor-pointer shadow-xs gap-1.5"
                        title={
                          isDetectionStudioFullscreen
                            ? language === "kh" ? "ចាកចេញពីពេញអេក្រង់ (F)" : "Exit Fullscreen (F)"
                            : language === "kh" ? "ពង្រីកពេញអេក្រង់ (កាមេរ៉ា, រូបភាព, វីដេអូ)" : "Fullscreen Mode (Camera, Image, Video)"
                        }
                      >
                        {isDetectionStudioFullscreen ? (
                          <>
                            <Minimize className="h-4 w-4 text-emerald-500" />
                            <span className="text-xs font-semibold hidden md:inline">{language === "kh" ? "បង្រួម" : "Exit"}</span>
                          </>
                        ) : (
                          <>
                            <Maximize className="h-4 w-4" />
                            <span className="text-xs font-semibold hidden md:inline">{language === "kh" ? "ពេញអេក្រង់" : "Fullscreen"}</span>
                          </>
                        )}
                      </Button>
                    </div>

                    {/* Tab 1: Live Camera */}
                    <TabsContent value="camera" className="mt-0 outline-none">
                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] p-4 sm:p-5 shadow-sm">
                        <CameraPredictor
                          apiUrl={apiUrl}
                          accessToken={token || ""}
                          eventGate={eventGateRef.current}
                          onPrediction={handleLabPrediction}
                          onStatus={setLabStatus}
                          onHandPresence={handleCameraHandPresence}
                          sentenceTokens={labSentence}
                          sentenceKhmer={buildKhmerSentence(labSentence)}
                          sentenceEnglish={buildEnglishSentence(labSentence)}
                          onClearSentence={clearLabSentence}
                          onSpeakSentence={speakLabSentence}
                          onInjectDemoSign={(preset) => {
                            handleLabPrediction(
                              {
                                text: preset.text,
                                khmer_text: preset.khmer_text,
                                confidence: preset.confidence,
                                model: "signmate_preset",
                              },
                              { isManual: true, mode: "camera" }
                            );
                          }}
                          onExportTranscript={() => downloadSessionTranscript("markdown")}
                        />
                      </div>
                    </TabsContent>

                    {/* Tab 2: Image File Upload */}
                    <TabsContent value="image" className="mt-0 outline-none">
                      <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] shadow-sm overflow-hidden">
                        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                                {language === "kh" ? "ផ្ទុកឡើងរូបភាពកាយវិការ" : "Upload Gesture Image"}
                              </CardTitle>
                              <CardDescription className="text-xs text-slate-500">
                                {language === "kh" ? "ជ្រើសរើសរូបថតដៃជាទម្រង់ PNG ឬ JPG ដើម្បីវិភាគ" : "Select a PNG or JPG photo containing hand gestures to analyze"}
                              </CardDescription>
                            </div>
                            {labImagePreviewUrl && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => labImageInputRef.current?.click()}
                                className="h-8 px-2.5 rounded-lg text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-emerald-500 cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5 mr-1" />
                                <span>{language === "kh" ? "ប្តូររូបភាព" : "Change Image"}</span>
                              </Button>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4">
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
                            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[300px] bg-slate-50/50 dark:bg-slate-900/30">
                              <Loader2 className="h-10 w-10 text-emerald-500 animate-spin mb-3" />
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{labUploadStatus}</p>
                            </div>
                          ) : labImagePreviewUrl ? (
                            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center border border-slate-200 dark:border-slate-800 shadow-inner">
                              <img
                                src={labImagePreviewUrl}
                                alt="Uploaded gesture"
                                className="max-h-full max-w-full object-contain"
                              />
                              {labPrediction && (
                                <div className="absolute bottom-3 left-3 right-3 flex justify-center pointer-events-none">
                                  <div className="px-4 py-2 rounded-xl bg-slate-950/90 border border-emerald-500/50 backdrop-blur-md text-center shadow-lg">
                                    <p className="text-lg font-bold text-white">
                                      {labPrediction.khmer_text || labPrediction.text}
                                    </p>
                                    {labPrediction.khmer_text && (
                                      <p className="text-xs font-medium text-emerald-300">
                                        {labPrediction.text}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div
                              className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center justify-center min-h-[300px] bg-slate-50/50 dark:bg-slate-900/30 hover:border-emerald-500 cursor-pointer transition-colors"
                              onClick={() => labImageInputRef.current?.click()}
                            >
                              <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                                <Upload className="h-6 w-6" />
                              </div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {language === "kh" ? "ចុចដើម្បីផ្ទុកឡើងរូបភាព" : "Click to upload an image"}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">PNG, JPG, WEBP (Max 10MB)</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>

                    {/* Tab 3: Video File Upload */}
                    <TabsContent value="video" className="mt-0 outline-none">
                      <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] shadow-sm overflow-hidden">
                        <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80">
                          <div className="flex items-center justify-between">
                            <div>
                              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                                {language === "kh" ? "ផ្ទុកឡើងវីដេអូកាយវិការ" : "Upload Gesture Video"}
                              </CardTitle>
                              <CardDescription className="text-xs text-slate-500">
                                {language === "kh" ? "ជ្រើសរើសវីដេអូ MP4 ឬ WebM ដើម្បីស្រង់ទិន្នន័យ" : "Select an MP4 or WebM video recording of hand signs"}
                              </CardDescription>
                            </div>
                            {labVideoPreviewUrl && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => labVideoInputRef.current?.click()}
                                className="h-8 px-2.5 rounded-lg text-xs font-semibold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-emerald-500 cursor-pointer"
                              >
                                <Video className="w-3.5 h-3.5 mr-1" />
                                <span>{language === "kh" ? "ប្តូរវីដេអូ" : "Change Video"}</span>
                              </Button>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="pt-4">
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
                            <div className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-10 text-center flex flex-col items-center justify-center min-h-[300px] bg-slate-50/50 dark:bg-slate-900/30">
                              <Loader2 className="h-10 w-10 text-emerald-500 animate-spin mb-3" />
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{labUploadStatus}</p>
                            </div>
                          ) : labVideoPreviewUrl ? (
                            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black flex items-center justify-center border border-slate-200 dark:border-slate-800 shadow-inner">
                              <video
                                src={labVideoPreviewUrl}
                                controls
                                className="max-h-full max-w-full object-contain"
                              />
                              {labPrediction && (
                                <div className="absolute bottom-12 left-3 right-3 flex justify-center pointer-events-none">
                                  <div className="px-4 py-2 rounded-xl bg-slate-950/90 border border-emerald-500/50 backdrop-blur-md text-center shadow-lg">
                                    <p className="text-lg font-bold text-white">
                                      {labPrediction.khmer_text || labPrediction.text}
                                    </p>
                                    {labPrediction.khmer_text && (
                                      <p className="text-xs font-medium text-emerald-300">
                                        {labPrediction.text}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div
                              className="border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-6 sm:p-10 text-center flex flex-col items-center justify-center min-h-[300px] bg-slate-50/50 dark:bg-slate-900/30 hover:border-emerald-500 cursor-pointer transition-colors"
                              onClick={() => labVideoInputRef.current?.click()}
                            >
                              <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mb-3">
                                <Video className="h-6 w-6" />
                              </div>
                              <p className="text-sm font-bold text-slate-900 dark:text-white">
                                {language === "kh" ? "ចុចដើម្បីផ្ទុកឡើងវីដេអូ" : "Click to upload a video"}
                              </p>
                              <p className="text-xs text-slate-500 mt-1">MP4, WebM, MOV (Max 50MB)</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                </div>

                {/* Right Column (5 cols): Unified Live Translation Panel */}
                <div className="lg:col-span-5">
                  <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] shadow-sm flex flex-col h-full overflow-hidden">
                    <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Hand className="w-4 h-4 text-emerald-500 animate-pulse" />
                          <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                            {language === "kh" ? "លទ្ធផលស្គាល់កាយវិការដៃ" : "Hand Sign Recognition"}
                          </CardTitle>
                        </div>
                        <Badge
                          variant="outline"
                          className={
                            detectionInputTab === "camera"
                              ? cameraHasHand
                                ? labPrediction
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold"
                                  : "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/30 text-xs font-semibold animate-pulse"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 text-xs"
                              : Boolean(labPrediction)
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700 text-xs"
                          }
                        >
                          {detectionInputTab === "camera"
                            ? cameraHasHand
                              ? labPrediction
                                ? (language === "kh" ? "បានរកឃើញកាយវិការ" : "Hand Sign Recognized")
                                : (language === "kh" ? "កំពុងតាមដានដៃ (21 សន្លាក់)" : "Tracking Hand (21 Pts)")
                              : (language === "kh" ? "រង់ចាំដៃចូលក្នុងកាមេរ៉ា" : "Waiting for Hand")
                            : Boolean(labPrediction)
                              ? (language === "kh" ? "បានបកប្រែកាយវិការ" : "Sign Recognized")
                              : (language === "kh" ? "រង់ចាំរូបថត/វីដេអូដៃ" : "Waiting for Hand Media")}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-4 flex-grow flex flex-col gap-4">
                      {/* Primary Translation Hero */}
                      <div className="rounded-2xl p-5 border border-emerald-500/25 bg-gradient-to-b from-emerald-500/5 via-slate-500/5 to-transparent relative overflow-hidden flex flex-col justify-between min-h-[160px]">
                        {labPrediction?.category && (
                          <div className="absolute top-3 right-3">
                            <Badge variant="outline" className="text-[9px] uppercase font-mono tracking-wider bg-white/80 dark:bg-slate-900/80 border-slate-200 dark:border-slate-700 text-emerald-600 dark:text-emerald-400">
                              {labPrediction.category.replace("_", " ")}
                            </Badge>
                          </div>
                        )}

                        {(detectionInputTab === "camera" ? cameraHasHand && Boolean(labPrediction) : Boolean(labPrediction)) && labPrediction ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {labSentence.length > 1
                                  ? (language === "kh" ? "ប្រយោគពេញលេញ (Full Sentence)" : "Full Sentence")
                                  : (language === "kh" ? "កាយវិការដែលរកឃើញ (Detected Sign)" : "Detected Sign")}
                              </span>
                              {labSentence.length > 1 ? (
                                <Badge variant="outline" className="text-[9px] px-1.5 py-0 border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                                  {language === "kh" ? `${labSentence.length} ពាក្យផ្គុំគ្នា` : `${labSentence.length} signs combined`}
                                </Badge>
                              ) : (
                                <span className="text-[10px] text-slate-400 italic">
                                  {language === "kh" ? "ធ្វើកាយវិការបន្តដើម្បីបង្កើតប្រយោគ" : "Sign next to build sentence"}
                                </span>
                              )}
                            </div>

                            <div className="space-y-1">
                              <p className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                                {labSentence.length > 1
                                  ? (buildKhmerSentence(labSentence) || labPrediction.khmer_text || labPrediction.text)
                                  : (labPrediction.khmer_text || labPrediction.text)}
                              </p>
                            </div>

                            <div className="space-y-1 pt-1 border-t border-slate-200/60 dark:border-slate-800/60">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                {language === "kh" ? "អង់គ្លេស" : "English Translation"}
                              </span>
                              <p className="text-base sm:text-lg font-semibold text-emerald-600 dark:text-emerald-400 leading-snug">
                                {labSentence.length > 1
                                  ? (buildEnglishSentence(labSentence) || labPrediction.text)
                                  : labPrediction.text}
                              </p>
                            </div>

                            {labSentence.length > 1 && (
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/60 px-2.5 py-1 rounded-lg">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                  {language === "kh" ? "ពាក្យបច្ចុប្បន្ន:" : "Latest sign:"}
                                </span>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">{labPrediction.khmer_text || labPrediction.text}</span>
                                <span className="text-[10px] opacity-75">({Math.round(labPrediction.confidence * 100)}%)</span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center py-6 text-center text-slate-400 my-auto">
                            <Hand className={`h-8 w-8 mb-2 ${cameraHasHand ? "text-cyan-500 animate-pulse" : "text-slate-400 opacity-40"}`} />
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                              {detectionInputTab === "camera"
                                ? cameraHasHand
                                  ? (language === "kh" ? "បានរកឃើញដៃ — សូមធ្វើកាយវិការដៃដើម្បីបកប្រែ" : "Hand detected — perform a sign gesture")
                                  : (language === "kh" ? "សូមបង្ហាញដៃនៅមុខកាមេរ៉ាដើម្បីចាប់ផ្តើម" : "Show your hand to the camera to begin")
                                : (language === "kh" ? "សូមផ្ទុកឡើងរូបភាព ឬ វីដេអូដើម្បីបកប្រែ" : "Upload an image or video to translate")}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              {detectionInputTab === "camera"
                                ? (language === "kh" ? "ម៉ូដែល MediaPipe តាមដាន 21 សន្លាក់ដៃក្នុងពេលជាក់ស្តែង" : "MediaPipe 21 hand landmarks tracking in real-time")
                                : (language === "kh" ? "គាំទ្រទម្រង់រូបភាព PNG, JPG និង វីដេអូ MP4" : "Supports PNG, JPG images and MP4 videos")}
                            </p>
                          </div>
                        )}

                        {/* Sound & Action Toolbar */}
                        {(detectionInputTab === "camera" ? cameraHasHand && Boolean(labPrediction) : Boolean(labPrediction)) && labPrediction && (
                          <div className="flex items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                            {/* Audio Controls */}
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs gap-1.5 rounded-lg border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                                onClick={() => {
                                  const textToSpeak = labSentence.length > 1
                                    ? (buildKhmerSentence(labSentence) || labPrediction.khmer_text || labPrediction.text)
                                    : (labPrediction.khmer_text || labPrediction.text);
                                  void handleSpeak(textToSpeak, labPrediction.text, "khmer");
                                }}
                                title="Play Khmer audio"
                              >
                                <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                                <span className="font-bold text-[11px]">ខ្មែរ</span>
                              </Button>

                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs gap-1.5 rounded-lg border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                                onClick={() => {
                                  const textToSpeak = labSentence.length > 1
                                    ? (buildEnglishSentence(labSentence) || labPrediction.text)
                                    : labPrediction.text;
                                  void handleSpeak(labPrediction.khmer_text || labPrediction.text, textToSpeak, "english");
                                }}
                                title="Play English audio"
                              >
                                <Volume2 className="h-3.5 w-3.5 text-cyan-500" />
                                <span className="font-bold text-[11px]">EN</span>
                              </Button>

                              {labSentence.length > 0 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={clearLabSentence}
                                  className="h-7 px-2 text-[10px] text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer gap-1"
                                  title={language === "kh" ? "សម្អាតប្រយោគ" : "Clear sentence"}
                                >
                                  <X className="w-3 h-3" />
                                  <span>{language === "kh" ? "សម្អាត" : "Clear"}</span>
                                </Button>
                              )}
                            </div>

                            {/* Action Icons */}
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                                onClick={copyLabPrediction}
                                title="Copy translation"
                              >
                                {labCopied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                              </Button>

                              <Button
                                variant="ghost"
                                size="icon"
                                className={`h-7 w-7 rounded-lg cursor-pointer ${
                                  isFavorite(labPrediction.text)
                                    ? "text-amber-500 hover:text-amber-600 bg-amber-500/10"
                                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                                }`}
                                onClick={() => void handleToggleFavorite(labPrediction.text, { text_en: labPrediction.text, text_kh: labPrediction.khmer_text, notes: labPrediction.category })}
                                title={isFavorite(labPrediction.text) ? "Remove from saved signs" : "Save sign to favorites"}
                              >
                                <Bookmark className={`h-3.5 w-3.5 ${isFavorite(labPrediction.text) ? "fill-amber-500" : ""}`} />
                              </Button>

                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                onClick={() => {
                                  openFeedbackModal({
                                    predictedLabel: labPrediction.text,
                                    khmerLabel: labPrediction.khmer_text,
                                    confidence: labPrediction.confidence,
                                    modelVersion: labPrediction.model,
                                    inputMode: detectionInputTab,
                                  });
                                }}
                                title="Report incorrect translation"
                              >
                                <Flag className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Confidence Meter */}
                      {(detectionInputTab === "camera" ? cameraHasHand && Boolean(labPrediction) : Boolean(labPrediction)) && labPrediction && (
                        <div className="space-y-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500 font-medium">{language === "kh" ? "ភាពជឿជាក់លើការស្គាល់" : "Recognition Confidence"}</span>
                            <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {(labPrediction.confidence * 100).toFixed(1)}%
                            </span>
                          </div>
                          <Progress value={labPrediction.confidence * 100} className="h-1.5 bg-slate-200 dark:bg-slate-800" />
                          <div className="flex items-center justify-between pt-0.5 text-[10px] text-slate-400">
                            <span>{language === "kh" ? "ម៉ូដែល AI" : "AI Model"}</span>
                            <span className="font-mono">{labPrediction.model || activeModel?.model_version || "signmate-kh-v1"}</span>
                          </div>
                        </div>
                      )}

                      {/* Sentence Sequence & Export Actions */}
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-emerald-500" />
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                              {language === "kh" ? "ប្រយោគបន្តគ្នា" : "Sentence Stream"}
                            </span>
                            {labSentence.length > 0 && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold">
                                {labSentence.length}
                              </Badge>
                            )}
                          </div>

                          {labSentence.length > 0 && (
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isSavingSentence}
                                onClick={saveLabSentenceToHistory}
                                className="h-6 px-2 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 cursor-pointer gap-1"
                                title={language === "kh" ? "រក្សាទុកប្រយោគក្នុងប្រវត្តិ" : "Save sentence to history"}
                              >
                                <Save className="h-3 w-3" />
                                <span className="hidden sm:inline">{language === "kh" ? "រក្សាទុក" : "Save"}</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={popSentenceToken}
                                className="h-6 px-1.5 text-[10px] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer gap-1"
                                title={language === "kh" ? "លុបកាយវិការចុងក្រោយ" : "Undo last sign"}
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span className="hidden sm:inline">{language === "kh" ? "ថយក្រោយ" : "Undo"}</span>
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={copyLabSentence}
                                className="h-6 px-1.5 text-[10px] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer gap-1"
                                title={language === "kh" ? "ចម្លងប្រយោគ" : "Copy sentence"}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={downloadLabSentenceSrt}
                                className="h-6 px-1.5 text-[10px] font-semibold text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 cursor-pointer"
                                title="Export Subtitles (.SRT)"
                              >
                                .SRT
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => downloadSessionTranscript("markdown")}
                                className="h-6 px-1.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                                title="Export Notes (.MD)"
                              >
                                .MD
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={clearLabSentence}
                                className="h-6 w-6 text-slate-400 hover:text-rose-500 cursor-pointer"
                                title={language === "kh" ? "សម្អាតប្រយោគ" : "Clear all"}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {labSentence.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {labSentence.map((word, i) => (
                              <span
                                key={`${word.text}-${i}`}
                                className="group inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 transition-colors shadow-2xs"
                              >
                                <span className="text-[10px] opacity-60 font-mono">#{i + 1}</span>
                                <span>{word.khmer_text || word.text}</span>
                                {word.khmer_text && word.khmer_text !== word.text && (
                                  <span className="text-[10px] opacity-75">({word.text})</span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => removeSentenceToken(i)}
                                  className="ml-0.5 text-emerald-600 dark:text-emerald-400 hover:text-rose-500 hover:bg-rose-500/10 rounded p-0.5 transition-colors cursor-pointer"
                                  title={language === "kh" ? `លុប "${word.text}"` : `Remove "${word.text}"`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-[11px] text-slate-400">
                              {language === "kh"
                                ? "កាយវិការដែលរកឃើញនឹងផ្គុំជាប្រយោគដោយស្វ័យប្រវត្តិ។ សាកល្បងគំរូ CADT20៖"
                                : "Detected signs will accumulate here. Test with CADT20 presets:"}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {CADT20_SAMPLE_PRESETS.map((preset) => (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    const tokens = preset.tokens.map((t) => ({
                                      text: t.text,
                                      khmer_text: t.khmer_text,
                                      confidence: 0.95,
                                      model: "cadt20_v1",
                                    }));
                                    setLabSentence(tokens);
                                    setLabPrediction(tokens[tokens.length - 1]);
                                    recordHistoryItem({
                                      khmer: preset.tokens.map((t) => t.khmer_text).join(" "),
                                      english: preset.tokens.map((t) => t.text).join(" "),
                                      confidence: 0.95,
                                      mode: "camera",
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-600 dark:hover:text-emerald-400 border border-slate-200 dark:border-slate-700 shadow-2xs transition-colors cursor-pointer"
                                >
                                  {language === "kh" ? preset.labelKh : preset.labelEn}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Recent Predictions History (Render ONLY when history has items) */}
                      {history.length > 0 && (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-2">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            <span>{language === "kh" ? "ប្រវត្តិថ្មីៗ" : "Recent Detections"}</span>
                          </div>
                          <div className="space-y-1.5 max-h-[130px] overflow-y-auto pr-1">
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
                      )}
                    </CardContent>

                    <CardFooter className="pt-2 pb-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between bg-slate-50/30 dark:bg-slate-900/20">
                      <span role="status" aria-live="polite">{labStatus}</span>
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">21 Landmarks / Real-time</span>
                    </CardFooter>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW C: IN-DASHBOARD MEDIA TRANSLATE (activeNavTab === "media")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "media" && (
          <div className="space-y-6 animate-page-enter animate-stagger-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <Video className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />
                  <span>{language === "kh" ? "វិភាគរូបថត & វីដេអូកាយវិការដៃ" : "Sign Photo & Video Studio"}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === "kh"
                    ? "បញ្ចូលរូបថត ឬវីដេអូកាយវិការដៃ ដើម្បីដំណើរការស្គាល់កាយវិការដោយប្រព័ន្ធ AI SignMate"
                    : "Upload hand sign photos or videos for AI gesture recognition and Khmer Sign Language translation"}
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

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526] p-5 sm:p-6 space-y-5 shadow-xs">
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
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => void handleSpeak(mediaResult.khmer_text || mediaResult.text, mediaResult.text, "khmer")}
                      className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white gap-1.5 cursor-pointer font-semibold"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> {language === "kh" ? "ចាក់សំឡេង" : "Speak"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void handleToggleFavorite(mediaResult.text, { text_en: mediaResult.text, text_kh: mediaResult.khmer_text, notes: "Media prediction" })}
                      className={`rounded-xl text-xs gap-1.5 border cursor-pointer ${
                        isFavorite(mediaResult.text)
                          ? "border-amber-500/50 text-amber-500 bg-amber-500/10"
                          : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      }`}
                      title={isFavorite(mediaResult.text) ? "Remove favorite" : "Bookmark sign"}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isFavorite(mediaResult.text) ? "fill-amber-500" : ""}`} />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        openFeedbackModal({
                          predictedLabel: mediaResult.text,
                          khmerLabel: mediaResult.khmer_text,
                          confidence: mediaResult.confidence,
                          modelVersion: mediaResult.model,
                          inputMode: mediaFileType,
                        });
                      }}
                      className="rounded-xl text-xs gap-1.5 border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      title="Report issue or suggest correction"
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "រាយការណ៍" : "Report"}</span>
                    </Button>
                  </div>
                </div>
              )}

              {sentenceResult && (
                <div className="space-y-4">
                  {/* Synced Video Preview Player with Live Bilingual Subtitle Overlay */}
                  {mediaPreviewUrl && mediaFileType === "video" && (
                    <div className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-slate-950 aspect-video max-h-[380px] w-full mx-auto shadow-xl">
                      <video
                        src={mediaPreviewUrl}
                        controls
                        playsInline
                        className="w-full h-full object-contain"
                      />
                      {/* Floating Closed-Caption Subtitle Overlay on Video */}
                      <div className="absolute bottom-12 left-4 right-4 flex justify-center pointer-events-none">
                        <div className="max-w-xl w-full rounded-xl bg-slate-950/90 border border-purple-500/40 backdrop-blur-md px-4 py-2.5 text-center shadow-2xl">
                          <p className="text-base sm:text-lg font-extrabold text-white drop-shadow">
                            {sentenceResult.khmer_sentence || sentenceResult.khmer_text || sentenceResult.text}
                          </p>
                          <p className="text-xs sm:text-sm font-semibold text-purple-300 mt-0.5">
                            {sentenceResult.sentence || sentenceResult.text}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="p-5 rounded-2xl bg-gradient-to-r from-purple-50 via-white to-slate-50 dark:from-purple-950/40 dark:via-slate-900/80 dark:to-slate-900 border border-purple-200 dark:border-purple-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-purple-600 dark:text-purple-400">
                        {language === "kh" ? "លទ្ធផលការវិភាគប្រយោគបន្ត (Sentence)" : "Continuous Sentence Result"}
                      </span>
                      <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                        {sentenceResult.khmer_sentence || sentenceResult.khmer_text || sentenceResult.text}
                      </h3>
                      <p className="text-xs text-purple-600 dark:text-purple-300 font-medium">
                        {sentenceResult.sentence || sentenceResult.text}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] border-purple-500/30 text-purple-600 dark:text-purple-400">
                          {Math.round(sentenceResult.confidence * 100)}% Confidence
                        </Badge>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          ({sentenceResult.processed_frames} video frames decoded)
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        onClick={() =>
                          void handleSpeak(
                            sentenceResult.khmer_sentence || sentenceResult.khmer_text || sentenceResult.text,
                            sentenceResult.sentence || sentenceResult.text,
                            "khmer"
                          )
                        }
                        className="rounded-xl text-xs bg-purple-600 hover:bg-purple-500 text-white gap-1.5 cursor-pointer font-semibold"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> {language === "kh" ? "ចាក់សំឡេង" : "Speak"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const srt = exportSentenceToSrt([
                            {
                              text: sentenceResult.sentence || sentenceResult.text,
                              khmer_text: sentenceResult.khmer_sentence || sentenceResult.khmer_text,
                              confidence: sentenceResult.confidence,
                              start_sec: 0,
                              end_sec: Math.max(2, Math.round((sentenceResult.processed_frames || 30) / 15)),
                            },
                          ]);
                          const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url;
                          a.download = `signmate-video-subtitle-${Date.now()}.srt`;
                          a.click();
                          URL.revokeObjectURL(url);
                          toast.success(
                            language === "kh"
                              ? "បានទាញយកអក្សររត់វីដេអូ (.SRT)"
                              : "Downloaded video subtitle (.SRT)"
                          );
                        }}
                        className="rounded-xl text-xs gap-1.5 border-purple-300 dark:border-purple-500/40 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/30 cursor-pointer"
                        title={language === "kh" ? "ទាញយកអក្សររត់ (.SRT)" : "Download .SRT Subtitle"}
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>.SRT</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          openFeedbackModal({
                            predictedLabel: sentenceResult.sentence || sentenceResult.text,
                            khmerLabel: sentenceResult.khmer_sentence || sentenceResult.khmer_text,
                            confidence: sentenceResult.confidence,
                            modelVersion: "sentence-model",
                            inputMode: "video",
                          });
                        }}
                        className="rounded-xl text-xs gap-1.5 border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        title="Report issue or suggest correction"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{language === "kh" ? "រាយការណ៍" : "Report"}</span>
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW D: IN-DASHBOARD TEXT TO SIGN (activeNavTab === "text-to-sign")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "text-to-sign" && (
          <div className="space-y-6 animate-page-enter animate-stagger-up">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                  <Languages className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
                  <span>{language === "kh" ? "បកប្រែអត្ថបទទៅជាកាយវិការ" : "Text to Sign Translation"}</span>
                  <Badge variant="outline" className="text-xs bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30">
                    {language === "kh" ? "ទ្វេទិស (Bidirectional)" : "Bidirectional"}
                  </Badge>
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                  {language === "kh"
                    ? "បញ្ចូលពាក្យជាភាសាខ្មែរ ឬអង់គ្លេស ដើម្បីទស្សនាវីដេអូបង្ហាញកាយវិការភាសាសញ្ញាខ្មែរ (KSL) ផ្លូវការ"
                    : "Translate typed Khmer or English text into verified Cambodian Sign Language (KSL) video demonstrations"}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                {(roles.includes("admin") || roles.includes("researcher")) && (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => openUploadClipModal()}
                    className="rounded-xl text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer shadow-sm gap-1.5 h-8"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{language === "kh" ? "ផ្ទុកឡើងវីដេអូកាយវិការ" : "Upload Sign Clip"}</span>
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveNavTab("dashboard")}
                  className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 h-8 cursor-pointer"
                >
                  ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                </Button>
              </div>
            </div>

            {/* Main Interactive Translation Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column (Input & Controls) */}
              <div className="lg:col-span-5 space-y-4">
                <Card className="rounded-3xl border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0e1526] shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                        <span>{language === "kh" ? "បញ្ចូលអត្ថបទ" : "Enter Text"}</span>
                      </span>
                      <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                        {language === "kh" ? "ខ្មែរ / English" : "Khmer / English"}
                      </span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {language === "kh"
                        ? "វាយបញ្ចូលពាក្យ ឬចុចជ្រើសរើសពាក្យគំរូខាងក្រោម"
                        : "Type a phrase or pick from the sample suggestions below"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleRenderTextToSign();
                      }}
                      className="space-y-3"
                    >
                      <div className="relative">
                        <Input
                          value={textToSignInput}
                          onChange={(e) => setTextToSignInput(e.target.value)}
                          placeholder={language === "kh" ? "ឧ. សួស្តី, អរគុណ, ម្តាយ..." : "e.g. Hello, Thank you, Mother..."}
                          className="h-12 pl-4 pr-10 rounded-2xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder:text-slate-400 focus-visible:ring-indigo-500 text-sm font-medium"
                        />
                        {textToSignInput && (
                          <button
                            type="button"
                            onClick={() => {
                              setTextToSignInput("");
                              setRenderedSignResult(null);
                            }}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="submit"
                          disabled={isRenderingSign || !textToSignInput.trim()}
                          className="flex-1 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/20 cursor-pointer gap-2"
                        >
                          {isRenderingSign ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>{language === "kh" ? "កំពុងស្វែងរក..." : "Searching Clip..."}</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4 fill-current" />
                              <span>{language === "kh" ? "បង្ហាញកាយវិការ" : "Demonstrate Sign"}</span>
                            </>
                          )}
                        </Button>
                        {textToSignInput && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void handleSpeak(textToSignInput, textToSignInput, /[\u1780-\u17FF]/.test(textToSignInput) ? "khmer" : "english")}
                            className="h-11 px-3 rounded-xl border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-indigo-500 hover:bg-indigo-500/10 cursor-pointer"
                            title={language === "kh" ? "ស្តាប់សំឡេង" : "Listen to audio"}
                          >
                            <Volume2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </form>

                    {/* Quick Suggestion Chips */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {language === "kh" ? "ពាក្យគំរូពេញនិយម (Quick Samples)" : "Popular Samples"}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { kh: "សួស្តី", en: "Hello" },
                          { kh: "អរគុណ", en: "Thank You" },
                          { kh: "ម្តាយ", en: "Mother" },
                          { kh: "ឪពុកម្តាយ", en: "Parents" },
                          { kh: "គ្រួសារ", en: "Family" },
                          { kh: "បាទ", en: "Yes" },
                          { kh: "ទេ", en: "No" },
                          { kh: "ល្អឥតខ្ចោះ", en: "Perfect" },
                          { kh: "លាហើយ", en: "Goodbye" },
                          { kh: "អារម្មណ៍", en: "Emotion" },
                          { kh: "ឯកោ", en: "Lonely" },
                          { kh: "អាណិត", en: "Pity" },
                          { kh: "បងប្អូនជីដូនមួយ", en: "Cousin" },
                        ].map((sample) => (
                          <button
                            key={sample.en}
                            type="button"
                            onClick={() => void handleRenderTextToSign(language === "kh" ? sample.kh : sample.en)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              textToSignInput.trim().toLowerCase() === (language === "kh" ? sample.kh : sample.en).toLowerCase()
                                ? "bg-indigo-500 text-white border-indigo-500 shadow-xs"
                                : "bg-slate-100/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-500/40 hover:text-indigo-600 dark:hover:text-indigo-400"
                            }`}
                          >
                            {language === "kh" ? sample.kh : sample.en}
                          </button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Info Card */}
                <div className="p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/20 text-xs text-slate-600 dark:text-slate-400 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-indigo-600 dark:text-indigo-400">
                    <Hand className="w-4 h-4" />
                    <span>{language === "kh" ? "អំពីការបកប្រែជាកាយវិការ" : "About Text to Sign"}</span>
                  </div>
                  <p className="leading-relaxed">
                    {language === "kh"
                      ? "SignMate ប្រើប្រាស់ឃ្លីបវីដេអូកាយវិការដែលត្រូវបានផ្ទៀងផ្ទាត់ដោយអ្នកជំនាញភាសាសញ្ញាខ្មែរ ដើម្បីធានាបាននូវភាពត្រឹមត្រូវខ្ពស់បំផុត។ អ្នកអាចទស្សនាវីដេអូ និងអនុវត្តកាយវិការតាមកាមេរ៉ាផ្ទាល់។"
                      : "SignMate utilizes expert-reviewed Cambodian Sign Language video recordings to guarantee morphological and semantic accuracy. You can watch the clip and immediately transition to the camera lab to practice."}
                  </p>
                </div>
              </div>

              {/* Right Column (Video Player & Sign Display) */}
              <div className="lg:col-span-7 space-y-4">
                <Card className="rounded-3xl border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0e1526] overflow-hidden shadow-sm">
                  <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <CardTitle className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Video className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                        <span>{language === "kh" ? "វីដេអូកាយវិការបង្ហាញ" : "Demonstration Clip"}</span>
                      </CardTitle>
                      {renderedSignResult && (renderedSignResult.supported || (renderedSignResult.segments?.length || renderedSignResult.playlist?.length || 0) > 0) && (
                        (renderedSignResult.segments?.length || renderedSignResult.playlist?.length || 0) > 1 ? (
                          <Badge className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30 text-[10px] font-semibold flex items-center gap-1">
                            <Film className="w-3 h-3" />
                            <span>
                              {language === "kh"
                                ? `បញ្ជីចាក់ប្រយោគ (${renderedSignResult.segments?.length || renderedSignResult.playlist?.length || 0} កាយវិការ)`
                                : `Sentence Playlist (${renderedSignResult.segments?.length || renderedSignResult.playlist?.length || 0} Signs)`}
                            </span>
                          </Badge>
                        ) : (
                          <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{language === "kh" ? "ផ្ទៀងផ្ទាត់រួច" : "Verified KSL Clip"}</span>
                          </Badge>
                        )
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-5 space-y-4">
                    {(() => {
                      const playlistClips = renderedSignResult?.segments || renderedSignResult?.playlist || [];
                      const hasClips = playlistClips.length > 0;
                      const hasUnmatched = !!(
                        renderedSignResult?.unsupported_text ||
                        (renderedSignResult?.unmatched_tokens && renderedSignResult.unmatched_tokens.length > 0)
                      );
                      const unmatchedWords =
                        renderedSignResult?.unmatched_tokens && renderedSignResult.unmatched_tokens.length > 0
                          ? renderedSignResult.unmatched_tokens
                          : renderedSignResult?.unsupported_text
                          ? renderedSignResult.unsupported_text.split(" ").filter(Boolean)
                          : [];

                      return renderedSignResult && (renderedSignResult.supported || hasClips) && activeClipUrl ? (
                        <div className="space-y-4">
                          <div className="relative aspect-video rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-inner flex items-center justify-center">
                            {isVideoLoading ? (
                              <div className="flex flex-col items-center justify-center gap-2 text-indigo-400">
                                <Loader2 className="w-8 h-8 animate-spin" />
                                <span className="text-xs text-slate-400 font-medium">
                                  {language === "kh" ? "កំពុងផ្ទុកវីដេអូ..." : "Loading video demonstration..."}
                                </span>
                              </div>
                            ) : videoLoadError ? (
                              <div className="flex flex-col items-center justify-center gap-2 p-4 text-center">
                                <AlertCircle className="w-8 h-8 text-rose-500" />
                                <span className="text-xs text-slate-400">
                                  {language === "kh" ? "មិនអាចផ្ទុកវីដេអូបានទេ" : "Could not load video clip"}
                                </span>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => void handleRenderTextToSign(textToSignInput)}
                                  className="text-xs h-7 rounded-lg mt-1 cursor-pointer"
                                >
                                  {language === "kh" ? "ព្យាយាមម្តងទៀត" : "Try Again"}
                                </Button>
                              </div>
                            ) : (
                              <video
                                key={videoBlobUrl || activeClipUrl}
                                src={
                                  videoBlobUrl ||
                                  (activeClipUrl.startsWith("http")
                                    ? activeClipUrl
                                    : `${apiUrl}${activeClipUrl}`)
                                }
                                controls
                                autoPlay
                                loop={playlistClips.length <= 1 ? isPlaylistLooping : false}
                                playsInline
                                onEnded={handleClipEnded}
                                onError={() => setVideoLoadError(true)}
                                className="w-full h-full object-contain"
                              />
                            )}
                          </div>

                          {/* Sequential Playlist Controls (when playlist has multiple clips) */}
                          {playlistClips.length > 1 && (
                            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                  {language === "kh" ? "កាយវិការ" : "Clip"}
                                </span>
                                <Badge variant="outline" className="font-mono text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30">
                                  {playlistIndex + 1} / {playlistClips.length}
                                </Badge>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {/* Previous */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={playlistIndex <= 0}
                                  onClick={() => setPlaylistIndex((prev) => Math.max(0, prev - 1))}
                                  className="h-8 px-2.5 text-xs rounded-xl cursor-pointer"
                                  title={language === "kh" ? "កាយវិការមុន" : "Previous sign"}
                                >
                                  <SkipBack className="w-3.5 h-3.5 mr-1" />
                                  <span className="hidden sm:inline">{language === "kh" ? "មុន" : "Prev"}</span>
                                </Button>

                                {/* Replay */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setPlaylistIndex(0)}
                                  className="h-8 px-2.5 text-xs rounded-xl cursor-pointer"
                                  title={language === "kh" ? "លេងឡើងវិញពីដើម" : "Replay sentence from start"}
                                >
                                  <RotateCcw className="w-3.5 h-3.5 mr-1" />
                                  <span className="hidden sm:inline">{language === "kh" ? "ឡើងវិញ" : "Restart"}</span>
                                </Button>

                                {/* Next */}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={playlistIndex >= playlistClips.length - 1}
                                  onClick={() => setPlaylistIndex((prev) => Math.min(playlistClips.length - 1, prev + 1))}
                                  className="h-8 px-2.5 text-xs rounded-xl cursor-pointer"
                                  title={language === "kh" ? "កាយវិការបន្ទាប់" : "Next sign"}
                                >
                                  <span className="hidden sm:inline">{language === "kh" ? "បន្ទាប់" : "Next"}</span>
                                  <SkipForward className="w-3.5 h-3.5 ml-1" />
                                </Button>

                                {/* Loop Toggle */}
                                <Button
                                  size="sm"
                                  variant={isPlaylistLooping ? "secondary" : "ghost"}
                                  onClick={() => setIsPlaylistLooping((prev) => !prev)}
                                  className={`h-8 px-2.5 text-xs rounded-xl cursor-pointer gap-1 ${
                                    isPlaylistLooping ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-500/30" : "text-slate-400"
                                  }`}
                                  title={
                                    isPlaylistLooping
                                      ? (language === "kh" ? "កំពុងចាក់វិលជុំ" : "Loop enabled")
                                      : (language === "kh" ? "មិនចាក់វិលជុំ" : "Loop disabled")
                                  }
                                >
                                  <Repeat className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">{language === "kh" ? "វិលជុំ" : "Loop"}</span>
                                </Button>
                              </div>
                            </div>
                          )}

                          {/* Sentence Word Sequence Timeline Chips */}
                          {playlistClips.length > 1 && (
                            <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-800/80">
                              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                <span className="flex items-center gap-1.5">
                                  <Film className="w-3.5 h-3.5 text-indigo-500" />
                                  <span>{language === "kh" ? "លំដាប់ពាក្យក្នុងប្រយោគ (ចុចដើម្បីផ្លោះ):" : "Sentence Signs Sequence (click to jump):"}</span>
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {isPlaylistLooping ? (language === "kh" ? "ចាក់បន្តបន្ទាប់" : "Auto-advance") : ""}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-2 pt-1">
                                {playlistClips.map((item, idx) => {
                                  const isActive = playlistIndex === idx;
                                  return (
                                    <button
                                      key={`${item.phrase_id}-${idx}`}
                                      type="button"
                                      onClick={() => setPlaylistIndex(idx)}
                                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                                        isActive
                                          ? "bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/25 scale-[1.03] ring-2 ring-indigo-400/40"
                                          : "bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-800"
                                      }`}
                                    >
                                      <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${isActive ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-500"}`}>
                                        #{idx + 1}
                                      </span>
                                      <span lang="km">{item.text_kh}</span>
                                      <span className={`text-[11px] font-normal ${isActive ? "text-indigo-100" : "text-slate-400"}`}>
                                        {item.text_en}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Uncataloged Words Warning Banner */}
                          {hasUnmatched && (
                            <div className="flex items-start sm:items-center gap-2 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-amber-500" />
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold">
                                  {language === "kh"
                                    ? "ពាក្យដែលមិនទាន់មានវីដេអូកាយវិការ:"
                                    : "Words without recorded sign clip:"}
                                </span>
                                {unmatchedWords.map((tok, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="outline"
                                    className="bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30 text-[10px] font-mono px-2 py-0.5"
                                  >
                                    {tok}
                                  </Badge>
                                ))}
                                <span className="text-[11px] opacity-75">
                                  {language === "kh" ? "(ប្រព័ន្ធចាក់កាយវិការដែលមាន)" : "(playing available signs)"}
                                </span>
                              </div>
                            </div>
                          )}

                        {/* Sign Details Banner */}
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div>
                            <div className="flex items-baseline gap-2.5">
                              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
                                {activePlaylistItem ? activePlaylistItem.text_kh : renderedSignResult.khmer_text}
                              </span>
                              <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                                {activePlaylistItem ? activePlaylistItem.text_en : renderedSignResult.text}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {language === "kh" ? "លេខកូដកាយវិការ: " : "Phrase ID: "}
                              <code className="text-xs bg-slate-200 dark:bg-slate-800 px-1 py-0.5 rounded text-indigo-500">
                                {activePlaylistItem ? activePlaylistItem.phrase_id : renderedSignResult.phrase_id}
                              </code>
                            </p>
                            {renderedSignResult.is_sentence && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 italic">
                                <span className="font-medium not-italic">{language === "kh" ? "ប្រយោគពេញលេញ: " : "Full sentence: "}</span>
                                {language === "kh" ? renderedSignResult.khmer_text : renderedSignResult.text}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const khText = activePlaylistItem ? activePlaylistItem.text_kh : renderedSignResult.khmer_text;
                                const enText = activePlaylistItem ? activePlaylistItem.text_en : renderedSignResult.text;
                                void handleSpeak(khText, enText, language === "kh" ? "khmer" : "english");
                              }}
                              className="rounded-xl text-xs h-9 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer gap-1.5"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-indigo-500" />
                              <span>{language === "kh" ? "ស្តាប់សំឡេង" : "Voice"}</span>
                            </Button>

                            <Button
                              size="sm"
                              onClick={() => {
                                const practiceText = activePlaylistItem ? activePlaylistItem.text_kh : renderedSignResult.khmer_text;
                                setTargetPracticeSign(practiceText);
                                setHasMatchedTarget(false);
                                setActiveNavTab("detection");
                              }}
                              className="rounded-xl text-xs h-9 bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer gap-1.5 font-semibold shadow-xs"
                            >
                              <Target className="w-3.5 h-3.5" />
                              <span>{language === "kh" ? "អនុវត្តតាមកាមេរ៉ា" : "Practice Live"}</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : renderedSignResult && !renderedSignResult.supported ? (
                      <div className="space-y-4">
                        <div className="aspect-video w-full rounded-2xl overflow-hidden border border-indigo-500/30 bg-[#030712] relative">
                          <VolumetricHologramHand
                            signKey={textToSignInput}
                            signKhmer={textToSignInput}
                            signEnglish={textToSignInput || "Sign Preview"}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-center space-y-2.5">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-emerald-500" />
                            <span>
                              {language === "kh"
                                ? "កំពុងបង្ហាញតាមរយៈ 3D Hologram (មិនទាន់មានវីដេអូ MP4)"
                                : "Showing Interactive 3D Hologram (No MP4 Clip Uploaded Yet)"}
                            </span>
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                            {language === "kh"
                              ? `មិនទាន់មានវីដេអូថតផ្ទាល់សម្រាប់ពាក្យ "${textToSignInput}" នៅឡើយទេ ប៉ុន្តែអ្នកអាចបង្វិលមើលគំរូដៃ 3D Hologram ខាងលើបាន 360°។`
                              : `No recorded MP4 clip found for "${textToSignInput}" yet — rendering live 3D Hologram Hand synthesis above.`}
                          </p>
                          <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                            {(roles.includes("admin") || roles.includes("researcher")) && (
                              <Button
                                size="sm"
                                onClick={() => openUploadClipModal(textToSignInput)}
                                className="rounded-xl text-xs bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer gap-1.5 font-semibold h-8"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>
                                  {language === "kh"
                                    ? `ផ្ទុកឡើងវីដេអូសម្រាប់ "${textToSignInput}"`
                                    : `Upload Demonstration Clip for "${textToSignInput}"`}
                                </span>
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (apiSignPhrases.length > 0) {
                                  void handleRenderTextToSign(language === "kh" ? apiSignPhrases[0].text_kh : apiSignPhrases[0].text_en);
                                }
                              }}
                              className="rounded-xl text-xs h-8 border-slate-200 dark:border-slate-800 cursor-pointer"
                            >
                              {language === "kh" ? "បង្ហាញពាក្យគំរូដំបូង" : "Show first available sign"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-800 bg-[#030712] relative">
                          <VolumetricHologramHand
                            signKey={textToSignInput || "hello"}
                            signKhmer={textToSignInput || "ជំរាបសួរ"}
                            signEnglish={textToSignInput || "Hello"}
                            className="w-full h-full"
                          />
                        </div>
                        <p className="text-xs text-center text-slate-500 dark:text-slate-400">
                          {language === "kh"
                            ? "វាយបញ្ចូលពាក្យខាងឆ្វេង ឬចុចលើពាក្យគំរូ ដើម្បីបង្ហាញកាយវិការ 3D Hologram ឬវីដេអូបង្ហាញកាយវិការ។"
                            : "Type any word on the left or click a sample chip to synthesize its 3D Hologram Hand gesture or play its verified video clip."}
                        </p>
                      </div>
                    )
                  })()}
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Verified Clips Catalog Grid */}
            <div className="space-y-4 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-indigo-500" />
                    <span>{language === "kh" ? "កម្រងវីដេអូកាយវិការដែលបានផ្ទៀងផ្ទាត់" : "Verified Sign Video Catalog"}</span>
                  </h3>
                  <Badge variant="outline" className="text-xs border-indigo-500/30 text-indigo-500">
                    {apiSignPhrases.length} {language === "kh" ? "កាយវិការ" : "Signs"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {(roles.includes("admin") || roles.includes("researcher")) && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openUploadClipModal()}
                      className="rounded-xl text-xs h-8 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 cursor-pointer gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{language === "kh" ? "បន្ថែមវីដេអូថ្មី" : "Add Clip"}</span>
                    </Button>
                  )}
                  {/* Search in catalog */}
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={textToSignFilter}
                      onChange={(e) => setTextToSignFilter(e.target.value)}
                      placeholder={language === "kh" ? "ស្វែងរកក្នុងកម្រង..." : "Filter catalog..."}
                      className="h-8 pl-8 pr-3 text-xs rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0e1526]"
                    />
                  </div>
                </div>
              </div>

              {/* Grid of Available Clips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {apiSignPhrases
                  .filter((item) => {
                    if (!textToSignFilter.trim()) return true;
                    const q = textToSignFilter.toLowerCase();
                    return item.text_en.toLowerCase().includes(q) || item.text_kh.toLowerCase().includes(q);
                  })
                  .map((phrase) => {
                    const isSelected = renderedSignResult?.phrase_id === phrase.phrase_id;
                    return (
                      <div
                        key={phrase.phrase_id}
                        className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                          isSelected
                            ? "bg-indigo-500/10 border-indigo-500 dark:border-indigo-400 shadow-sm ring-1 ring-indigo-500/30"
                            : "bg-white dark:bg-[#0e1526] border-slate-200 dark:border-slate-800/80 hover:border-indigo-500/40 hover:bg-slate-50 dark:hover:bg-slate-900/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-base font-bold text-slate-900 dark:text-white">
                              {phrase.text_kh}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                              {phrase.text_en}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-[10px] uppercase font-mono px-1.5 py-0 border-slate-200 dark:border-slate-800 text-slate-500">
                            {phrase.phrase_id}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800/60">
                          <Button
                            size="sm"
                            variant={isSelected ? "default" : "outline"}
                            onClick={() => {
                              void handleRenderTextToSign(phrase.text_kh);
                            }}
                            className={`flex-1 h-7 text-xs rounded-lg cursor-pointer gap-1 ${
                              isSelected
                                ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                                : "border-slate-200 dark:border-slate-800 hover:bg-indigo-500/10 hover:text-indigo-600 dark:hover:text-indigo-400"
                            }`}
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{isSelected ? (language === "kh" ? "កំពុងមើល" : "Active") : (language === "kh" ? "មើលវីដេអូ" : "Watch")}</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void handleSpeak(phrase.text_kh, phrase.text_en, "khmer")}
                            className="h-7 w-7 p-0 text-slate-400 hover:text-indigo-500 rounded-lg cursor-pointer"
                            title={language === "kh" ? "ស្តាប់សំឡេង" : "Listen"}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════
            VIEW D: IN-DASHBOARD SIGN VOCABULARY (activeNavTab === "vocabulary")
            ══════════════════════════════════════════════════════════════ */}
        {activeNavTab === "vocabulary" && (
          <div className="space-y-6 animate-page-enter animate-stagger-up">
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
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <Button
                  size="sm"
                  onClick={() => setIsPracticeQuizOpen(true)}
                  className="rounded-xl text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold gap-1.5 cursor-pointer shadow-xs"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "សាកល្បងចំណេះដឹង (Quiz)" : "Practice Quiz"}</span>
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

            {/* Modal video player for reviewed clips */}
            {selectedPhraseClip && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs animate-in fade-in duration-150"
                role="presentation"
                onClick={() => {
                  setSelectedPhraseClip(null);
                  setSelectedPhraseMeta(null);
                }}
              >
                <div
                  className="w-full max-w-lg rounded-3xl bg-slate-950 border border-slate-800 p-5 space-y-4 shadow-2xl relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Video className="w-4 h-4 text-emerald-400" />
                      <span>
                        {selectedPhraseMeta
                          ? `${selectedPhraseMeta.textKh} (${selectedPhraseMeta.textEn}) — ${language === "kh" ? "វីដេអូបង្ហាញកាយវិការ" : "Sign Demonstration Video"}`
                          : (language === "kh" ? "វីដេអូបង្ហាញកាយវិការភាសាសញ្ញា" : "Sign Demonstration Video")}
                      </span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPhraseClip(null);
                        setSelectedPhraseMeta(null);
                      }}
                      className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative w-full aspect-video rounded-2xl bg-black border border-slate-800 overflow-hidden flex items-center justify-center">
                    {isVocabVideoLoading && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-slate-950/80 text-white">
                        <Loader2 className="w-7 h-7 text-emerald-400 animate-spin" />
                        <span className="text-xs text-slate-300">
                          {language === "kh" ? "កំពុងទាញយកវីដេអូ…" : "Buffering demonstration clip…"}
                        </span>
                      </div>
                    )}

                    {vocabVideoError ? (
                      <div className="p-6 text-center space-y-3">
                        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
                        <p className="text-xs text-slate-300">
                          {language === "kh"
                            ? "មិនអាចចាក់វីដេអូនេះបានទេ។ សូមព្យាយាមម្តងទៀត។"
                            : "Unable to play video demonstration clip."}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            const c = selectedPhraseClip;
                            setSelectedPhraseClip(null);
                            setTimeout(() => setSelectedPhraseClip(c), 50);
                          }}
                          className="h-8 text-xs border-slate-700 text-white hover:bg-slate-800"
                        >
                          <RefreshCw className="w-3 h-3 mr-1" />
                          {language === "kh" ? "ព្យាយាមម្តងទៀត" : "Retry"}
                        </Button>
                      </div>
                    ) : (
                      <video
                        key={vocabVideoBlobUrl || selectedPhraseClip}
                        src={
                          vocabVideoBlobUrl ||
                          (selectedPhraseClip.startsWith("http")
                            ? selectedPhraseClip
                            : `${apiUrl}${selectedPhraseClip}`)
                        }
                        controls
                        autoPlay
                        playsInline
                        onError={() => setVocabVideoError("Playback failed")}
                        className="w-full h-full object-contain"
                      />
                    )}
                  </div>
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
                        onClick={() => {
                          setSelectedPhraseClip(phrase.clip_url || getSignClipUrl(apiUrl, phrase.phrase_id));
                          setSelectedPhraseMeta({ textKh: phrase.text_kh, textEn: phrase.text_en });
                        }}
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
                {["all", "favorites", "greetings", "courtesy", "conversation", "emergency", "basic"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setVocabCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer flex items-center gap-1.5 ${
                      vocabCategory === cat
                        ? "bg-amber-500 text-slate-950 font-bold shadow-xs"
                        : "bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {cat === "favorites" && <Bookmark className="w-3.5 h-3.5 fill-current" />}
                    <span>
                      {cat === "favorites"
                        ? (language === "kh" ? "ចំណូលចិត្ត" : "Saved Signs")
                        : cat}
                    </span>
                    {cat === "favorites" && favoriteSigns.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-950/20 text-slate-950 dark:bg-white/20 dark:text-white font-bold">
                        {favoriteSigns.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredVocabulary.length === 0 ? (
                <div className="col-span-full py-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-6">
                  <Bookmark className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {vocabCategory === "favorites"
                      ? (language === "kh" ? "មិនទាន់មានពាក្យកត់ចំណាំក្នុងចំណូលចិត្តនៅឡើយទេ" : "No saved signs yet")
                      : (language === "kh" ? "រកមិនឃើញពាក្យដែលត្រូវគ្នាទេ" : "No matching signs found")}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {vocabCategory === "favorites"
                      ? (language === "kh" ? "ចុចលើរូបសញ្ញាចំណាំលើកាតណាមួយដើម្បីរក្សាទុក" : "Click the bookmark icon on any sign to save it here for practice")
                      : (language === "kh" ? "សូមសាកល្បងពាក្យគន្លឹះផ្សេងទៀត" : "Try searching for a different keyword or category")}
                  </p>
                </div>
              ) : (
                filteredVocabulary.map((sign, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800/90 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3 shadow-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <Badge variant="outline" className="text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10">
                          {language === "kh" ? sign.categoryKh : sign.category}
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className="text-[10px] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400">
                            {sign.difficulty}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => void handleToggleFavorite(sign.english, { text_en: sign.english, text_kh: sign.khmer, notes: sign.category })}
                            className={`p-1 rounded-lg transition-colors cursor-pointer ${
                              isFavorite(sign.english) || isFavorite(sign.khmer)
                                ? "text-amber-500 bg-amber-500/10 hover:bg-amber-500/20"
                                : "text-slate-400 hover:text-amber-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                            title={isFavorite(sign.english) || isFavorite(sign.khmer) ? "Remove from saved signs" : "Save sign to favorites"}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${isFavorite(sign.english) || isFavorite(sign.khmer) ? "fill-amber-500" : ""}`} />
                          </button>
                        </div>
                      </div>
                    <h4 className="text-xl font-bold text-slate-900 dark:text-white">{sign.khmer}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{sign.english}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-1">
                      {sign.phonetic}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800/60">
                    <div className="flex items-center gap-1">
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
                      {(() => {
                        const matchingClip = apiSignPhrases.find(
                          (p) => p.text_kh === sign.khmer || p.text_en.toLowerCase() === sign.english.toLowerCase()
                        );
                        if (!matchingClip) return null;
                        return (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setSelectedPhraseClip(matchingClip.clip_url || getSignClipUrl(apiUrl, matchingClip.phrase_id));
                              setSelectedPhraseMeta({ textKh: sign.khmer, textEn: sign.english });
                            }}
                            className="h-8 text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 rounded-lg cursor-pointer gap-1"
                            title={language === "kh" ? "មើលវីដេអូកាយវិការ" : "Watch sign video"}
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>{language === "kh" ? "វីដេអូ" : "Video"}</span>
                          </Button>
                        );
                      })()}
                    </div>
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
              )))
            }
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
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
                    <FlaskConical className="w-6 h-6 text-teal-600 dark:text-teal-400" />
                    <span>Researcher Laboratory</span>
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Create versioned Khmer Sign datasets and review research submissions.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveNavTab("dashboard")}
                  className="rounded-xl text-xs border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 self-start sm:self-auto cursor-pointer shadow-xs gap-1.5 h-9 px-3"
                >
                  ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                </Button>
              </div>

              {/* ── Sub-view Content ── */}
              <div className="space-y-6">
                <DatasetResearchWorkspace
                  token={token}
                  initialView={researcherSubView}
                  initialStage={researcherStage}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-200 py-6">
              <div className="p-8 max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 text-center space-y-5 shadow-lg">
                <div className="w-14 h-14 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center justify-center mx-auto">
                  <FlaskConical className="w-7 h-7" />
                </div>
                <div className="space-y-2">
                  <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-xs">
                    {language === "kh" ? "សិទ្ធិកម្រិតខ្ពស់" : "Researcher Access Required"}
                  </Badge>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">Researcher Laboratory</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">This laboratory is reserved for verified researchers to manage Khmer Sign datasets and conduct peer review workflows.</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
                  <div className="space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">📊 Datasets</p>
                    <p className="text-slate-500 text-[11px]">Curate collections and upload chunked landmarks</p>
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
                    className="rounded-xl text-xs border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 gap-1.5 cursor-pointer h-9 px-3"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isReloadingModel ? "animate-spin" : ""}`} />
                    <span>Reload AI Model</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveNavTab("dashboard")}
                    className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer h-9 px-3"
                  >
                    ← {language === "kh" ? "ត្រឡប់ទៅទិដ្ឋភាពទូទៅ" : "Back to Overview"}
                  </Button>
                </div>
              </div>

              {/* Segmented Admin Sub-views: User Access, Dataset Reviews, Models, Training */}
              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
                <button
                  type="button"
                  onClick={() => setAdminSubView("users")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "users"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>{language === "kh" ? "គ្រប់គ្រងអ្នកប្រើ & សិទ្ធិ" : "User Access & Roles"}</span>
                </button>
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
                  onClick={() => setAdminSubView("models")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "models"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Cpu className="w-4 h-4" />
                  <span>{language === "kh" ? "ម៉ូដែល AI & កំណែ" : "AI Models & Versions"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminSubView("training")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "training"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <FlaskConical className="w-4 h-4" />
                  <span>{language === "kh" ? "ស្ទូឌីយោបង្វឹកម៉ូដែល" : "Continuous Training"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminSubView("messages")}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    adminSubView === "messages"
                      ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                      : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Mail className="w-4 h-4" />
                  <span>{language === "kh" ? "សារពីអ្នកប្រើប្រាស់" : "Direct Messages"}</span>
                </button>
              </div>

              {adminSubView === "reviews" ? (
                <DatasetAdminReviews
                  token={token}
                  onApproved={(datasetId, title) => {
                    setSelectedTrainingDatasetId(datasetId);
                    setAdminSubView("training");
                    toast.success(
                      language === "kh"
                        ? `សំណុំទិន្នន័យ "${title}" ត្រូវបានអនុម័ត! បានភ្ជាប់ទៅ Continuous Training Studio។`
                        : `Dataset "${title}" approved! Switched to Continuous Training Studio.`
                    );
                  }}
                />
              ) : (
                <AdminPortalSuite
                  token={token}
                  onReloadModel={handleReloadModel}
                  isReloadingModel={isReloadingModel}
                  initialTab={adminSubView}
                  onTabChange={(tab) => setAdminSubView(tab)}
                  targetDatasetId={selectedTrainingDatasetId}
                />
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in duration-200 py-8">
              <div className="p-8 max-w-md mx-auto rounded-3xl bg-white dark:bg-[#0e1526] border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-lg">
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

      {/* ── Floating Action Button - Quick Actions ── */}
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3">
        <div
          className={`relative w-12 h-12 rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/40 flex items-center justify-center cursor-pointer transition-all duration-300 transform hover:scale-110 active:scale-95 neon-glow-emerald`}
          onClick={() => setIsFabOpen((prev) => !prev)}
          aria-label="Quick actions"
        >
          <Plus className="w-6 h-6 transition-transform duration-300" style={{ transform: isFabOpen ? "rotate(45deg)" : "rotate(0deg)" }} />
        </div>

        {/* Quick Actions Menu */}
        {isFabOpen && (
          <div className="absolute bottom-16 right-0 w-48 rounded-2xl bg-card border border-border shadow-xl p-2 animate-in zoom-in duration-200">
            <div className="space-y-1.5">
              {[
                {
                  icon: Hand,
                  label: language === "kh" ? "បន្ទប់ពិសោធន៍បកប្រែ" : "Detection Lab",
                  hint: language === "kh" ? "ចាប់កាយវិការដៃពេលវេលាជាក់ស្តែង" : "Real-time hand sign detection",
                  color: "text-emerald-600 dark:text-emerald-400",
                  onClick: () => {
                    setActiveNavTab("detection");
                    setIsFabOpen(false);
                  },
                },
                {
                  icon: Upload,
                  label: language === "kh" ? "វិភាគរូបថត & វីដេអូ" : "Media Translate",
                  hint: language === "kh" ? "វិភាគរូបថត និងវីដេអូកាយវិការ" : "Analyze sign photos & videos",
                  color: "text-cyan-600 dark:text-cyan-400",
                  onClick: () => {
                    setActiveNavTab("media");
                    setIsFabOpen(false);
                  },
                },
                {
                  icon: BookOpen,
                  label: language === "kh" ? "វចនានុក្រមសញ្ញា" : "Sign Dictionary",
                  hint: language === "kh" ? "រៀនកាយវិការខ្មែររូបតំណាងដៃ" : "Learn Cambodian sign vocabulary",
                  color: "text-amber-600 dark:text-amber-400",
                  onClick: () => {
                    setActiveNavTab("vocabulary");
                    setIsFabOpen(false);
                  },
                },
                {
                  icon: Languages,
                  label: language === "kh" ? "កាយវិការដៃ 3D" : "3D Hand Signer",
                  hint: language === "kh" ? "បម្លែងអត្ថបទទៅជាកាយវិការដៃ" : "Convert text to 3D hand signs",
                  color: "text-indigo-600 dark:text-indigo-400",
                  onClick: () => {
                    setActiveNavTab("text-to-sign");
                    setIsFabOpen(false);
                  },
                },
              ].map((action, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={action.onClick}
                  className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:bg-secondary/50 dark:hover:bg-slate-800/50 group"
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${action.color} bg-${action.color === "text-emerald-600 dark:text-emerald-400" ? "emerald" : action.color === "text-cyan-600 dark:text-cyan-400" ? "cyan" : action.color === "text-amber-600 dark:text-amber-400" ? "amber" : "indigo"}-500/10`}>
                    <action.icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`font-semibold text-foreground ${action.color}`}>{action.label}</span>
                      <span className="text-[10px] text-muted-foreground">{action.hint}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── 3. Modernized Profile Settings Modal ── */}
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        displayName={displayName}
        username={username || ""}
        cleanHandle={cleanHandle}
        isUsernameEmail={isUsernameEmail}
        email={email}
        isEmailVerified={isEmailVerified}
        phoneNumber={phoneNumber}
        organization={organization}
        preferredLanguage={preferredLanguage}
        accountStatus={accountStatus}
        primaryRole={primaryRole}
        applicationRoles={applicationRoles}
        formattedJoinedDate={formattedJoinedDate}
        userInitials={userInitials}
        profileImageUrl={profileImageUrl}
        accountSub={accountSub}
        token={token}
        apiUrl={apiUrl}
        onRefreshProfile={refreshProfile}
        onLogout={logout}
        onSessionExpired={handleSessionExpired}
        onOpenRoleCapabilities={() => setIsRoleCapabilitiesModalOpen(true)}
        researcherApplicationStatus={
          (profile?.profilePreferences as Record<string, any> | undefined)?.researcher_application?.status
        }
        theme={theme}
        setTheme={setTheme}
        onUpdateMeta={({ phoneNumber, organization, preferredLanguage }) => {
          setPhoneNumber(phoneNumber);
          setOrganization(organization);
          setPreferredLanguage(preferredLanguage);
        }}
      />

      {/* Role Capabilities Reference Modal */}
      <RoleCapabilitiesModal
        isOpen={isRoleCapabilitiesModalOpen}
        onClose={() => setIsRoleCapabilitiesModalOpen(false)}
        currentRole={primaryRole}
        onNavigateTab={(tab) => {
          setActiveNavTab(tab);
        }}
      />

      {/* Admin Sign Demonstration Clip Upload Modal */}
      <AdminUploadSignModal
        isOpen={isUploadClipModalOpen}
        onClose={() => setIsUploadClipModalOpen(false)}
        apiUrl={apiUrl}
        token={token || ""}
        prefilledText={uploadClipPrefillText}
        onSuccess={handleUploadClipSuccess}
      />

      {/* Prediction Feedback & Error Reporting Modal */}
      <PredictionFeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        predictedLabel={feedbackMeta.predictedLabel}
        khmerLabel={feedbackMeta.khmerLabel}
        confidence={feedbackMeta.confidence}
        modelVersion={feedbackMeta.modelVersion}
        inputMode={feedbackMeta.inputMode}
        apiUrl={apiUrl}
        token={token || ""}
      />

      {/* Interactive Sign Practice & Self-Test Mastery Quiz Modal */}
      <SignPracticeQuizModal
        isOpen={isPracticeQuizOpen}
        onClose={() => setIsPracticeQuizOpen(false)}
        signs={KHMER_ESSENTIAL_SIGNS.map((s, idx) => ({
          id: `dash-vocab-${idx}`,
          khmer: s.khmer,
          english: s.english,
          categoryEn: s.category,
          categoryKh: s.categoryKh,
          difficulty: (s.difficulty as "Beginner" | "Intermediate" | "Essential") || "Beginner",
          descriptionEn: `${s.english} (${s.phonetic})`,
          descriptionKh: `${s.khmer} (${s.phonetic})`,
          handshape: s.category,
        }))}
      />

      {/* Video Call & Meeting Extension Companion Modal */}
      <MeetingExtensionModal
        isOpen={isMeetingExtensionOpen}
        onClose={() => setIsMeetingExtensionOpen(false)}
        apiUrl={apiUrl}
        token={token || undefined}
        latestSignKhmer={
          labSentence.length > 0
            ? buildKhmerSentence(labSentence) || buildEnglishSentence(labSentence)
            : labPrediction?.khmer_text || history[0]?.khmer || currentSample.khmer
        }
        latestSignEnglish={
          labSentence.length > 0
            ? buildEnglishSentence(labSentence)
            : labPrediction?.text || history[0]?.english || currentSample.english
        }
        latestConfidence={labPrediction?.confidence || history[0]?.confidence || currentSample.confidence}
      />

      {/* Account Suspended / Disabled Blocking Screen */}
      {isAuthenticated && (accountStatus === "SUSPENDED" || accountStatus === "DISABLED") && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md select-none animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl border border-amber-500/30 bg-white dark:bg-[#0c111f] p-6 text-center shadow-2xl shadow-amber-500/10 space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-500">
              {accountStatus === "SUSPENDED" ? (
                <Clock className="h-8 w-8 animate-pulse" />
              ) : (
                <UserX className="h-8 w-8 text-rose-500" />
              )}
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {accountStatus === "SUSPENDED"
                  ? language === "kh"
                    ? "គណនីត្រូវបានផ្អាកបណ្តោះអាសន្ន"
                    : "Account Temporarily Suspended"
                  : language === "kh"
                  ? "គណនីត្រូវបានបិទដំណើរការ"
                  : "Account Disabled"}
              </h2>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {accountStatus === "SUSPENDED"
                  ? language === "kh"
                    ? "គណនីរបស់អ្នកត្រូវបានផ្អាកបណ្តោះអាសន្នដោយអ្នកគ្រប់គ្រងប្រព័ន្ធ។ អ្នកមិនអាចប្រើប្រាស់មុខងារនៃកម្មវិធីក្នុងកំឡុងពេលនេះទេ។"
                    : "Your account has been temporarily suspended by an administrator. You cannot use application features during this period."
                  : language === "kh"
                  ? "គណនីរបស់អ្នកត្រូវបានបិទដំណើរការ។ សូមទាក់ទងអ្នកគ្រប់គ្រងដើម្បីសាកសួរព័ត៌មានបន្ថែម។"
                  : "Your account has been disabled by an administrator. Please contact support for assistance."}
              </p>
            </div>

            {accountStatus === "SUSPENDED" && profile?.suspensionReason && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-left space-y-1">
                <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  {language === "kh" ? "មូលហេតុនៃការផ្អាក៖" : "Reason for Suspension:"}
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-200 font-medium break-words">
                  {profile.suspensionReason}
                </p>
              </div>
            )}

            {accountStatus === "SUSPENDED" && (
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.07] p-3.5 text-left space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <span className="h-2 w-2 rounded-full bg-amber-500 animate-ping" />
                  <span>{language === "kh" ? "ការតភ្ជាប់បន្ត — នៅតែរក្សាការចូល" : "Live Session Preserved"}</span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {language === "kh"
                    ? "គណនីរបស់អ្នកនៅតែរក្សាការចូល។ នៅពេលផុតកំណត់ ឬអ្នកគ្រប់គ្រងបើកដំណើរការឡើងវិញ អ្នកនឹងអាចប្រើប្រាស់កម្មវិធីភ្លាមៗដោយមិនបាច់ Login ម្តងទៀតទេ។"
                    : "Your login session is preserved. Once the suspension duration ends or is lifted by an admin, your access will restore automatically without having to log in again."}
                </p>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Button
                type="button"
                onClick={handleCheckSuspensionNow}
                disabled={isCheckingSuspension}
                className="w-full h-10 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs gap-2 shadow-md cursor-pointer"
              >
                {isCheckingSuspension ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span>{language === "kh" ? "ពិនិត្យស្ថានភាពឥឡូវនេះ" : "Check Status Now"}</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => void logout()}
                className="w-full h-10 rounded-xl border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 text-xs gap-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{language === "kh" ? "ចាកចេញពីគណនី" : "Sign Out"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
