"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Shield,
  LogIn,
  ArrowLeft,
  Camera,
  Sparkles,
  History,
  CheckCircle2,
} from "lucide-react";

export interface AuthRequiredSplitCardProps {
  onLogin: () => void;
  language?: "en" | "kh";
  backHref?: string;
  imageSrc?: string;
  className?: string;
}

export function AuthRequiredSplitCard({
  onLogin,
  language = "en",
  backHref = "/",
  imageSrc = "/signmate-auth-banner.jpg",
  className = "",
}: AuthRequiredSplitCardProps) {
  const isKhmer = language === "kh";

  return (
    <div
      className={`relative min-h-screen bg-slate-50 dark:bg-[#060911] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 lg:p-8 overflow-hidden ${className}`}
    >
      {/* Background ambient radial glow accents */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_var(--tw-gradient-stops))] from-emerald-500/10 via-transparent to-transparent pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-teal-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Split Card */}
      <div className="relative z-10 w-full max-w-4xl lg:max-w-5xl rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#090d18]/90 shadow-2xl shadow-slate-900/10 dark:shadow-black/60 overflow-hidden backdrop-blur-2xl grid grid-cols-1 md:grid-cols-12 animate-in fade-in duration-300">
        {/* Left Column: Image Banner & Brand Showcase */}
        <div className="relative md:col-span-5 lg:col-span-5 min-h-[280px] sm:min-h-[320px] md:min-h-[620px] flex flex-col justify-between p-6 sm:p-8 overflow-hidden bg-slate-950">
          <Image
            src={imageSrc}
            alt="SignMate Sign Language AI"
            fill
            priority
            className="object-cover object-center scale-[1.02] transition-transform duration-700 hover:scale-105"
            sizes="(max-width: 768px) 100vw, 45vw"
          />

          {/* Gradients for depth and high text contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-slate-950/25 pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-tr from-emerald-950/40 via-transparent to-transparent pointer-events-none" />

          {/* Top Badge: Platform Branding */}
          <div className="relative z-10 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/70 border border-white/15 backdrop-blur-md text-white shadow-lg w-fit">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold tracking-wide">SignMate AI</span>
            <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/30 text-emerald-300">
              CSL Studio
            </span>
          </div>

          {/* Bottom Overlay: AI Vision & Features */}
          <div className="relative z-10 space-y-3 mt-auto pt-6">
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
              {isKhmer
                ? "ការបកប្រែកាយវិការភាសាខ្មែរតាមពេលវេលាជាក់ស្តែង"
                : "Real-time Cambodian Sign Language Recognition"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed font-normal">
              {isKhmer
                ? "ពង្រឹងការទំនាក់ទំនងដោយរលូនជាមួយបច្ចេកវិទ្យា AI តាមដានកាយវិការដៃ ការបកប្រែទ្វេភាសា និងបន្ទប់អនុវត្តផ្ទាល់ខ្លួន។"
                : "Empowering seamless communication with AI-powered hand landmark tracking, bilingual translation, and smart practice labs."}
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                {isKhmer ? "ភាពត្រឹមត្រូវ ៩៨.៥%" : "98.5% Landmark Precision"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 backdrop-blur-md border border-white/10 text-[11px] font-medium text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                {isKhmer ? "សុវត្ថិភាព Keycloak" : "Keycloak SSO"}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Authentication Gate Actions */}
        <div className="md:col-span-7 lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-between relative">
          <div>
            {/* Header row with Shield and Service status */}
            <div className="flex items-center justify-between gap-4 mb-6">
              <div className="w-13 h-13 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-500/10">
                <Shield className="w-6.5 h-6.5" />
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{isKhmer ? "សេវាកម្មដំណើរការ" : "Live Service"}</span>
              </div>
            </div>

            {/* Title & Description */}
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
              {isKhmer ? "សូមចូលគណនីដើម្បីបន្ត" : "Sign In Required"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6 max-w-md">
              {isKhmer
                ? "សូមចូលគណនីដើម្បីចូលមើលផ្ទាំងគ្រប់គ្រង និងការបកប្រែកាយវិការភាសាផ្ទាល់ខ្លួន។"
                : "Please sign in to access your personal SignMate recognition studio, practice lab, and history."}
            </p>

            {/* Feature Access Highlights */}
            <div className="space-y-3 mb-6 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800/70 text-xs sm:text-sm">
              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Camera className="w-4 h-4" />
                </div>
                <span>
                  {isKhmer
                    ? "ការបកប្រែកាយវិការតាមកាមេរ៉ា និងវីដេអូផ្ទាល់"
                    : "Live Webcam & Video Sign Recognition Studio"}
                </span>
              </div>

              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <span>
                  {isKhmer
                    ? "បន្ទប់អនុវត្តកាយវិការជាមួយការវាយតម្លៃភ្លាមៗ"
                    : "Interactive Practice Lab with Instant Accuracy Feedback"}
                </span>
              </div>

              <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <History className="w-4 h-4" />
                </div>
                <span>
                  {isKhmer
                    ? "ប្រវត្តិបកប្រែផ្ទាល់ខ្លួន និងការរក្សាទុកទិន្នន័យសុវត្ថិភាព"
                    : "Personal Translation History & Cloud Synchronization"}
                </span>
              </div>
            </div>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onLogin}
                className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 font-semibold text-white shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 text-sm transition-all duration-200 cursor-pointer"
              >
                <LogIn className="w-4.5 h-4.5" />
                <span>
                  {isKhmer ? "ចូលគណនីជាមួយ Keycloak" : "Sign In with Keycloak"}
                </span>
              </button>
              <Link
                href={backHref}
                className="w-full h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 font-medium flex items-center justify-center gap-2 text-xs sm:text-sm transition-all duration-200 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>
                  {isKhmer ? "ត្រឡប់ទៅទំព័រដើម" : "Back to Website"}
                </span>
              </Link>
            </div>
          </div>

          {/* Security Reassurance Footer */}
          <div className="pt-6 mt-6 border-t border-slate-200/70 dark:border-slate-800/70 text-center">
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {isKhmer
                ? "ការពារដោយប្រព័ន្ធសុវត្ថិភាព Keycloak Single Sign-On • កម្រិតស្តង់ដារសហគ្រាស"
                : "Protected by Keycloak Single Sign-On • Enterprise-grade Security"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
