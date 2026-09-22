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
  Zap,
  Activity,
  Compass,
} from "lucide-react";
import { toast } from "sonner";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/app/auth-provider";

export default function LandingPage() {
  const { t, language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [selectedSample, setSelectedSample] = useState(0);

  const sampleSigns = [
    {
      kh: "ជំរាបសួរ",
      en: "Hello",
      categoryKh: "ការសួរសុខទុក្ខ",
      categoryEn: "Greetings",
      descKh: "លើកដៃសំពះ ឬបក់ដៃដោយស្នាមញញឹម",
      descEn: "Warm greeting gesture with a welcoming smile",
    },
    {
      kh: "អរគុណ",
      en: "Thank you",
      categoryKh: "ការគួរសម",
      categoryEn: "Courtesy",
      descKh: "កាយវិការដាក់ដៃលើទ្រូង ឬសំពះដោយក្តីគោរព",
      descEn: "Respectful hand-to-chest appreciation gesture",
    },
    {
      kh: "សុខសប្បាយទេ",
      en: "How are you?",
      categoryKh: "ការសន្ទនា",
      categoryEn: "Conversation",
      descKh: "កាយវិការសួរសុខទុក្ខយ៉ាងស្និទ្ធស្នាល",
      descEn: "Gentle inquiry showing care and warmth",
    },
    {
      kh: "ជួយខ្ញុំផង",
      en: "Please help me",
      categoryKh: "គ្រាអាសន្ន",
      categoryEn: "Assistance",
      descKh: "កាយវិការសុំជំនួយដោយភាពថ្លៃថ្នូរ និងរួសរាយ",
      descEn: "Polite request for everyday assistance",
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
      {/* ── Hero Section ── */}
      <section className="relative pt-12 pb-12 md:pt-20 md:pb-16 overflow-hidden px-4">
        {/* Ambient background depth glows */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-8 left-1/2 -translate-x-1/2 w-[600px] sm:w-[900px] h-[400px] bg-primary/10 dark:bg-primary/15 rounded-full blur-[140px] animate-pulse-glow" />
          <div className="absolute top-1/4 left-1/10 w-72 h-72 bg-emerald-500/8 rounded-full blur-[100px] animate-float" />
          <div className="absolute bottom-1/4 right-1/10 w-80 h-80 bg-primary/8 rounded-full blur-[110px] animate-float-reverse" />
        </div>

        <div className="container relative z-10 mx-auto max-w-5xl text-center flex flex-col items-center">
          {/* Glassmorphic Pill Badge */}
          <div className="animate-slide-up-1 inline-flex items-center gap-2 px-4 py-1.5 mb-6 rounded-full glass-card bg-primary/10 text-primary text-xs sm:text-sm font-semibold border border-primary/25 shadow-sm">
            <span className="animate-wave text-base">🤝</span>
            <span>{t.hero.badge}</span>
          </div>

          {/* Heading */}
          <h1 className="animate-slide-up-2 text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight leading-[1.12] mb-6 text-foreground max-w-4xl">
            {t.hero.titlePart1}{" "}
            <span className="text-primary relative inline-block">
              {t.hero.titleHighlight}
              <span className="absolute -bottom-1.5 left-0 right-0 h-1.5 bg-primary/30 rounded-full blur-[1px]" />
            </span>
          </h1>

          {/* Subtitle */}
          <p className="animate-slide-up-3 text-base sm:text-xl text-muted-foreground mb-9 max-w-3xl leading-relaxed font-normal">
            {t.hero.subtitle}
          </p>

          {/* Action CTAs */}
          <div className="animate-slide-up-4 flex flex-col sm:flex-row items-center justify-center gap-3.5 w-full sm:w-auto mb-14">
            <Button
              asChild
              size="lg"
              className="h-13 px-8 text-base font-semibold w-full sm:w-auto rounded-xl bg-primary text-primary-foreground hover:opacity-95 hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-primary/20 transition-all duration-200"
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
              className="h-13 px-8 text-base font-medium w-full sm:w-auto rounded-xl border-border/80 glass-card bg-card/60 hover:bg-secondary/80 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
            >
              <Link href="/translate">
                <Camera className="mr-2 w-5 h-5 text-primary" />
                <span>{t.hero.startTranslating}</span>
              </Link>
            </Button>
          </div>

          {/* ── Modern Bento Grid Product Showcase ── */}
          <div className="w-full max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5 text-left">
              {/* Bento Tile 1 (Col 8, Row 2): Live Face-to-Face Translation Window with Landmarked Photo */}
              <div className="md:col-span-8 rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow relative overflow-hidden flex flex-col justify-between shadow-xl">
                <div>
                  {/* Window Bar */}
                  <div className="flex items-center justify-between pb-4 mb-4 border-b border-border/60">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                      <span className="font-mono text-[11px] text-muted-foreground ml-2 hidden sm:inline-block">
                        signmate.app/bridge/live
                      </span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>{language === "kh" ? "កាមេរ៉ាផ្ទាល់ ២១ ចំណុចដៃ" : "21 Hand-Points Live"}</span>
                    </div>
                  </div>

                    {/* Genuine Signing Hands Photography */}
                    <div className="relative rounded-xl overflow-hidden border border-border/80 bg-neutral-950 aspect-[16/10] sm:aspect-[16/9] shadow-inner">
                      <Image
                        src="https://images.unsplash.com/photo-1516726817505-f5ed825624d8?auto=format&fit=crop&w=1000&q=80"
                        alt="Close up of hands performing sign language gestures"
                        fill
                        className="object-cover opacity-90 hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, 60vw"
                        priority
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/20 to-transparent pointer-events-none" />

                    {/* MediaPipe 21 Hand Landmarks Skeleton & Bounding Box Overlay (Matching Real Gesture Capture) */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-4">
                      <svg className="w-full h-full max-w-[340px] max-h-[260px] drop-shadow-lg" viewBox="0 0 300 240">
                        {/* Magenta Bounding Detection Box (User Reference style) */}
                        <rect
                          x="20"
                          y="15"
                          width="260"
                          height="210"
                          fill="none"
                          stroke="#e11d48"
                          strokeWidth="2.5"
                          rx="8"
                          className="animate-pulse opacity-90"
                        />

                        {/* Palm Root & Connections (White Bones) */}
                        <g stroke="#f8fafc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
                          {/* Wrist to Thumb */}
                          <line x1="120" y1="195" x2="168" y2="162" />
                          <line x1="168" y1="162" x2="208" y2="128" />
                          <line x1="208" y1="128" x2="236" y2="92" />
                          <line x1="236" y1="92" x2="252" y2="68" />

                          {/* Wrist to Index Finger */}
                          <line x1="120" y1="195" x2="160" y2="98" />
                          <line x1="160" y1="98" x2="160" y2="72" />
                          <line x1="160" y1="72" x2="160" y2="52" />
                          <line x1="160" y1="52" x2="160" y2="98" />

                          {/* Wrist to Middle Finger */}
                          <line x1="120" y1="195" x2="135" y2="105" />
                          <line x1="135" y1="105" x2="135" y2="70" />
                          <line x1="135" y1="70" x2="135" y2="50" />
                          <line x1="135" y1="50" x2="135" y2="105" />

                          {/* Wrist to Ring Finger */}
                          <line x1="120" y1="195" x2="108" y2="108" />
                          <line x1="108" y1="108" x2="108" y2="75" />
                          <line x1="108" y1="75" x2="108" y2="55" />
                          <line x1="108" y1="55" x2="108" y2="108" />

                          {/* Wrist to Pinky Finger */}
                          <line x1="120" y1="195" x2="75" y2="120" />
                          <line x1="75" y1="120" x2="82" y2="88" />
                          <line x1="82" y1="88" x2="82" y2="68" />
                          <line x1="82" y1="68" x2="94" y2="102" />

                          {/* Knuckle Transverse Web */}
                          <polyline points="75,120 94,102 108,108 135,105 160,98" fill="none" />
                        </g>

                        {/* 21 MediaPipe Red/White Joint Nodes (Exact to user reference) */}
                        {/* Wrist (0) */}
                        <circle cx="120" cy="195" r="6" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />

                        {/* Thumb (1-4) */}
                        <circle cx="168" cy="162" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="208" cy="128" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="236" cy="92" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="252" cy="68" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />

                        {/* Index (5-8) */}
                        <circle cx="160" cy="98" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="160" cy="72" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="160" cy="52" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                        <circle cx="160" cy="118" r="4.5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />

                        {/* Middle (9-12) */}
                        <circle cx="135" cy="105" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="135" cy="70" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="135" cy="50" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                        <circle cx="135" cy="122" r="4.5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />

                        {/* Ring (13-16) */}
                        <circle cx="108" cy="108" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="108" cy="75" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="108" cy="55" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                        <circle cx="108" cy="125" r="4.5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />

                        {/* Pinky (17-20) */}
                        <circle cx="75" cy="120" r="5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="82" cy="88" r="5.5" fill="#e11d48" stroke="#ffffff" strokeWidth="2" />
                        <circle cx="94" cy="102" r="4.5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                        <circle cx="98" cy="120" r="4.5" fill="#e11d48" stroke="#ffffff" strokeWidth="1.5" />
                      </svg>
                    </div>

                    {/* Detected Subtitle Pill with Instant Audio Player */}
                    <div className="absolute bottom-3 left-3 right-3 bg-neutral-900/85 backdrop-blur-md p-3 sm:p-4 rounded-xl border border-white/10 text-white flex items-center justify-between shadow-lg">
                      <div>
                        <div className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider mb-0.5">
                          {language === "kh" ? "កាយវិការដែលស្គាល់" : "Live Recognized Sign"}
                        </div>
                        <div className="text-lg sm:text-xl font-bold">
                          «{currentSample.kh}» ({currentSample.en})
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "khmer")}
                          className="rounded-lg text-xs gap-1 bg-white/20 hover:bg-white/30 text-white shadow-sm px-2.5 h-8"
                          title="Play Khmer Voice"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>ខ្មែរ</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                          className="rounded-lg text-xs gap-1 bg-white/20 hover:bg-white/30 text-white shadow-sm px-2.5 h-8"
                          title="Play English Voice"
                        >
                          <Volume2 className="w-3.5 h-3.5 text-primary" />
                          <span>English</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sample Signs Clicker Bar */}
                <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap items-center gap-2">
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
              </div>

              {/* Bento Tile 2 (Col 4): Spoken Voice & Audio Equalizer */}
              <div className="md:col-span-4 rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                      {t.showcase.naturalVoiceBadge}
                    </span>
                    <Badge variant="outline" className="text-[10px] border-border font-mono">
                      km-KH
                    </Badge>
                  </div>
                  <h3 className="text-lg font-bold text-foreground mb-1">
                    {language === "kh" ? "សំឡេងអានធម្មជាតិ" : "Instant Audio Voice"}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                    {t.showcase.liveSubtitle}
                  </p>

                  {/* Equalizer Animation Box */}
                  <div className="p-4 rounded-xl bg-secondary/40 border border-border/60 mb-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span>{language === "kh" ? "កម្រិតរលកសំឡេង" : "Soundwave Amplitude"}</span>
                      <span className="text-emerald-500 font-bold">100% Crisp</span>
                    </div>
                    <div className="flex items-center gap-1.5 h-10">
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

                <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "khmer")}
                      className="h-7 text-xs gap-1 rounded-lg border-primary/30 text-primary hover:bg-primary/10 px-2"
                      title="Test Khmer Voice"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>ខ្មែរ</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void handleSpeak(currentSample.kh, currentSample.en, "english")}
                      className="h-7 text-xs gap-1 rounded-lg border-primary/30 text-primary hover:bg-primary/10 px-2"
                      title="Test English Voice"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-primary" />
                      <span>English</span>
                    </Button>
                  </div>
                  <span className="text-primary font-semibold text-[10px]">Web Speech API</span>
                </div>
              </div>

              {/* Bento Tile 3 (Col 4): Two-Way Conversational Dialogue */}
              <div className="md:col-span-4 rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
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

              {/* Bento Tile 4 (Col 4): Sign Practice & Daily Learning */}
              <div className="md:col-span-4 rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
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

              {/* Bento Tile 5 (Col 4): On-Device Privacy Guarantee */}
              <div className="md:col-span-4 rounded-2xl border border-border/80 glass-card p-5 sm:p-6 bento-glow flex flex-col justify-between shadow-xl">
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
            </div>
          </div>
        </div>
      </section>

      {/* ── Ways to Communicate Bento Cards ── */}
      <section id="features" className="py-20 bg-card/25 border-t border-border relative scroll-mt-16">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
              {t.features.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              {t.features.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Camera Card */}
            <div className="p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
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

            {/* Image Card */}
            <div className="p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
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

            {/* Video Card */}
            <div className="p-7 rounded-2xl border border-border/80 glass-card bento-glow hover:border-primary/50 shadow-sm flex flex-col justify-between">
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
          </div>
        </div>
      </section>

      {/* ── Audience & Community Section ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Deaf Community */}
            <div className="p-5 rounded-2xl border border-border/80 glass-card bento-glow">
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

            {/* Families */}
            <div className="p-5 rounded-2xl border border-border/80 glass-card bento-glow">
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

            {/* Public Desks & Clinics */}
            <div className="p-5 rounded-2xl border border-border/80 glass-card bento-glow">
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

            {/* Students */}
            <div className="p-5 rounded-2xl border border-border/80 glass-card bento-glow">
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
          </div>
        </div>
      </section>

      {/* ── Frequently Asked Questions (Shadcn Accordion) ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-3xl">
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
        </div>
      </section>

      {/* ── Call to Action Banner ── */}
      <section className="py-16 border-t border-border bg-background">
        <div className="container mx-auto px-4 max-w-5xl">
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
    </div>
  );
}
