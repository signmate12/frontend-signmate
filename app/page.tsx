"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";
import { toast } from "sonner";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import { useLanguage } from "@/components/language-provider";
import { ScrollReveal } from "@/components/scroll-reveal";
import { useAuth } from "@/app/auth-provider";
import { DynamicHologramHand } from "@/components/dynamic-hologram-hand";

export default function LandingPage() {
  const { t, language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [selectedSample, setSelectedSample] = useState(0);
  const [isDemoFullscreen, setIsDemoFullscreen] = useState(false);
  const [hologramMode, setHologramMode] = useState<"dynamic" | "video">("dynamic");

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
      key: "yes",
      kh: "ជួយខ្ញុំផង",
      en: "Please help me",
      categoryKh: "គ្រាអាសន្ន",
      categoryEn: "Assistance",
      descKh: "កាយវិការសុំជំនួយដោយភាពថ្លៃថ្នូរ និងរួសរាយ",
      descEn: "Polite request for everyday assistance",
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
  };

  const currentSample = sampleSigns[selectedSample];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200 selection:bg-primary/20 selection:text-primary">
      {/* ── Hero Section (Full-Screen Viewport Hero) ── */}
      <section className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center py-6 sm:py-8 lg:py-10 overflow-hidden px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 w-full">
        {/* Ambient background depth glows */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[600px] sm:w-[1000px] h-[500px] bg-primary/10 dark:bg-primary/15 rounded-full blur-[150px] animate-pulse-glow" />
          <div className="absolute top-1/4 left-1/10 w-80 h-80 bg-emerald-500/8 rounded-full blur-[110px] animate-float" />
          <div className="absolute bottom-1/4 right-1/10 w-96 h-96 bg-primary/8 rounded-full blur-[120px] animate-float-reverse" />
        </div>

        <div className="relative z-10 w-full">
          {/* ── Two-Column Hero: Left Text & CTAs / Right Interactive Demo Showcase ── */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 xl:gap-12 2xl:gap-16 items-center w-full">
            {/* Left Column: Hero Text & Action CTAs (Matching user reference) */}
            <div className="lg:col-span-5 text-center lg:text-left flex flex-col items-center lg:items-start">
              {/* Glassmorphic Pill Badge */}
              <div className="animate-slide-up-1 inline-flex items-center gap-2 px-4 py-1.5 mb-5 rounded-full glass-card bg-primary/10 text-primary text-xs sm:text-sm font-semibold border border-primary/25 shadow-sm">
                <span className="animate-wave text-base">🤝</span>
                <span>{t.hero.badge}</span>
              </div>

              {/* Heading */}
              <h1 className="animate-slide-up-2 text-4xl sm:text-5xl md:text-6xl lg:text-5xl xl:text-6xl 2xl:text-7xl font-extrabold tracking-tight leading-[1.12] mb-5 text-foreground">
                {t.hero.titlePart1}{" "}
                <span className="text-primary relative inline-block">
                  {t.hero.titleHighlight}
                  <span className="absolute -bottom-1.5 left-0 right-0 h-1.5 bg-primary/30 rounded-full blur-[1px]" />
                </span>
              </h1>

              {/* Subtitle */}
              <p className="animate-slide-up-3 text-base sm:text-lg xl:text-xl text-muted-foreground mb-8 leading-relaxed font-normal max-w-2xl">
                {t.hero.subtitle}
              </p>

              {/* Action CTAs */}
              <div className="animate-slide-up-4 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 w-full sm:w-auto mb-8">
                <Button
                  asChild
                  size="lg"
                  className="h-12 sm:h-14 px-8 text-sm sm:text-base font-semibold w-full sm:w-auto rounded-xl bg-primary text-primary-foreground hover:opacity-95 hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-primary/20 transition-all duration-200"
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
                  className="h-12 sm:h-14 px-8 text-sm sm:text-base font-medium w-full sm:w-auto rounded-xl border-border/80 glass-card bg-card/60 hover:bg-secondary/80 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
                >
                  <Link href="/translate">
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

            {/* Right Column: Demo Showcase Cards (Matching user reference) */}
            <div className="lg:col-span-7 w-full">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 xl:gap-5">
                {/* Bento Tile 1: Live Sign Window with Hand Gesture Landmarks */}
                <div className="md:col-span-7 rounded-2xl border border-border/80 glass-card p-4 sm:p-5 bento-glow relative overflow-hidden flex flex-col justify-between shadow-xl">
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
                        {/* Hologram Display Mode Toggle */}
                        <div className="inline-flex items-center bg-secondary/80 rounded-lg p-0.5 text-[10px] border border-border/60">
                          <button
                            onClick={() => setHologramMode("dynamic")}
                            className={`px-2 py-0.5 rounded-md font-semibold transition-all ${
                              hologramMode === "dynamic"
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                            title="Live 21-Landmark Dynamic AI Skeleton"
                          >
                            {language === "kh" ? "២១ ចំណុច AI" : "21-PTS AI"}
                          </button>
                          <button
                            onClick={() => setHologramMode("video")}
                            className={`px-2 py-0.5 rounded-md font-semibold transition-all ${
                              hologramMode === "video"
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            }`}
                            title="3D Hologram Volumetric Scan"
                          >
                            {language === "kh" ? "ហូឡូក្រាម 3D" : "3D HOLO"}
                          </button>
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

                    {/* 3D Glowing Holographic Hand Projection (Dynamic Dataset Landmark Mode & Volumetric Hologram) */}
                    <div className="relative rounded-xl overflow-hidden border border-emerald-500/30 bg-black aspect-[16/10] shadow-inner flex items-center justify-center group">
                      {hologramMode === "dynamic" ? (
                        <DynamicHologramHand
                          signKey={currentSample.key}
                          signKhmer={currentSample.kh}
                          signEnglish={currentSample.en}
                          className="w-full h-full"
                        />
                      ) : (
                        <video
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover object-center scale-105"
                        >
                          <source src="/hologram-hand.mp4" type="video/mp4" />
                          <img
                            src="/demo-hand-landmarks.png"
                            alt="3D Holographic Hand Projection"
                            className="w-full h-full object-cover"
                          />
                        </video>
                      )}

                      {/* Hologram Depth & Cyber Scanline Overlays */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/20 pointer-events-none" />
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.14)_0%,transparent_75%)] pointer-events-none" />
                      <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(16,185,129,0.25)_1px,transparent_1px)] bg-[size:100%_4px]" />

                      {/* Cyber Hologram Status Badge */}
                      <div className="absolute top-2.5 left-2.5 pointer-events-none flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-black/60 border border-emerald-500/30 backdrop-blur-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="font-mono text-[9px] text-emerald-400 font-semibold tracking-wider uppercase">
                          {hologramMode === "dynamic"
                            ? `AI-GESTURE: ${currentSample.key.toUpperCase()}`
                            : "HOLO-PROJECTION 3D"}
                        </span>
                      </div>

                      {/* Detected Subtitle Pill with Instant Audio Player */}
                      <div className="absolute bottom-2.5 left-2.5 right-2.5 bg-neutral-900/90 backdrop-blur-md p-2.5 sm:p-3 rounded-xl border border-white/10 text-white flex items-center justify-between shadow-lg">
                        <div className="min-w-0 pr-2">
                          <div className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider mb-0.5 truncate">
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
                            className="rounded-lg text-[11px] gap-1 bg-white/20 hover:bg-white/30 text-white shadow-sm px-2 h-7"
                            title="Play Khmer Voice"
                          >
                            <Volume2 className="w-3 h-3 text-emerald-400" />
                            <span>ខ្មែរ</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                            className="rounded-lg text-[11px] gap-1 bg-white/20 hover:bg-white/30 text-white shadow-sm px-2 h-7"
                            title="Play English Voice"
                          >
                            <Volume2 className="w-3 h-3 text-primary" />
                            <span>EN</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Sample Signs Clicker Bar */}
                  <div className="mt-3 pt-2.5 border-t border-border/50 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-muted-foreground font-medium mr-0.5">
                      {language === "kh" ? "សាកល្បង:" : "Try:"}
                    </span>
                    {sampleSigns.map((item, idx) => (
                      <button
                        key={item.kh}
                        onClick={() => setSelectedSample(idx)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
                          selectedSample === idx
                            ? "bg-primary text-primary-foreground shadow-sm scale-105"
                            : "bg-secondary/60 hover:bg-secondary text-foreground border border-border/50"
                        }`}
                      >
                        {item.kh}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bento Tile 2: Spoken Voice & Audio Equalizer */}
                <div className="md:col-span-5 rounded-2xl border border-border/80 glass-card p-4 sm:p-5 bento-glow flex flex-col justify-between shadow-xl">
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">
                        {t.showcase.naturalVoiceBadge}
                      </span>
                      <Badge variant="outline" className="text-[9px] border-border font-mono py-0 px-1.5">
                        km-KH
                      </Badge>
                    </div>
                    <h3 className="text-base font-bold text-foreground mb-1">
                      {language === "kh" ? "សំឡេងអានធម្មជាតិ" : "Instant Audio Voice"}
                    </h3>
                    <p className="text-[11px] text-muted-foreground leading-relaxed mb-3">
                      {t.showcase.liveSubtitle}
                    </p>

                    {/* Equalizer Animation Box */}
                    <div className="p-3 rounded-xl bg-secondary/40 border border-border/60 mb-2.5">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground mb-2">
                        <span>{language === "kh" ? "កម្រិតរលកសំឡេង" : "Soundwave Amplitude"}</span>
                        <span className="text-emerald-500 font-bold">100% Crisp</span>
                      </div>
                      <div className="flex items-center gap-1.5 h-9">
                        {[35, 65, 40, 85, 95, 60, 45, 80, 100, 75, 50, 90, 65, 40, 85].map(
                          (height, i) => (
                            <span
                              key={i}
                              style={{ height: `${height}%` }}
                              className="w-1.5 rounded-full bg-primary/80 animate-pulse"
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "khmer")}
                        className="h-7 text-[11px] gap-1 rounded-lg border-primary/30 text-primary hover:bg-primary/10 px-2"
                        title="Test Khmer Voice"
                      >
                        <Volume2 className="w-3 h-3 text-emerald-500" />
                        <span>ខ្មែរ</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                        className="h-7 text-[11px] gap-1 rounded-lg border-primary/30 text-primary hover:bg-primary/10 px-2"
                        title="Test English Voice"
                      >
                        <Volume2 className="w-3 h-3 text-primary" />
                        <span>English</span>
                      </Button>
                    </div>
                    <span className="text-primary font-semibold text-[9px]">Web Speech API</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Feature Highlight Bar (Two-Way Dialogue, Practice, Privacy) ── */}
          <div className="mt-10 lg:mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 text-left">
            {/* Bento Tile 3: Two-Way Conversational Dialogue */}
            <ScrollReveal variant="up" delay={0} className="h-full">
              <div className="h-full rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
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
              <div className="h-full rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
                <div>
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-3">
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
                      95% Match
                    </Badge>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px]">
                  <Link href="/translate" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                    <span>{language === "kh" ? "អនុវត្តឥឡូវនេះ" : "Practice now"}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Bento Tile 5: On-Device Privacy Guarantee */}
            <ScrollReveal variant="up" delay={240} className="h-full">
              <div className="h-full rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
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
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-primary/15 text-primary flex items-center justify-center mb-5">
                    <Camera className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground">
                    {t.features.cameraTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                    {t.features.cameraDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-primary">
                  <Link href="/translate" className="inline-flex items-center gap-1.5 hover:underline">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Image Card */}
            <ScrollReveal variant="up" delay={120} className="h-full">
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-primary/15 text-primary flex items-center justify-center mb-5">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground">
                    {t.features.imageTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                    {t.features.imageDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-primary">
                  <Link href="/translate" className="inline-flex items-center gap-1.5 hover:underline">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>

            {/* Video Card */}
            <ScrollReveal variant="up" delay={240} className="h-full">
              <div className="h-full p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="w-13 h-13 rounded-xl bg-primary/15 text-primary flex items-center justify-center mb-5">
                    <Video className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold mb-2 text-foreground">
                    {t.features.videoTitle}
                  </h3>
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                    {t.features.videoDesc}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-border/50 flex items-center text-xs font-semibold text-primary">
                  <Link href="/translate" className="inline-flex items-center gap-1.5 hover:underline">
                    <span>{t.dashboard.startNow}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </section>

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
                  <Link href="/translate">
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
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full bg-black flex items-center justify-center overflow-hidden">
              {hologramMode === "dynamic" ? (
                <DynamicHologramHand
                  signKey={currentSample.key}
                  signKhmer={currentSample.kh}
                  signEnglish={currentSample.en}
                  className="w-full h-full"
                />
              ) : (
                <video
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-contain scale-100"
                >
                  <source src="/hologram-hand.mp4" type="video/mp4" />
                  <img
                    src="/demo-hand-landmarks.png"
                    alt="Full Screen MediaPipe Gesture Capture"
                    className="w-full h-full object-contain"
                  />
                </video>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 pointer-events-none" />
              <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(16,185,129,0.25)_1px,transparent_1px)] bg-[size:100%_4px]" />

              {/* Subtitle floating pill */}
              <div className="absolute bottom-4 left-4 right-4 bg-neutral-900/90 backdrop-blur-md p-4 rounded-xl border border-white/10 text-white flex items-center justify-between shadow-2xl">
                <div>
                  <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider mb-0.5">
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
                    className="rounded-lg text-xs gap-1.5 bg-white/20 hover:bg-white/30 text-white shadow-sm px-3 h-9"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span>ខ្មែរ (Khmer)</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                    className="rounded-lg text-xs gap-1.5 bg-white/20 hover:bg-white/30 text-white shadow-sm px-3 h-9"
                  >
                    <Volume2 className="w-4 h-4 text-primary" />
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
