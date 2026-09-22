"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
} from "lucide-react";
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
    <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-200">
      {/* ── Full-Screen Hero Section ── */}
      <section className="relative min-h-[calc(100vh-4rem)] flex flex-col justify-center items-center overflow-hidden px-4 py-12">
        {/* Animated Radial Background Ambient Depth */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] sm:w-[750px] h-[400px] bg-primary/10 dark:bg-primary/12 rounded-full blur-[130px] animate-pulse-glow" />
          <div className="absolute top-1/4 left-1/5 w-64 h-64 bg-primary/6 rounded-full blur-[90px] animate-float" />
          <div className="absolute bottom-1/4 right-1/5 w-72 h-72 bg-primary/6 rounded-full blur-[100px] animate-float-reverse" />
        </div>

        {/* Hero Content Container */}
        <div className="container relative z-10 mx-auto px-4 text-center max-w-4xl flex flex-col items-center my-auto">
          {/* Animated Badge */}
          <div className="animate-slide-up-1 inline-flex items-center gap-2.5 px-4 py-1.5 mb-8 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/25 shadow-[0_0_15px_rgba(21,128,61,0.12)] backdrop-blur-sm transition-transform hover:scale-105">
            <span className="animate-wave text-base">🤝</span>
            <span className="tracking-tight">{t.hero.badge}</span>
          </div>

          {/* Animated Heading */}
          <h1 className="animate-slide-up-2 text-4xl sm:text-5xl md:text-6xl lg:text-[4.5rem] font-extrabold tracking-tight leading-[1.15] mb-6 text-foreground">
            {t.hero.titlePart1}{" "}
            <span className="text-primary relative inline-block">
              {t.hero.titleHighlight}
              <span className="absolute -bottom-1 left-0 right-0 h-1 bg-primary/30 rounded-full blur-[1px]" />
            </span>
          </h1>

          {/* Animated Subtitle */}
          <p className="animate-slide-up-3 text-lg sm:text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl sm:max-w-3xl mx-auto leading-relaxed font-normal">
            {t.hero.subtitle}
          </p>

          {/* Animated CTA Buttons */}
          <div className="animate-slide-up-4 flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto">
            <Button
              asChild
              size="lg"
              className="group h-14 px-8 text-base sm:text-lg font-semibold w-full sm:w-auto rounded-xl bg-primary text-primary-foreground hover:opacity-95 hover:scale-[1.03] active:scale-[0.98] shadow-lg shadow-primary/20 hover:shadow-primary/35 transition-all duration-200"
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
                <ArrowRight className="ml-2 w-5 h-5 transition-transform duration-200 group-hover:translate-x-1.5" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-14 px-8 text-base sm:text-lg font-medium w-full sm:w-auto rounded-xl border-border bg-card/60 hover:bg-secondary/70 hover:scale-[1.02] active:scale-[0.98] backdrop-blur-sm transition-all duration-200"
            >
              <Link href="/translate">
                <Camera className="mr-2 w-5 h-5 text-primary" />
                <span>{t.hero.startTranslating}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Bottom Scroll Indicator */}
        <div className="relative z-10 mt-auto pt-6 pb-2 text-center animate-slide-up-4">
          <Link
            href="#demo"
            className="inline-flex flex-col items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors group"
          >
            <span className="font-medium tracking-wide text-[11px] uppercase opacity-75 group-hover:opacity-100">
              {t.hero.scrollPrompt}
            </span>
            <div className="p-1 rounded-full bg-secondary/50 group-hover:bg-secondary transition-colors">
              <ChevronDown className="w-4 h-4 animate-bounce-soft text-primary" />
            </div>
          </Link>
        </div>
      </section>

      {/* ── Interactive Communication Bridge Demo Section ── */}
      <section id="demo" className="py-20 bg-card/30 border-t border-border relative scroll-mt-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.demo.sectionBadge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-foreground">
              {t.demo.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg">
              {t.demo.sectionSubtitle}
            </p>
          </div>

          {/* Sample Signs Selector */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-10">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground mr-1">
              {t.demo.trySample}:
            </span>
            {sampleSigns.map((item, idx) => (
              <button
                key={item.kh}
                onClick={() => setSelectedSample(idx)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  selectedSample === idx
                    ? "bg-primary text-primary-foreground shadow-sm scale-105"
                    : "bg-card border border-border hover:border-primary/50 text-foreground"
                }`}
              >
                {language === "kh" ? item.kh : item.en}
              </button>
            ))}
          </div>

          {/* Interactive Flow Visualizer */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch relative">
            {/* Left: Deaf Signer */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
                    <Hand className="w-3.5 h-3.5" />
                    {t.demo.signerRole}
                  </span>
                  <span className="text-2xl animate-wave">✋</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {language === "kh" ? currentSample.kh : currentSample.en}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {language === "kh" ? currentSample.descKh : currentSample.descEn}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-4 border border-border/50 text-xs text-muted-foreground flex items-center gap-2">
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
                <p className="text-xs text-muted-foreground mb-6">
                  {t.demo.bridgeDesc}
                </p>
              </div>

              {/* Spoken output box with TTS button */}
              <div className="bg-card rounded-xl p-4 border border-primary/25 shadow-sm text-center">
                <div className="text-xs font-medium text-primary mb-1 uppercase tracking-wider">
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

              <div className="mt-4 text-center">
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
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-1 rounded-full">
                    <Users className="w-3.5 h-3.5" />
                    {t.demo.partnerRole}
                  </span>
                  <span className="text-2xl">😊</span>
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2">
                  {language === "kh" ? "ស្តាប់ឮ និងឆ្លើយតបវិញ" : "Understands and Replies"}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {t.demo.partnerAction}
                </p>
              </div>
              <div className="rounded-xl bg-secondary/50 p-4 border border-border/50 text-xs text-muted-foreground flex items-center gap-2">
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
      <section id="features" className="py-24 bg-background border-t border-border relative scroll-mt-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-foreground">
              {t.features.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg">
              {t.features.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Camera Card */}
            <Card className="bg-card border-border/70 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-14 h-14 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-6 transition-colors">
                  <Camera className="w-7 h-7 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">
                  {t.features.cameraTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                  {t.features.cameraDesc}
                </p>
              </CardContent>
            </Card>

            {/* Image Card */}
            <Card className="bg-card border-border/70 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-14 h-14 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-6 transition-colors">
                  <ImageIcon className="w-7 h-7 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">
                  {t.features.imageTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                  {t.features.imageDesc}
                </p>
              </CardContent>
            </Card>

            {/* Video Card */}
            <Card className="bg-card border-border/70 hover:border-primary/40 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-14 h-14 rounded-xl bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center mb-6 transition-colors">
                  <Video className="w-7 h-7 text-primary transition-transform group-hover:scale-110 duration-200" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground group-hover:text-primary transition-colors">
                  {t.features.videoTitle}
                </h3>
                <p className="text-muted-foreground leading-relaxed text-sm sm:text-base">
                  {t.features.videoDesc}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── How It Works Section ── */}
      <section id="how-it-works" className="py-24 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              <span>{t.howItWorks.sectionBadge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-foreground">
              {t.howItWorks.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg">
              {t.howItWorks.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {/* Step 1 */}
            <div className="relative flex flex-col p-8 rounded-2xl bg-card border border-border shadow-sm hover:border-primary/30 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 font-bold text-lg group-hover:scale-110 transition-transform">
                <Hand className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground">
                {t.howItWorks.step1Title}
              </h3>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.howItWorks.step1Desc}
              </p>
            </div>

            {/* Step 2 */}
            <div className="relative flex flex-col p-8 rounded-2xl bg-card border border-border shadow-sm hover:border-primary/30 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 font-bold text-lg group-hover:scale-110 transition-transform">
                <Volume2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground">
                {t.howItWorks.step2Title}
              </h3>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.howItWorks.step2Desc}
              </p>
            </div>

            {/* Step 3 */}
            <div className="relative flex flex-col p-8 rounded-2xl bg-card border border-border shadow-sm hover:border-primary/30 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6 font-bold text-lg group-hover:scale-110 transition-transform">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-3 text-foreground">
                {t.howItWorks.step3Title}
              </h3>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                {t.howItWorks.step3Desc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Audience & Community Section ── */}
      <section className="py-24 border-t border-border relative scroll-mt-16 bg-background">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5" />
              <span>{t.audience.sectionBadge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-foreground">
              {t.audience.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg">
              {t.audience.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Deaf Community */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-all">
              <CardContent className="pt-6 pb-6 px-5">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Hand className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold mb-2 text-foreground">
                  {t.audience.deafTitle}
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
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
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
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
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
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
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {t.audience.studentsDesc}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ── About Us Section ── */}
      <section id="about" className="py-24 border-t border-border relative scroll-mt-16 bg-card/25">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-4 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
              <HeartHandshake className="w-3.5 h-3.5" />
              <span>{t.about.sectionBadge}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4 text-foreground">
              {t.about.sectionTitle}
            </h2>
            <p className="text-muted-foreground text-base sm:text-lg">
              {t.about.sectionSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {/* Mission */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-colors">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 text-primary">
                  <HeartHandshake className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground">
                  {t.about.missionTitle}
                </h3>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  {t.about.missionDesc}
                </p>
              </CardContent>
            </Card>

            {/* Privacy */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-colors">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 text-primary">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground">
                  {t.about.privacyTitle}
                </h3>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  {t.about.privacyDesc}
                </p>
              </CardContent>
            </Card>

            {/* Built for Cambodia */}
            <Card className="bg-card border-border/80 shadow-sm rounded-2xl hover:border-primary/40 transition-colors">
              <CardContent className="pt-8 pb-8 px-6">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 text-primary">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground">
                  {t.about.communityTitle}
                </h3>
                <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
                  {t.about.communityDesc}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* CTA Banner */}
          <div className="rounded-3xl bg-gradient-to-r from-primary/15 via-primary/8 to-transparent border border-primary/20 p-8 sm:p-12 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="max-w-xl text-center sm:text-left">
              <h3 className="text-2xl sm:text-3xl font-bold mb-2 text-foreground">
                {t.hero.startTranslating}
              </h3>
              <p className="text-muted-foreground text-sm sm:text-base">
                {t.hero.subtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-3 shrink-0">
              <Button
                asChild
                size="lg"
                className="h-12 px-6 text-base font-semibold rounded-xl bg-primary text-primary-foreground hover:opacity-90 shadow-md"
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
                className="h-12 px-6 text-base font-medium rounded-xl border-border bg-card/80 hover:bg-secondary"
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
      <footer className="border-t border-border/60 py-8 bg-background text-muted-foreground text-sm">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Hand className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground">SignMate</span>
            <span>·</span>
            <span>{t.footer.rights}</span>
          </div>
          <div className="flex items-center gap-1 text-xs opacity-80">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <span>{t.footer.tagline}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
