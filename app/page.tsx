"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Camera,
  ImageIcon,
  Video,
  ArrowRight,
  Hand,
  ChevronDown,
  Sparkles,
  CheckCircle2,
  HeartHandshake,
  Lock,
  BookOpen,
  Layers,
  LayoutDashboard,
  Volume2,
  Users,
  MessageSquare,
  Smile,
  Heart,
  Building2,
  GraduationCap,
  HelpCircle,
  ShieldCheck,
  Activity,
  Compass,
  Maximize2,
  Minimize2,
  X,
  Cpu,
  Mail,
  Send,
  Check,
  Loader2,
  User,
  Play,
  Pause,
} from "lucide-react";
import { toast } from "sonner";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import { useLanguage } from "@/components/language-provider";
import { ScrollReveal } from "@/components/scroll-reveal";
import { useAuth } from "@/app/auth-provider";
import { VolumetricHologramHand } from "@/components/volumetric-hologram-hand";
import { SignGlossaryExplorer } from "@/components/sign-glossary-explorer";
import { AnimatedHeroTitle } from "@/components/animated-hero-title";

export default function LandingPage() {
  const router = useRouter();
  const { t, language } = useLanguage();
  const { isAuthenticated, token } = useAuth();
  const [selectedSample, setSelectedSample] = useState(0);
  const [isDemoFullscreen, setIsDemoFullscreen] = useState(false);
  const [speakingAudio, setSpeakingAudio] = useState<"khmer" | "english" | null>(null);
  const [isAutoTour, setIsAutoTour] = useState(false);

  // If user arrives on the home page with an OAuth callback and authentication succeeds, route into the application
  useEffect(() => {
    if (typeof window === "undefined" || !isAuthenticated) return;
    const hasAuthCallback =
      window.location.hash.includes("state=") ||
      window.location.hash.includes("code=") ||
      window.location.hash.includes("session_state=") ||
      window.location.search.includes("code=") ||
      window.location.search.includes("state=");
    if (hasAuthCallback) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, router]);

  // Auto-tour signs cycler
  useEffect(() => {
    if (!isAutoTour) return;
    const timer = setInterval(() => {
      setSelectedSample((prev) => (prev + 1) % 7);
    }, 4500);
    return () => clearInterval(timer);
  }, [isAutoTour]);

  // Get In Touch Form State
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [contactSuccess, setContactSuccess] = useState(false);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !contactForm.name.trim() ||
      !contactForm.email.trim() ||
      !contactForm.subject.trim() ||
      !contactForm.message.trim()
    ) {
      toast.error(
        language === "kh"
          ? "សូមបំពេញគ្រប់ប្រអប់ព័ត៌មានទាំងអស់"
          : "Please fill out all contact form fields."
      );
      return;
    }

    setIsSubmittingContact(true);
    try {
      let emailPayload = contactForm.email.trim();
      if (!emailPayload.includes("@")) {
        emailPayload = `${emailPayload}@contact.signmate.app`;
      }
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          name: contactForm.name.trim(),
          email: emailPayload,
          subject: contactForm.subject.trim(),
          message: contactForm.message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to send message");
      }
      setContactSuccess(true);
      toast.success(
        language === "kh"
          ? `សូមអរគុណ ${contactForm.name}! សាររបស់អ្នកត្រូវបានបញ្ជូនជោគជ័យ។`
          : `Thank you, ${contactForm.name}! Your message has been sent.`
      );
      setContactForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      const errorMsg =
        err instanceof Error && err.message
          ? err.message
          : language === "kh"
          ? "មិនអាចផ្ញើសារបានទេ។ សូមសាកល្បងម្តងទៀត ឬផ្ញើអ៊ីមែលដោយផ្ទាល់។"
          : "Failed to send message. Please try again or email us directly.";
      toast.error(errorMsg);
    } finally {
      setIsSubmittingContact(false);
    }
  };

  const sampleSigns = [
    {
      key: "hello",
      kh: "ជំរាបសួរ",
      en: "Hello",
      categoryKh: "ការសួរសុខទុក្ខ",
      categoryEn: "Greetings",
      descKh: "លើកដៃសំពះ ឬបក់ដៃដោយស្នាមញញឹម",
      descEn: "Warm greeting gesture with a welcoming smile",
    },
    {
      key: "thank_you",
      kh: "អរគុណ",
      en: "Thank you",
      categoryKh: "ការគួរសម",
      categoryEn: "Courtesy",
      descKh: "កាយវិការដាក់ដៃលើទ្រូង ឬសំពះដោយក្តីគោរព",
      descEn: "Respectful hand-to-chest appreciation gesture",
    },
    {
      key: "perfect",
      kh: "សុខសប្បាយទេ",
      en: "How are you?",
      categoryKh: "ការសន្ទនា",
      categoryEn: "Conversation",
      descKh: "កាយវិការសួរសុខទុក្ខយ៉ាងស្និទ្ធស្នាល",
      descEn: "Gentle inquiry showing care and warmth",
    },
    {
      key: "help",
      kh: "ជួយខ្ញុំផង",
      en: "Please help me",
      categoryKh: "គ្រាអាសន្ន",
      categoryEn: "Assistance",
      descKh: "កាយវិការសុំជំនួយដោយភាពថ្លៃថ្នូរ និងរួសរាយ",
      descEn: "Polite request for everyday assistance",
    },
    {
      key: "love",
      kh: "ស្រឡាញ់",
      en: "Love",
      categoryKh: "អារម្មណ៍",
      categoryEn: "Emotion",
      descKh: "កាយវិការបង្ហាញក្តីស្រឡាញ់ និងការយកចិត្តទុកដាក់",
      descEn: "Expressive I-Love-You hand gesture",
    },
    {
      key: "sorry",
      kh: "សុំទោស",
      en: "Sorry",
      categoryKh: "ការគួរសម",
      categoryEn: "Courtesy",
      descKh: "កាយវិការសុំទោសដោយភាពគួរសម",
      descEn: "Polite circular hand-over-chest apology gesture",
    },
    {
      key: "bye",
      kh: "លាហើយ",
      en: "Goodbye",
      categoryKh: "ការលាគ្នា",
      categoryEn: "Farewell",
      descKh: "កាយវិការបក់ដៃលាគ្នា",
      descEn: "Warm hand wave goodbye gesture",
    },
  ];

  const handleSpeak = async (
    khmerText: string,
    englishText: string,
    mode: "khmer" | "english" | "both" = "both"
  ) => {
    // 1. Play immediate pleasant Web Audio chime so user hears audio feedback right away
    playAudioChime();
    setSpeakingAudio(mode === "both" ? "khmer" : mode);

    try {
      // 2. Perform speech synthesis with graceful English fallback if Khmer voice pack is not installed
      const result = await speakTranslation({
        text: khmerText,
        english: englishText,
        langMode: mode,
        onKhmerUnavailable: () => {
          toast.info(
            language === "kh"
              ? `រកមិនឃើញសម្លេងខ្មែរលើឧបករណ៍នេះទេ។ កំពុងអានអត្ថន័យ "${englishText}"។`
              : `Khmer voice not installed on device; speaking "${englishText}".`
          );
        },
        onError: (msg) => {
          toast.error(
            language === "kh"
              ? "មិនអាចចាក់សម្លេងបានទេ។ សូមពិនិត្យមើលសម្លេងឧបករណ៍របស់អ្នក។"
              : msg
          );
        },
      });

      if (result === "spoken") {
        const modeLabel = mode === "both" ? "Khmer + English" : mode === "khmer" ? "Khmer" : "English";
        toast.success(
          language === "kh"
            ? `កំពុងចាក់សម្លេង (${modeLabel}): "${khmerText}" / "${englishText}"`
            : `Playing sound (${modeLabel}): "${khmerText}" / "${englishText}"`
        );
      }
    } finally {
      setTimeout(() => setSpeakingAudio(null), 1400);
    }
  };

  const currentSample = sampleSigns[selectedSample];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200 selection:bg-primary/20 selection:text-primary">
      {/* ── Hero Section (Full-Screen Viewport Hero) ── */}
      <section className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center py-6 sm:py-8 lg:py-10 overflow-hidden px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 w-full">
        <div className="relative z-10 w-full">
          {/* ── Two-Column Hero: Left Text & CTAs / Right Interactive Demo Showcase ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 2xl:gap-16 items-center w-full">
            {/* Left Column: Hero Text & Action CTAs (Matching user reference) */}
            <div className="lg:col-span-5 min-w-0 text-center lg:text-left flex flex-col items-center lg:items-start">
              {/* Glassmorphic Pill Badge */}
              <div className="animate-slide-up-1 inline-flex items-center gap-2 px-4 py-1.5 mb-5 rounded-full glass-card bg-primary/10 text-primary text-xs sm:text-sm font-semibold border border-primary/25 shadow-sm">
                <span className="animate-wave text-base">🤝</span>
                <span>{t.hero.badge}</span>
              </div>

              {/* Heading */}
              <AnimatedHeroTitle
                titlePart1={t.hero.titlePart1}
                titleHighlight={t.hero.titleHighlight}
                className="text-4xl sm:text-5xl md:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl"
              />

              {/* Subtitle */}
              <p className="animate-slide-up-3 text-base sm:text-lg xl:text-xl text-muted-foreground mb-8 leading-relaxed font-normal max-w-2xl">
                {t.hero.subtitle}
              </p>

              {/* Action CTAs */}
              <div className="animate-slide-up-4 flex flex-col sm:flex-row sm:flex-wrap items-center justify-center lg:justify-start gap-3 w-full mb-8">
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-14 px-6 xl:px-8 text-sm sm:text-base font-semibold w-full sm:w-auto rounded-xl bg-primary text-primary-foreground hover:opacity-95 active:scale-[0.98] shadow-sm transition-all duration-200"
                >
                  <Link href="/dashboard">
                    <LayoutDashboard className="mr-2 w-5 h-5 text-primary-foreground" />
                    <span>
                      {isAuthenticated
                        ? language === "kh"
                          ? "ទៅកាន់ផ្ទាំងគ្រប់គ្រង"
                          : "Open Dashboard"
                        : language === "kh"
                        ? "ចូលកាន់ផ្ទាំងគ្រប់គ្រង"
                        : "Launch Dashboard"}
                    </span>
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 sm:h-14 px-6 xl:px-8 text-sm sm:text-base font-medium w-full sm:w-auto rounded-xl border-border/80 glass-card bg-card/60 hover:bg-secondary/80 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                >
                  <Link href="/dashboard?tab=detection">
                    <Camera className="mr-2 w-5 h-5 text-primary" />
                    <span>{t.hero.startTranslating}</span>
                  </Link>
                </Button>
              </div>

              {/* Quick Trust / Architecture Indicators */}
              <div className="animate-slide-up-4 flex flex-wrap items-center justify-center lg:justify-start gap-y-2 gap-x-4 text-xs sm:text-sm text-muted-foreground pt-4 border-t border-border/50 w-full">
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{language === "kh" ? "២១ ចំណុចសម្គាល់ដៃផ្ទាល់" : "21 Hand Landmarks"}</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{language === "kh" ? "សំឡេងអានទ្វេភាសា" : "Dual Spoken Audio"}</span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{language === "kh" ? "សុវត្ថិភាពឯកជនភាព ១០០%" : "100% Private"}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive AI Demo Showcase */}
            <div className="lg:col-span-7 min-w-0 w-full">
              {/* Floating decorative orbs around demo */}
              <div className="absolute -inset-1 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-500/20 blur-[80px] animate-pulse-glow" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[35%] h-[35%] rounded-full bg-cyan-500/15 blur-[80px] animate-float-reverse" />
              </div>

              {/* Live Sign Window with Hand Gesture Landmarks */}
              <div className="w-full rounded-2xl border border-border/80 bg-card p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between shadow-lg neon-glow-emerald">
                  <div>
                    {/* Window Bar */}
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                        <span className="font-mono text-[10px] text-muted-foreground ml-1.5 hidden sm:inline-block">
                          signmate.app/bridge/live
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {/* Hologram Display Mode Badge (Matching pasted-image-40.png) */}
                        <div className="inline-flex items-center bg-secondary/80 rounded-lg p-0.5 text-[10px] border border-border/60">
                          <span
                            className="px-2.5 py-0.5 rounded-md font-semibold bg-primary text-primary-foreground shadow-xs flex items-center gap-1.5"
                            title="Pure 3D Holographic AI Projection"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                            <span>{language === "kh" ? "ហូឡូក្រាម 3D" : "3D HOLO"}</span>
                          </span>
                        </div>

                        <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span>{language === "kh" ? "ផ្ទាល់ពីទិន្នន័យ" : "Live Dataset"}</span>
                        </div>
                        <button
                          onClick={() => setIsDemoFullscreen(true)}
                          className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                          title={language === "kh" ? "ពេញអេក្រង់" : "Fullscreen Demo"}
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* 3D Volumetric Animated Hologram Hand (Matching pasted-image-40.png - Zero Video) */}
                    <div className="relative rounded-xl overflow-hidden border border-border/80 bg-slate-50 dark:bg-[#030712] aspect-[16/10] flex items-center justify-center group shadow-xs">
                      <VolumetricHologramHand
                        signKey={currentSample.key}
                        signKhmer={currentSample.kh}
                        signEnglish={currentSample.en}
                        className="w-full h-full"
                      />

                      {/* Detected Subtitle Pill with Instant Audio Player */}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 z-30 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md p-2.5 sm:p-3 rounded-xl border border-slate-200/90 dark:border-white/10 text-slate-900 dark:text-white flex items-center justify-between shadow-lg">
                        <div className="min-w-0 pr-2">
                          <div className="text-[9px] text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider mb-0.5 truncate">
                            {language === "kh" ? "កាយវិការដែលស្គាល់" : "Live Recognized Sign"}
                          </div>
                          <div className="text-sm sm:text-base font-bold truncate">
                            «{currentSample.kh}» ({currentSample.en})
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "khmer")}
                            className="rounded-lg text-[11px] gap-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:bg-white/20 dark:hover:bg-white/30 dark:text-white border border-emerald-500/20 dark:border-transparent shadow-xs px-2 h-7"
                            title="Play Khmer Voice"
                          >
                            {speakingAudio === "khmer" ? (
                              <div className="flex items-end gap-0.5 h-3 px-0.5">
                                <span className="w-0.5 bg-emerald-600 dark:bg-emerald-300 rounded-full animate-sound-1" />
                                <span className="w-0.5 bg-emerald-600 dark:bg-emerald-300 rounded-full animate-sound-2" />
                                <span className="w-0.5 bg-emerald-600 dark:bg-emerald-300 rounded-full animate-sound-3" />
                              </div>
                            ) : (
                              <Volume2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            )}
                            <span>ខ្មែរ</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                            className="rounded-lg text-[11px] gap-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:bg-white/20 dark:hover:bg-white/30 dark:text-white border border-emerald-500/20 dark:border-transparent shadow-xs px-2 h-7"
                            title="Play English Voice"
                          >
                            {speakingAudio === "english" ? (
                              <div className="flex items-end gap-0.5 h-3 px-0.5">
                                <span className="w-0.5 bg-emerald-600 dark:bg-primary rounded-full animate-sound-1" />
                                <span className="w-0.5 bg-emerald-600 dark:bg-primary rounded-full animate-sound-2" />
                                <span className="w-0.5 bg-emerald-600 dark:bg-primary rounded-full animate-sound-3" />
                              </div>
                            ) : (
                              <Volume2 className="w-3 h-3 text-emerald-600 dark:text-primary" />
                            )}
                            <span>EN</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sample Signs Clicker Bar with Auto-Tour Toggle */}
                  <div className="mt-3 pt-2.5 border-t border-border/50 flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setIsAutoTour((prev) => !prev)}
                      className={`px-1.5 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                        isAutoTour
                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-500/40 shadow-xs"
                          : "bg-secondary/60 hover:bg-secondary text-muted-foreground border-border/50"
                      }`}
                      title={isAutoTour ? "Pause Auto-Tour of Gestures" : "Auto-Play Signs Tour"}
                    >
                      {isAutoTour ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                      <span className="font-mono text-[9px]">{isAutoTour ? "TOUR ON" : "TOUR"}</span>
                    </button>
                    <span className="text-[11px] text-muted-foreground font-medium mr-0.5">
                      {language === "kh" ? "សាកល្បង:" : "Try:"}
                    </span>
                    {sampleSigns.map((item, idx) => (
                      <button
                        key={item.kh}
                        onClick={() => setSelectedSample(idx)}
                        className={`relative px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          selectedSample === idx
                            ? "bg-primary text-primary-foreground shadow-sm scale-105"
                            : "bg-secondary/60 hover:bg-secondary text-foreground border border-border/50"
                        }`}
                      >
                        <span>{item.kh}</span>
                        {selectedSample === idx && isAutoTour && (
                          <span className="absolute bottom-0 left-1 right-1 h-0.5 bg-white/70 rounded-full animate-pulse" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

          {/* ── Feature Highlight Bar (Two-Way Dialogue, Practice, Privacy) ── */}
          <div className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-left">
            {/* Bento Tile 3: Two-Way Conversational Dialogue */}
            <ScrollReveal variant="up" delay={0} className="h-full">
              <div className="h-full rounded-2xl border border-border/80 bg-card p-5 sm:p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <Users className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground mb-1">
                    {t.showcase.tabDialogue}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    {t.showcase.livePartnerResponse}
                  </p>

                  <div className="space-y-2 text-xs">
                    <div className="bg-primary/10 border border-primary/20 p-2.5 rounded-lg text-foreground">
                      <span className="font-semibold text-primary block text-[10px] uppercase tracking-wider mb-0.5">
                        {language === "kh" ? "បងប្អូនថ្លង់ (កាយវិការ):" : "Deaf Signer (Gesture):"}
                      </span>
                      «ជំរាបសួរ លោកគ្រូពេទ្យ»
                    </div>
                    <div className="bg-secondary/60 border border-border/70 p-2.5 rounded-lg text-foreground">
                      <span className="font-semibold text-muted-foreground block text-[10px] uppercase tracking-wider mb-0.5">
                        {language === "kh" ? "ដៃគូស្តាប់ឮ (ការឆ្លើយតប):" : "Hearing Partner (Reply):"}
                      </span>
                      «សួស្តីបាទ! តើថ្ងៃនេះសុខសប្បាយជាទេ?»
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === "kh" ? "ការសន្ទនាផ្ទាល់គ្មានឧបសគ្គ" : "Direct 2-way dialogue"}</span>
                </div>
              </div>
            </ScrollReveal>

            {/* Bento Tile 4: Sign Practice & Daily Learning */}
            <ScrollReveal variant="up" delay={120} className="h-full">
              <div className="h-full rounded-2xl border border-border/80 bg-card p-5 sm:p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-3">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground mb-1">
                    {t.showcase.tabLearn}
                  </h3>
                  <p className="text-xs text-muted-foreground mb-4">
                    {language === "kh"
                      ? "អនុវត្តវាក្យសព្ទសញ្ញាខ្មែរ រូបរាងដៃ និងពង្រឹងភាពស្ទាត់ជំនាញ។"
                      : "Practice Cambodian sign vocabulary, hand shapes, and fluency."}
                  </p>

                  <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-semibold text-primary uppercase">
                        {language === "kh" ? "សញ្ញាប្រចាំថ្ងៃ" : "Sign of the Day"}
                      </div>
                      <div className="text-base font-bold text-foreground">«អរគុណ» (Thank you)</div>
                    </div>
                    <Badge variant="outline" className="text-xs border-emerald-500/30 text-emerald-500">
                      {language === "kh" ? "គំរូ" : "Reference"}
                    </Badge>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px]">
                  <Link href="/dashboard?tab=detection" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                    <span>{language === "kh" ? "អនុវត្តឥឡូវនេះ" : "Practice now"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Bento Tile 5: On-Device Privacy Guarantee */}
            <ScrollReveal variant="up" delay={240} className="h-full">
              <div className="h-full rounded-2xl border border-border/80 bg-card p-5 sm:p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-foreground mb-1">
                    {t.about.privacyTitle}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                    {t.about.privacyDesc}
                  </p>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "គ្មានការថតរក្សាទុកវីដេអូ" : "Zero video recordings saved"}</span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── Ways to Communicate Bento Cards ── */}
      <section id="features" className="py-20 bg-card/25 border-t border-border relative scroll-mt-16">
        <div className="container mx-auto px-4 max-w-5xl">
          <ScrollReveal variant="up">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.features.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                {t.features.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Camera Card */}
            <ScrollReveal variant="up" delay={0} className="h-full">
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-emerald-500/50 shadow-sm hover:shadow-xl transition-all duration-300 card-cinematic flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                    <Camera className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {t.features.cameraTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm group-hover:text-foreground transition-colors">
                    {t.features.cameraDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Link href="/dashboard?tab=detection" className="inline-flex items-center gap-1.5 hover:underline group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Image Card */}
            <ScrollReveal variant="up" delay={120} className="h-full">
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-teal-500/50 shadow-sm hover:shadow-xl transition-all duration-300 card-cinematic flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-teal-500/12 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                    {t.features.imageTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm group-hover:text-foreground transition-colors">
                    {t.features.imageDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-teal-600 dark:text-teal-400">
                  <Link href="/dashboard?tab=detection" className="inline-flex items-center gap-1.5 hover:underline group-hover:text-teal-500 dark:group-hover:text-teal-400 transition-colors">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Video Card */}
            <ScrollReveal variant="up" delay={240} className="h-full">
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-emerald-500/50 shadow-sm hover:shadow-xl transition-all duration-300 card-cinematic flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300">
                    <Video className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {t.features.videoTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm group-hover:text-foreground transition-colors">
                    {t.features.videoDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <Link href="/dashboard?tab=detection" className="inline-flex items-center gap-1.5 hover:underline group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── Cambodian Sign Glossary Explorer ── */}
      <SignGlossaryExplorer />

      {/* ── Audience & Community Section ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <ScrollReveal variant="up">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" />
                <span>{t.audience.sectionBadge}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.audience.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                {t.audience.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Deaf Community */}
            <ScrollReveal variant="scale" delay={0} className="h-full">
              <div className="h-full p-5 rounded-2xl border border-border/80 glass-card bento-glow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Hand className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.deafTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.deafDesc}
                </p>
              </div>
            </ScrollReveal>

            {/* Families */}
            <ScrollReveal variant="scale" delay={100} className="h-full">
              <div className="h-full p-5 rounded-2xl border border-border/80 glass-card bento-glow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Heart className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.familyTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.familyDesc}
                </p>
              </div>
            </ScrollReveal>

            {/* Public Desks & Clinics */}
            <ScrollReveal variant="scale" delay={200} className="h-full">
              <div className="h-full p-5 rounded-2xl border border-border/80 glass-card bento-glow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.publicTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.publicDesc}
                </p>
              </div>
            </ScrollReveal>

            {/* Students */}
            <ScrollReveal variant="scale" delay={300} className="h-full">
              <div className="h-full p-5 rounded-2xl border border-border/80 glass-card bento-glow">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.studentsTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.studentsDesc}
                </p>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── How It Works (3-Step AI Workflow) ── */}
      <section id="how-it-works" className="py-20 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-5xl">
          <ScrollReveal variant="up">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20 shadow-xs">
                <Cpu className="w-3.5 h-3.5 animate-pulse" />
                <span>{t.howItWorks.sectionBadge}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.howItWorks.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.howItWorks.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
            {/* Connecting Pipeline Beam (Desktop) */}
            <div className="hidden md:block absolute top-[68px] left-[20%] right-[20%] h-[2px] bg-emerald-500/20 z-0 pointer-events-none overflow-hidden">
              <div className="w-1/3 h-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pipeline-beam" />
            </div>

            {/* Step 1 */}
            <ScrollReveal variant="up" delay={0} className="h-full z-10">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 font-bold text-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
                    {/* Scanning Reticle Accents */}
                    <span className="absolute -top-1 -left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-emerald-500 animate-reticle" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-emerald-500 animate-reticle" />
                    <span className="absolute -bottom-1 -left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-emerald-500 animate-reticle" />
                    <span className="absolute -bottom-1 -right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-emerald-500 animate-reticle" />
                    <Camera className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-primary uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>STEP 01</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {t.howItWorks.step1Title}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.howItWorks.step1Desc}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-border/50 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === "kh" ? "កាមេរ៉ាធម្មតា មិនបាច់ឧបករណ៍ជំនួយ" : "Standard Web Camera"}</span>
                </div>
              </div>
            </ScrollReveal>

            {/* Step 2 */}
            <ScrollReveal variant="up" delay={120} className="h-full z-10">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 font-bold text-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
                    {/* Rotating Cyber Neural Ring */}
                    <svg className="absolute inset-0 w-full h-full p-1 animate-spin-slow pointer-events-none" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="8 6" className="text-emerald-500/40" />
                    </svg>
                    <Cpu className="w-6 h-6 text-primary" />
                  </div>
                  <div className="text-[11px] font-mono font-bold text-primary uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>STEP 02</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {t.howItWorks.step2Title}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.howItWorks.step2Desc}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-border/50 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === "kh" ? "MediaPipe ២១ ចំណុចលើឧបករណ៍" : "21 On-Device Landmarks"}</span>
                </div>
              </div>
            </ScrollReveal>

            {/* Step 3 */}
            <ScrollReveal variant="up" delay={240} className="h-full z-10">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 font-bold text-lg border border-primary/20 group-hover:scale-105 transition-transform duration-300">
                    <Volume2 className="w-6 h-6 text-primary" />
                    {/* Mini Bouncing Equalizer Bars */}
                    <div className="absolute -bottom-1.5 right-1 flex items-end gap-0.5 h-3 px-1 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/30">
                      <span className="w-0.5 bg-emerald-500 rounded-full animate-sound-1" />
                      <span className="w-0.5 bg-emerald-500 rounded-full animate-sound-2" />
                      <span className="w-0.5 bg-emerald-500 rounded-full animate-sound-3" />
                    </div>
                  </div>
                  <div className="text-[11px] font-mono font-bold text-primary uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>STEP 03</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {t.howItWorks.step3Title}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.howItWorks.step3Desc}
                  </p>
                </div>
                <div className="mt-5 pt-3 border-t border-border/50 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === "kh" ? "សំឡេងអានខ្មែរ និងអង់គ្លេស" : "Dual Spoken Audio"}</span>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── About Us (Mission, Privacy, Community) ── */}
      <section id="about" className="py-20 border-t border-border relative scroll-mt-16 bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <ScrollReveal variant="up">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider border border-primary/20 shadow-xs">
                <HeartHandshake className="w-3.5 h-3.5 animate-pulse" />
                <span>{t.about.sectionBadge}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.about.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.about.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Mission */}
            <ScrollReveal variant="up" delay={0} className="h-full">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-5 border border-emerald-500/20 group-hover:scale-105 transition-transform duration-300">
                    <HeartHandshake className="w-6 h-6 animate-heartbeat" />
                    <span className="absolute inset-0 rounded-2xl bg-emerald-500/10 animate-pulse pointer-events-none" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {t.about.missionTitle}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.about.missionDesc}
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Privacy */}
            <ScrollReveal variant="up" delay={120} className="h-full">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-emerald-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-5 border border-primary/20 group-hover:scale-105 transition-transform duration-300">
                    <span className="absolute inset-0 rounded-2xl border border-emerald-500 animate-shield-protect pointer-events-none" />
                    <Lock className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                    {t.about.privacyTitle}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.about.privacyDesc}
                  </p>
                </div>
              </div>
            </ScrollReveal>

            {/* Community */}
            <ScrollReveal variant="up" delay={240} className="h-full">
              <div className="group h-full p-6 sm:p-7 rounded-2xl border border-border/80 glass-card bento-glow flex flex-col justify-between shadow-sm hover:-translate-y-1.5 hover:border-teal-500/50 hover:shadow-lg transition-all duration-300">
                <div>
                  <div className="relative w-14 h-14 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-5 border border-teal-500/20 group-hover:scale-105 transition-transform duration-300">
                    <BookOpen className="w-6 h-6 group-hover:scale-110 transition-transform duration-300" />
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-teal-400 animate-ping pointer-events-none" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                    {t.about.communityTitle}
                  </h3>
                  <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                    {t.about.communityDesc}
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

      {/* ── Get In Touch / Contact Section ── */}
      <section id="contact" className="py-20 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-6xl">
          <ScrollReveal variant="up">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t.contact.sectionBadge}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.contact.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.contact.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Contact Channels & Inquiries */}
            <div className="lg:col-span-5 space-y-4">
              {/* Direct Support */}
              <ScrollReveal variant="up" delay={0}>
                <div className="p-5 sm:p-6 rounded-2xl border border-border/80 glass-card bento-glow shadow-xs">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold mb-1 text-foreground">
                        {t.contact.emailCardTitle}
                      </h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mb-3">
                        {t.contact.emailCardDesc}
                      </p>
                      <a
                        href="mailto:support@signmate.app"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>support@signmate.app</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* Research & Healthcare */}
              <ScrollReveal variant="up" delay={80}>
                <div className="p-5 sm:p-6 rounded-2xl border border-border/80 glass-card bento-glow shadow-xs">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold mb-1 text-foreground">
                        {t.contact.partnershipCardTitle}
                      </h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mb-3">
                        {t.contact.partnershipCardDesc}
                      </p>
                      <a
                        href="mailto:research@signmate.app"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>research@signmate.app</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </ScrollReveal>

              {/* Deaf Community */}
              <ScrollReveal variant="up" delay={160}>
                <div className="p-5 sm:p-6 rounded-2xl border border-border/80 glass-card bento-glow shadow-xs">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Hand className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold mb-1 text-foreground">
                        {t.contact.communityCardTitle}
                      </h3>
                      <p className="text-muted-foreground text-xs leading-relaxed mb-3">
                        {t.contact.communityCardDesc}
                      </p>
                      <a
                        href="mailto:community@signmate.app"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <span>community@signmate.app</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>

            {/* Right: Interactive Contact Form */}
            <div className="lg:col-span-7">
              <ScrollReveal variant="up" delay={120}>
                <div className="p-6 sm:p-8 rounded-3xl border border-border/90 glass-card bento-glow shadow-xl relative overflow-hidden">
                  <div className="mb-6">
                    <h3 className="text-xl sm:text-2xl font-bold text-foreground">
                      {t.contact.formTitle}
                    </h3>
                    <p className="text-muted-foreground text-xs sm:text-sm mt-1">
                      {t.contact.formSubtitle}
                    </p>
                  </div>

                  {contactSuccess ? (
                    <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
                      <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-xs">
                        <Check className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-foreground">
                          {t.contact.successTitle}
                        </h4>
                        <p className="text-muted-foreground text-xs sm:text-sm mt-1 max-w-md mx-auto">
                          {t.contact.successDesc}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setContactSuccess(false)}
                        className="rounded-xl text-xs font-semibold"
                      >
                        {language === "kh" ? "ផ្ញើសារថ្មីមួយទៀត" : "Send Another Message"}
                      </Button>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-4">
                      {/* Name & Email Row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-primary" />
                            <span>{t.contact.nameLabel}</span>
                          </label>
                          <Input
                            required
                            value={contactForm.name}
                            onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                            placeholder={t.contact.namePlaceholder}
                            className="rounded-xl bg-background/60"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <Mail className="w-3.5 h-3.5 text-primary" />
                            <span>{t.contact.emailLabel}</span>
                          </label>
                          <Input
                            required
                            type="text"
                            inputMode="email"
                            value={contactForm.email}
                            onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                            placeholder={t.contact.emailPlaceholder}
                            className="rounded-xl bg-background/60"
                          />
                        </div>
                      </div>

                      {/* Subject */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <MessageSquare className="w-3.5 h-3.5 text-primary" />
                          <span>{t.contact.subjectLabel}</span>
                        </label>
                        <Input
                          required
                          value={contactForm.subject}
                          onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                          placeholder={t.contact.subjectPlaceholder}
                          className="rounded-xl bg-background/60"
                        />
                        {/* Quick Subject Suggestion Chips */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {[
                            language === "kh" ? "ចម្ងល់អំពី SignMate" : "Question about SignMate",
                            language === "kh" ? "កិច្ចសហការស្រាវជ្រាវ" : "Research Collaboration",
                            language === "kh" ? "ជំនួយបច្ចេកទេស" : "Technical Support",
                            language === "kh" ? "មតិសហគមន៍ជនថ្លង់" : "Deaf Community Review",
                          ].map((topic) => (
                            <button
                              key={topic}
                              type="button"
                              onClick={() => setContactForm({ ...contactForm, subject: topic })}
                              className="text-[10px] px-2 py-0.5 rounded-full border border-border/70 hover:border-primary/50 text-muted-foreground hover:text-foreground bg-muted/40 transition-colors cursor-pointer"
                            >
                              + {topic}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Message */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-foreground">
                          {t.contact.messageLabel}
                        </label>
                        <Textarea
                          required
                          rows={4}
                          value={contactForm.message}
                          onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                          placeholder={t.contact.messagePlaceholder}
                          className="rounded-xl bg-background/60 resize-none min-h-[120px]"
                        />
                      </div>

                      {/* Submit Button */}
                      <Button
                        type="submit"
                        disabled={isSubmittingContact}
                        className="w-full h-11 rounded-xl font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-md cursor-pointer transition-all"
                      >
                        {isSubmittingContact ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>{t.contact.sendingBtn}</span>
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>{t.contact.sendBtn}</span>
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </div>
              </ScrollReveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── Frequently Asked Questions (Shadcn Accordion) ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-3xl">
          <ScrollReveal variant="up">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t.faq.sectionBadge}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
                {t.faq.sectionTitle}
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">
                {t.faq.sectionSubtitle}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal variant="up" delay={120}>
            <div className="rounded-2xl border border-border/80 glass-card p-6 shadow-sm">
              <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
                <AccordionItem value="item-1">
                  <AccordionTrigger className="text-sm sm:text-base font-bold text-foreground">
                    {t.faq.q1}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground">
                    {t.faq.a1}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-2">
                  <AccordionTrigger className="text-sm sm:text-base font-bold text-foreground">
                    {t.faq.q2}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground">
                    {t.faq.a2}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-3">
                  <AccordionTrigger className="text-sm sm:text-base font-bold text-foreground">
                    {t.faq.q3}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground">
                    {t.faq.a3}
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="item-4">
                  <AccordionTrigger className="text-sm sm:text-base font-bold text-foreground">
                    {t.faq.q4}
                  </AccordionTrigger>
                  <AccordionContent className="text-xs sm:text-sm text-muted-foreground">
                    {t.faq.a4}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Call to Action Banner ── */}
      <section className="py-16 border-t border-border bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
          <ScrollReveal variant="scale">
            <div className="rounded-3xl bg-gradient-to-r from-primary/15 via-primary/8 to-transparent border border-primary/25 p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm glass-panel">
              <div className="max-w-xl text-center sm:text-left">
                <h3 className="text-2xl sm:text-3xl font-extrabold mb-2 text-foreground">
                  {t.hero.startTranslating}
                </h3>
                <p className="text-muted-foreground text-xs sm:text-sm leading-relaxed">
                  {t.hero.subtitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 shrink-0">
                <Button
                  asChild
                  size="lg"
                  className="h-12 px-6 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 shadow-md"
                >
                  <Link href="/dashboard">
                    <LayoutDashboard className="mr-2 w-4 h-4" />
                    <span>{t.nav.dashboard}</span>
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-12 px-6 text-sm font-medium rounded-xl border-border/80 glass-card hover:bg-secondary"
                >
                  <Link href="/dashboard?tab=detection">
                    <span>{t.hero.startTranslating}</span>
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60 py-8 bg-card/30 text-muted-foreground text-xs sm:text-sm">
        <div className="container mx-auto px-4 max-w-5xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Hand className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">SignMate</span>
            <span>·</span>
            <span>{t.footer.rights}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs opacity-80">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{t.footer.tagline}</span>
          </div>
        </div>
      </footer>

      {/* ── Immersive Fullscreen Live Demo Modal ── */}
      {isDemoFullscreen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-2xl p-4 sm:p-8 flex flex-col items-center justify-center animate-fade-in">
          <div className="w-full max-w-5xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/40">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="font-mono text-xs text-muted-foreground ml-2 hidden sm:inline-block">
                  signmate.app/bridge/live (Fullscreen Mode)
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>{language === "kh" ? "កាមេរ៉ាផ្ទាល់ ២១ ចំណុចដៃ" : "21 Hand-Points Live"}</span>
                </div>
                <button
                  onClick={() => setIsDemoFullscreen(false)}
                  className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                  title="Close Fullscreen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Gesture Visual Area */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-slate-50 dark:bg-[#030712] flex items-center justify-center overflow-hidden">
              <VolumetricHologramHand
                signKey={currentSample.key}
                signKhmer={currentSample.kh}
                signEnglish={currentSample.en}
                className="w-full h-full"
              />
              <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(16,185,129,0.25)_1px,transparent_1px)] bg-[size:100%_4px]" />

              {/* Subtitle floating pill */}
              <div className="absolute bottom-4 left-4 right-4 z-30 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md p-4 rounded-xl border border-slate-200/90 dark:border-white/10 text-slate-900 dark:text-white flex items-center justify-between shadow-2xl">
                <div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold uppercase tracking-wider mb-0.5">
                    {language === "kh" ? "កាយវិការដែលស្គាល់ផ្ទាល់" : "Live Recognized Gesture"}
                  </div>
                  <div className="text-xl sm:text-2xl font-bold">
                    «{currentSample.kh}» ({currentSample.en})
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "khmer")}
                    className="rounded-lg text-xs gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:bg-white/20 dark:hover:bg-white/30 dark:text-white border border-emerald-500/20 dark:border-transparent shadow-xs px-3 h-9"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>ខ្មែរ (Khmer)</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                    className="rounded-lg text-xs gap-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:bg-white/20 dark:hover:bg-white/30 dark:text-white border border-emerald-500/20 dark:border-transparent shadow-xs px-3 h-9"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>English</span>
                  </Button>
                </div>
              </div>
            </div>

            {/* Sample Selector Bar */}
            <div className="p-4 border-t border-border flex flex-wrap items-center justify-between gap-3 bg-secondary/20">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium mr-1">
                  {t.demo.trySample}:
                </span>
                {sampleSigns.map((item, idx) => (
                  <button
                    key={item.kh}
                    onClick={() => setSelectedSample(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      selectedSample === idx
                        ? "bg-primary text-primary-foreground shadow-sm scale-105"
                        : "bg-secondary/60 hover:bg-secondary text-foreground border border-border/50"
                    }`}
                  >
                    {item.kh}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDemoFullscreen(false)}
                className="text-xs"
              >
                <Minimize2 className="w-3.5 h-3.5 mr-1" />
                <span>{language === "kh" ? "បិទពេញអេក្រង់" : "Exit Fullscreen"}</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
