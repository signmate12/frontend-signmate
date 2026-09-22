"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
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
  Play,
  HelpCircle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/app/auth-provider";

export default function LandingPage() {
  const { t, language } = useLanguage();
  const { isAuthenticated } = useAuth();
  const [selectedSample, setSelectedSample] = useState(0);
  const [activeShowcaseTab, setActiveShowcaseTab] = useState("live");

  const sampleSigns = [
    {
      kh: "ជំរាបសួរ",
      en: "Hello",
      descKh: "លើកដៃសំពះ ឬបក់ដៃដោយស្នាមញញឹម",
      descEn: "Warm greeting gesture with a welcoming smile",
    },
    {
      kh: "អរគុណ",
      en: "Thank you",
      descKh: "កាយវិការដាក់ដៃលើទ្រូង ឬសំពះដោយក្តីគោរព",
      descEn: "Respectful hand-to-chest appreciation gesture",
    },
    {
      kh: "សុខសប្បាយទេ",
      en: "How are you?",
      descKh: "កាយវិការសួរសុខទុក្ខយ៉ាងស្និទ្ធស្នាល",
      descEn: "Gentle inquiry showing care and warmth",
    },
    {
      kh: "ជួយខ្ញុំផង",
      en: "Please help me",
      descKh: "កាយវិការសុំជំនួយដោយភាពថ្លៃថ្នូរ និងរួសរាយ",
      descEn: "Polite request for everyday assistance",
    },
  ];

  const handleSpeak = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === "kh" ? "km-KH" : "en-US";
      window.speechSynthesis.speak(utterance);
    }
  };

  const currentSample = sampleSigns[selectedSample];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200 selection:bg-primary/20 selection:text-primary">
      {/* ── Hero Section ── */}
      <section className="relative pt-12 pb-16 md:pt-20 md:pb-24 overflow-hidden px-4">
        {/* Ambient background aura */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[600px] sm:w-[900px] h-[450px] bg-primary/10 dark:bg-primary/15 rounded-full blur-[140px] animate-pulse-glow" />
          <div className="absolute top-1/3 left-1/10 w-72 h-72 bg-emerald-500/8 rounded-full blur-[100px] animate-float" />
          <div className="absolute bottom-1/4 right-1/10 w-80 h-80 bg-primary/8 rounded-full blur-[110px] animate-float-reverse" />
        </div>

        <div className="container relative z-10 mx-auto max-w-5xl text-center flex flex-col items-center">
          {/* Badge */}
          <div className="animate-slide-up-1 inline-flex items-center gap-2 px-4 py-1.5 mb-6 rounded-full bg-primary/10 text-primary text-xs sm:text-sm font-semibold border border-primary/25 shadow-sm backdrop-blur-md">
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
          <p className="animate-slide-up-3 text-base sm:text-xl md:text-2xl text-muted-foreground mb-9 max-w-3xl leading-relaxed font-normal">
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
              className="h-13 px-8 text-base font-medium w-full sm:w-auto rounded-xl border-border/80 bg-card/60 hover:bg-secondary/70 hover:scale-[1.02] active:scale-[0.98] backdrop-blur-sm transition-all duration-200"
            >
              <Link href="/translate">
                <Camera className="mr-2 w-5 h-5 text-primary" />
                <span>{t.hero.startTranslating}</span>
              </Link>
            </Button>
          </div>

          {/* ── High-Fidelity Product Window Mockup with Real Communicator Imagery ── */}
          <div className="animate-slide-up-4 w-full max-w-4xl mx-auto rounded-2xl border border-border/80 bg-card/90 shadow-2xl overflow-hidden backdrop-blur-xl transition-all hover:border-primary/40 group">
            {/* Window Top bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-muted/40 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <Separator orientation="vertical" className="h-3.5 mx-1" />
                <span className="font-mono text-[11px] text-foreground/80 hidden sm:inline-block">
                  signmate.app/bridge/live
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  {t.showcase.accuracyBadge}
                </span>
              </div>
            </div>

            {/* Window Content: Interactive Showcase Tabs */}
            <div className="p-4 sm:p-6 bg-card/40">
              <Tabs
                defaultValue="live"
                value={activeShowcaseTab}
                onValueChange={setActiveShowcaseTab}
                className="w-full"
              >
                <div className="flex items-center justify-center mb-6">
                  <TabsList className="bg-muted/70 p-1 rounded-xl">
                    <TabsTrigger
                      value="live"
                      className="rounded-lg text-xs sm:text-sm font-medium gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{t.showcase.tabLive}</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="dialogue"
                      className="rounded-lg text-xs sm:text-sm font-medium gap-1.5"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{t.showcase.tabDialogue}</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value="practice"
                      className="rounded-lg text-xs sm:text-sm font-medium gap-1.5"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{t.showcase.tabLearn}</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                {/* Tab 1: Live Face-to-Face Translation Preview */}
                <TabsContent value="live" className="mt-0">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                    {/* Left: Communicator Video Feed Preview with Landmarked Image */}
                    <div className="md:col-span-7 relative rounded-xl overflow-hidden border border-border/80 bg-neutral-950 aspect-[4/3] sm:aspect-[16/10] shadow-inner">
                      <Image
                        src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80"
                        alt="Deaf communicator signing with hands"
                        fill
                        className="object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                        sizes="(max-width: 768px) 100vw, 50vw"
                        priority
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/90 via-neutral-950/20 to-neutral-950/10 pointer-events-none" />

                      {/* Simulated Hand Landmark Point Overlay */}
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <svg className="w-full h-full opacity-70" viewBox="0 0 400 300">
                          {/* Left hand landmark constellation */}
                          <polyline
                            points="120,180 130,160 145,150 160,165 150,195 120,180"
                            fill="none"
                            stroke="#15803d"
                            strokeWidth="2"
                            strokeDasharray="4 2"
                          />
                          <circle cx="120" cy="180" r="4" fill="#bbf36b" />
                          <circle cx="130" cy="160" r="4" fill="#bbf36b" />
                          <circle cx="145" cy="150" r="4" fill="#bbf36b" />
                          <circle cx="160" cy="165" r="4" fill="#bbf36b" />
                          <circle cx="150" cy="195" r="4" fill="#bbf36b" />

                          {/* Right hand landmark constellation */}
                          <polyline
                            points="250,170 265,145 285,140 295,160 280,190 250,170"
                            fill="none"
                            stroke="#15803d"
                            strokeWidth="2"
                            strokeDasharray="4 2"
                          />
                          <circle cx="250" cy="170" r="4" fill="#bbf36b" />
                          <circle cx="265" cy="145" r="4" fill="#bbf36b" />
                          <circle cx="285" cy="140" r="4" fill="#bbf36b" />
                          <circle cx="295" cy="160" r="4" fill="#bbf36b" />
                          <circle cx="280" cy="190" r="4" fill="#bbf36b" />
                        </svg>
                      </div>

                      {/* Video Live Badge Overlay */}
                      <div className="absolute top-3 left-3 flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-black/60 text-white backdrop-blur-md border border-white/10">
                          <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                          <span>{language === "kh" ? "កាមេរ៉ាផ្ទាល់" : "Live Camera"}</span>
                        </span>
                      </div>

                      {/* Active detected phrase subtitle */}
                      <div className="absolute bottom-3 left-3 right-3 bg-black/75 backdrop-blur-md p-3 rounded-lg border border-white/10 text-white flex items-center justify-between">
                        <div>
                          <div className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
                            {language === "kh" ? "សញ្ញាកាយវិការស្គាល់" : "Gesture Recognized"}
                          </div>
                          <div className="text-base font-bold">«ជំរាបសួរ» (Formal Greeting)</div>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleSpeak("ជំរាបសួរ")}
                          className="h-8 px-2.5 rounded-lg text-xs gap-1.5 bg-white/20 hover:bg-white/30 text-white"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{language === "kh" ? "ស្តាប់សំឡេង" : "Play Voice"}</span>
                        </Button>
                      </div>
                    </div>

                    {/* Right: Partner Real-Time Voice & Dialogue Panel */}
                    <div className="md:col-span-5 flex flex-col justify-between p-4 sm:p-5 rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm space-y-4 text-left">
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-xs font-semibold text-primary uppercase tracking-wider">
                            {t.showcase.naturalVoiceBadge}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-mono">
                            Khmer Audio
                          </span>
                        </div>

                        {/* Spoken voice soundwave visualizer */}
                        <div className="p-3.5 rounded-xl bg-secondary/40 border border-border/60 mb-4">
                          <div className="flex items-center justify-between text-xs font-medium text-foreground mb-2">
                            <span>{language === "kh" ? "សំឡេងនិយាយចេញ" : "Voice Output"}</span>
                            <span className="text-primary font-bold">km-KH</span>
                          </div>
                          <div className="flex items-center gap-1 h-7">
                            {[40, 70, 30, 85, 95, 60, 45, 80, 100, 75, 50, 90, 65, 35].map(
                              (height, i) => (
                                <span
                                  key={i}
                                  style={{ height: `${height}%` }}
                                  className="w-1.5 rounded-full bg-primary/70 animate-pulse"
                                />
                              )
                            )}
                          </div>
                        </div>

                        {/* Dialogue Thread */}
                        <div className="space-y-2.5 text-xs">
                          <div className="bg-primary/10 border border-primary/20 p-2.5 rounded-lg text-foreground">
                            <span className="font-semibold text-primary block mb-0.5">
                              {language === "kh" ? "បងប្អូនថ្លង់ (កាយវិការ):" : "Deaf Signer (Gesture):"}
                            </span>
                            «ជំរាបសួរ លោកគ្រូពេទ្យ»
                          </div>
                          <div className="bg-secondary/60 border border-border/70 p-2.5 rounded-lg text-foreground">
                            <span className="font-semibold text-muted-foreground block mb-0.5">
                              {language === "kh" ? "ដៃគូស្តាប់ឮ (ការឆ្លើយតប):" : "Hearing Partner (Reply):"}
                            </span>
                            «សួស្តីបាទ! តើថ្ងៃនេះសុខសប្បាយជាទេ?»
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                          <span>{language === "kh" ? "ដំណើរការផ្ទាល់លើឧបករណ៍" : "On-device processing"}</span>
                        </span>
                        <Link
                          href="/translate"
                          className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
                        >
                          <span>{language === "kh" ? "សាកល្បងផ្ទាល់" : "Try live"}</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 2: Two-Way Dialogue in Community */}
                <TabsContent value="dialogue" className="mt-0">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-6 relative rounded-xl overflow-hidden border border-border/80 aspect-[16/10]">
                      <Image
                        src="https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=800&q=80"
                        alt="Warm human hands connecting with empathy"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 text-white">
                        <p className="text-xs font-semibold">
                          {language === "kh"
                            ? "ការសន្ទនាដោយក្តីស្រឡាញ់ និងការយោគយល់"
                            : "Warm, respectful connection across daily life"}
                        </p>
                      </div>
                    </div>
                    <div className="md:col-span-6 p-4 sm:p-5 text-left space-y-3">
                      <h3 className="text-lg font-bold text-foreground">
                        {language === "kh"
                          ? "ការប្រាស្រ័យទាក់ទងដោយស្មើភាព និងឯករាជ្យ"
                          : "Equal, Independent Everyday Conversations"}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {language === "kh"
                          ? "SignMate ជួយឱ្យបងប្អូនថ្លង់អាចទៅផ្សារ មន្ទីរពេទ្យ ឬសាលារៀន ដោយទំនុកចិត្តខ្ពស់ អាចប្រាស្រ័យទាក់ទងជាមួយអ្នកស្តាប់ឮបានដោយរលូន មិនចាំបាច់មានអ្នកបកប្រែឈរអមដំណើរឡើយ។"
                          : "SignMate empowers Deaf individuals to visit clinics, neighborhood markets, and offices independently, holding direct conversations with hearing staff and neighbors with complete dignity."}
                      </p>
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Badge variant="secondary" className="text-xs">
                          {language === "kh" ? "🏥 មន្ទីរពេទ្យ" : "🏥 Clinics"}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {language === "kh" ? "🏪 ផ្សារ និងហាងទំនិញ" : "🏪 Markets"}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {language === "kh" ? "🏡 ក្រុមគ្រួសារ" : "🏡 Family Homes"}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* Tab 3: Sign Practice & Vocabulary */}
                <TabsContent value="practice" className="mt-0">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-6 relative rounded-xl overflow-hidden border border-border/80 aspect-[16/10]">
                      <Image
                        src="https://images.unsplash.com/photo-1531545514256-b1400bc00f31?auto=format&fit=crop&w=800&q=80"
                        alt="Student learning Khmer Sign Language"
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-3 text-white">
                        <p className="text-xs font-semibold">
                          {language === "kh"
                            ? "ការអនុវត្តវាក្យសព្ទ និងកាយវិការដៃត្រឹមត្រូវ"
                            : "Interactive gesture practice and feedback"}
                        </p>
                      </div>
                    </div>
                    <div className="md:col-span-6 p-4 sm:p-5 text-left space-y-3">
                      <h3 className="text-lg font-bold text-foreground">
                        {language === "kh"
                          ? "រៀន និងពង្រឹងភាពស្ទាត់ជំនាញ"
                          : "Practice Vocabulary & Build Conversational Fluency"}
                      </h3>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {language === "kh"
                          ? "សិស្ស និងក្រុមគ្រួសារអាចអនុវត្តកាយវិការសញ្ញាខ្មែរនៅមុខកាមេរ៉ា ដោយទទួលបានការបញ្ជាក់ពីភាពត្រឹមត្រូវភ្លាមៗ រួមជាមួយអត្ថន័យ និងសំឡេងអាន។"
                          : "Learners, students, and family members practice Cambodian sign gestures in front of the camera, receiving instantaneous hand-shape feedback, Khmer definitions, and accurate pronunciations."}
                      </p>
                      <Button asChild size="sm" className="rounded-xl mt-2 text-xs font-semibold">
                        <Link href="/dashboard">
                          <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                          <span>{language === "kh" ? "បើកបណ្ណាល័យសញ្ញា" : "Explore Dictionary"}</span>
                        </Link>
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Person-to-Person Communication Bridge Demo ── */}
      <section id="demo" className="py-20 bg-card/35 border-t border-border relative scroll-mt-16">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-3 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.demo.sectionBadge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3 text-foreground">
              {t.demo.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base">
              {t.demo.sectionSubtitle}
            </p>
          </div>

          {/* Sample Signs Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-8">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground mr-1">
              {t.demo.trySample}:
            </span>
            {sampleSigns.map((item, idx) => (
              <button
                key={item.kh}
                onClick={() => setSelectedSample(idx)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 ${
                  selectedSample === idx
                    ? "bg-primary text-primary-foreground shadow-sm scale-105"
                    : "bg-card border border-border/80 hover:border-primary/50 text-foreground"
                }`}
              >
                {language === "kh" ? item.kh : item.en}
              </button>
            ))}
          </div>

          {/* Interactive Flow Visualizer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch relative">
            {/* Left: Deaf Signer */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
                    <Hand className="w-3.5 h-3.5" />
                    {t.demo.signerRole}
                  </span>
                  <span className="text-2xl animate-wave">✋</span>
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">
                  {language === "kh" ? currentSample.kh : currentSample.en}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                  {language === "kh" ? currentSample.descKh : currentSample.descEn}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-3.5 border border-border/50 text-xs text-muted-foreground flex items-center gap-2">
                <Smile className="w-4 h-4 text-primary shrink-0" />
                <span>{t.demo.signerAction}</span>
              </div>
            </Card>

            {/* Center: SignMate Natural Bridge */}
            <Card className="bg-gradient-to-b from-primary/10 to-primary/5 border-primary/30 shadow-md rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
              <div className="text-center">
                <div className="w-12 h-12 mx-auto rounded-xl bg-primary text-primary-foreground flex items-center justify-center mb-3 shadow-md">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-base text-foreground mb-1">
                  {t.demo.bridgeTitle}
                </h4>
                <p className="text-xs text-muted-foreground mb-5">
                  {t.demo.bridgeDesc}
                </p>
              </div>

              {/* Spoken output box with TTS button */}
              <div className="bg-card rounded-xl p-4 border border-primary/25 shadow-sm text-center">
                <div className="text-[11px] font-semibold text-primary mb-1 uppercase tracking-wider">
                  {language === "kh" ? "សំឡេងអានចេញភ្លាមៗ" : "Instant Spoken Voice"}
                </div>
                <div className="text-2xl font-extrabold text-foreground mb-3">
                  «{currentSample.kh}»
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleSpeak(currentSample.kh)}
                  className="rounded-full border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground text-xs gap-1.5 mx-auto"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "ស្តាប់សំឡេង" : "Hear Voice"}</span>
                </Button>
              </div>

              <div className="mt-3 text-center">
                <span className="text-[11px] text-muted-foreground">
                  {language === "kh"
                    ? "✓ ដំណើរការផ្ទាល់ក្នុងកាមេរ៉ា · គ្មានការថតរក្សាទុក"
                    : "✓ On-device translation · Strictly confidential"}
                </span>
              </div>
            </Card>

            {/* Right: Hearing Partner */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
                    <Users className="w-3.5 h-3.5" />
                    {t.demo.partnerRole}
                  </span>
                  <span className="text-2xl">😊</span>
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">
                  {language === "kh" ? "ស្តាប់ឮ និងឆ្លើយតបវិញ" : "Understands and Replies"}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                  {t.demo.partnerAction}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-3.5 border border-border/50 text-xs text-muted-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                <span>
                  {language === "kh"
                    ? "ការសន្ទនាពីរផ្លូវដោយមិនចាំបាច់មានអ្នកបកប្រែម្នាក់ទៀត"
                    : "Direct 2-way conversation without needing a 3rd party"}
                </span>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Features Section ── */}
      <section id="features" className="py-20 bg-background border-t border-border relative scroll-mt-16">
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
            <Card className="bg-card border-border/80 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-7 pb-7 px-6">
                <div className="w-13 h-13 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-5 transition-colors">
                  <Camera className="w-6 h-6 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                  {t.features.cameraTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                  {t.features.cameraDesc}
                </p>
              </CardContent>
            </Card>

            {/* Image Card */}
            <Card className="bg-card border-border/80 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-7 pb-7 px-6">
                <div className="w-13 h-13 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-5 transition-colors">
                  <ImageIcon className="w-6 h-6 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                  {t.features.imageTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                  {t.features.imageDesc}
                </p>
              </CardContent>
            </Card>

            {/* Video Card */}
            <Card className="bg-card border-border/80 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-7 pb-7 px-6">
                <div className="w-13 h-13 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-5 transition-colors">
                  <Video className="w-6 h-6 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-lg font-bold mb-2 text-foreground group-hover:text-primary transition-colors">
                  {t.features.videoTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                  {t.features.videoDesc}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Audience & Community Section ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-card/25">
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
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-all">
              <CardContent className="pt-6 pb-6 px-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Hand className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.deafTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.deafDesc}
                </p>
              </CardContent>
            </Card>

            {/* Families */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-all">
              <CardContent className="pt-6 pb-6 px-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Heart className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.familyTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.familyDesc}
                </p>
              </CardContent>
            </Card>

            {/* Public Desks & Clinics */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-all">
              <CardContent className="pt-6 pb-6 px-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.publicTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.publicDesc}
                </p>
              </CardContent>
            </Card>

            {/* Students */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-all">
              <CardContent className="pt-6 pb-6 px-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.studentsTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.audience.studentsDesc}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── Frequently Asked Questions (Accordion) ── */}
      <section className="py-20 border-t border-border relative scroll-mt-16 bg-background">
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

          <Accordion type="single" collapsible defaultValue="item-1" className="w-full">
            <AccordionItem value="item-1">
              <AccordionTrigger className="text-sm sm:text-base font-bold">
                {t.faq.q1}
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm">
                {t.faq.a1}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger className="text-sm sm:text-base font-bold">
                {t.faq.q2}
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm">
                {t.faq.a2}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger className="text-sm sm:text-base font-bold">
                {t.faq.q3}
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm">
                {t.faq.a3}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-4">
              <AccordionTrigger className="text-sm sm:text-base font-bold">
                {t.faq.q4}
              </AccordionTrigger>
              <AccordionContent className="text-xs sm:text-sm">
                {t.faq.a4}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      {/* ── Call to Action Banner ── */}
      <section className="py-16 border-t border-border bg-card/40">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="rounded-3xl bg-gradient-to-r from-primary/15 via-primary/8 to-transparent border border-primary/25 p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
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
                className="h-12 px-6 text-sm font-medium rounded-xl border-border bg-card/80 hover:bg-secondary"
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
      <footer className="border-t border-border/60 py-8 bg-background text-muted-foreground text-xs sm:text-sm">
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
