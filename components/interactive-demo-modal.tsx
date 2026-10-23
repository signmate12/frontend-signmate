"use client";

import { useState, useEffect } from "react";
import {
  Sparkles,
  X,
  Play,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Camera,
  Subtitles,
  Trophy,
  Download,
  WifiOff,
  Zap,
  Volume2,
} from "lucide-react";
import { useLanguage } from "./language-provider";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

export interface DemoSignPreset {
  text: string;
  khmer_text: string;
  confidence: number;
}

interface InteractiveDemoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInjectSign?: (sign: DemoSignPreset) => void;
  onStartPracticeTarget?: (target: string) => void;
  onExportTranscript?: () => void;
}

const DEMO_PRESETS: DemoSignPreset[] = [
  { text: "hello", khmer_text: "ជំរាបសួរ", confidence: 0.96 },
  { text: "teacher", khmer_text: "អ្នកគ្រូ", confidence: 0.94 },
  { text: "market", khmer_text: "ផ្សារ", confidence: 0.95 },
  { text: "where", khmer_text: "កន្លែងណា", confidence: 0.92 },
  { text: "thank_you", khmer_text: "អរគុណ", confidence: 0.98 },
];

export function InteractiveDemoModal({
  open,
  onOpenChange,
  onInjectSign,
  onStartPracticeTarget,
  onExportTranscript,
}: InteractiveDemoModalProps) {
  const { language } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const steps = [
    {
      stepNumber: 1,
      icon: Camera,
      titleEn: "1. 21-Landmark Vision Tracking",
      titleKh: "១. ការតាមដានកាយវិការដៃ ២១ ចំណុច",
      descEn:
        "MediaPipe extracts 21 3D hand keypoints in real time directly inside the browser. Bounding box reticles track chirality (Left vs. Right hand) and confidence.",
      descKh:
        "បច្ចេកវិទ្យា MediaPipe ចាប់យកចំណុចសន្លាក់ដៃ ២១ ចំណុចក្នុងពេលជាក់ស្តែងលើ Browser។ ប្រអប់ Reticle បង្ហាញដៃឆ្វេង/ស្តាំ និងកម្រិតទំនុកចិត្ត។",
      badgeEn: "Vision Core",
      badgeKh: "ប្រព័ន្ធរូបភាព",
      actionTextEn: "Test Live Gesture",
      actionTextKh: "សាកល្បងកាយវិការផ្ទាល់",
      presetText: "ជំរាបសួរ (hello)",
    },
    {
      stepNumber: 2,
      icon: Subtitles,
      titleEn: "2. Real-Time Bilingual Subtitles (CC)",
      titleKh: "២. អក្សររត់ប្រយោគផ្ទាល់ពីរភាសា (CC)",
      descEn:
        "Discrete sign tokens are automatically smoothed into full grammatical Khmer & English sentences with audio chime & auto-speak on pause.",
      descKh:
        "ពាក្យកាយវិការនីមួយៗត្រូវបានផ្គុំជាប្រយោគវេយ្យាករណ៍ពេញលេញជាភាសាខ្មែរ និងអង់គ្លេស រួមជាមួយការចាក់សំឡេងស្វ័យប្រវត្តិ។",
      badgeEn: "Grammar Engine",
      badgeKh: "ម៉ាស៊ីនវេយ្យាករណ៍",
      actionTextEn: "Inject Sentence: Market Where",
      actionTextKh: "បញ្ចូលប្រយោគ៖ តើផ្សារនៅឯណា?",
      presetText: "ផ្សារ + កន្លែងណា",
    },
    {
      stepNumber: 3,
      icon: Trophy,
      titleEn: "3. Practice Target & Stability Hold",
      titleKh: "៣. គោលដៅអនុវត្ត និងការរក្សាកាយវិការ 1.2s",
      descEn:
        "Interactive education mode challenging users to hold a sign steady for 1.2 seconds to verify gesture confidence and earn mastery streak points.",
      descKh:
        "មុខងារអប់រំទាមទារឱ្យអ្នកប្រើប្រាស់កាន់កាយវិការឱ្យនឹងនររយៈពេល ១.២ វិនាទី ដើម្បីបញ្ជាក់ភាពស្ទាត់ជំនាញ និងទទួលបានពិន្ទុ Streak។",
      badgeEn: "Mastery HUD",
      badgeKh: "ការវាស់ស្ទង់ជំនាញ",
      actionTextEn: "Set Target: ជំរាបសួរ",
      actionTextKh: "កំណត់គោលដៅ៖ ជំរាបសួរ",
      presetText: "Target Sign",
    },
    {
      stepNumber: 4,
      icon: Download,
      titleEn: "4. Multi-Format Transcript Export",
      titleKh: "៤. ការទាញយកកំណត់ត្រាជាច្រើនទម្រង់",
      descEn:
        "Export the conversation as SubRip Subtitles (.SRT), Markdown Session Minutes (.MD), Plain Text (.TXT), or structured JSON for research records.",
      descKh:
        "ទាញយកកំណត់ត្រាការបកប្រែជាឯកសារអក្សររត់ (.SRT), កំណត់ហេតុ Markdown (.MD), អត្ថបទ (.TXT) ឬ JSON សម្រាប់រក្សាទុក។",
      badgeEn: "Export Studio",
      badgeKh: "ការនាំចេញទិន្នន័យ",
      actionTextEn: "Download Demo Transcript",
      actionTextKh: "ទាញយកកំណត់ត្រាសាកល្បង",
      presetText: ".MD / .SRT",
    },
    {
      stepNumber: 5,
      icon: WifiOff,
      titleEn: "5. PWA & Offline Edge Resilience",
      titleKh: "៥. PWA និងការដំណើរការក្រៅបណ្តាញ",
      descEn:
        "The Service Worker caches MediaPipe WASM and model binaries. Even if internet connection is lost during a presentation, the AI model continues running.",
      descKh:
        "Service Worker រក្សាទុកឯកសារ WASM និងម៉ូដែល AI ក្នុងឧបករណ៍។ ទោះបីជាដាច់អ៊ីនធឺណិតក្នុងបន្ទប់ការពារសារណា ក៏កាមេរ៉ានៅតែដំណើរការបានធម្មតា។",
      badgeEn: "Offline Edge",
      badgeKh: "ដំណើរការក្រៅបណ្តាញ",
      actionTextEn: "Service Worker Ready",
      actionTextKh: "Service Worker រួចរាល់",
      presetText: "Cache-First",
    },
  ];

  const current = steps[currentStep];
  const StepIcon = current.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl p-5 sm:p-6 text-slate-100 overflow-hidden relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow Header Accent */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-cyan-400 to-indigo-500" />

        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <span>
                  {language === "kh"
                    ? "មគ្គុទ្ទេសក៍បទបង្ហាញផ្ទាល់ (Demo Walkthrough)"
                    : "Presenter Live Demo Walkthrough"}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
                  Step {currentStep + 1} / {steps.length}
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === "kh"
                  ? "ជំហានបង្ហាញគណៈកម្មការវាយតម្លៃ និងប៊ូតុងជំនួយសាកល្បងកាយវិការបន្ទាន់"
                  : "Guided walkthrough for evaluation defense with emergency preset injection"}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onOpenChange(false)}
            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Step Navigation Dots */}
        <div className="flex items-center justify-between gap-1 mb-4 p-2 rounded-xl bg-slate-950/70 border border-slate-800">
          {steps.map((st, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentStep(idx)}
              className={`flex-1 py-1 px-2 rounded-lg text-[11px] font-bold transition-all text-center cursor-pointer ${
                currentStep === idx
                  ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span>{st.stepNumber}</span>
              <span className="hidden sm:inline ml-1 font-medium text-[10px] opacity-80">
                {language === "kh" ? st.badgeKh : st.badgeEn}
              </span>
            </button>
          ))}
        </div>

        {/* Active Step Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
                <StepIcon className="w-5 h-5" />
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {language === "kh" ? current.titleKh : current.titleEn}
              </h3>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] border-cyan-500/30 text-cyan-400 bg-cyan-500/10"
            >
              {language === "kh" ? current.badgeKh : current.badgeEn}
            </Badge>
          </div>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {language === "kh" ? current.descKh : current.descEn}
          </p>

          {/* Interactive Step Actions */}
          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
            {currentStep === 0 && (
              <Button
                size="sm"
                onClick={() => {
                  if (onInjectSign) onInjectSign(DEMO_PRESETS[0]);
                }}
                className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {language === "kh"
                    ? 'ចាក់បញ្ចូលកាយវិការ៖ "ជំរាបសួរ"'
                    : 'Inject Preset: "Hello"'}
                </span>
              </Button>
            )}

            {currentStep === 1 && (
              <Button
                size="sm"
                onClick={() => {
                  if (onInjectSign) {
                    onInjectSign(DEMO_PRESETS[2]);
                    setTimeout(() => onInjectSign(DEMO_PRESETS[3]), 350);
                  }
                }}
                className="rounded-xl text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Subtitles className="w-3.5 h-3.5" />
                <span>
                  {language === "kh"
                    ? 'បង្កើតប្រយោគ៖ "តើផ្សារនៅឯណា?"'
                    : 'Build Sentence: "Where is market?"'}
                </span>
              </Button>
            )}

            {currentStep === 2 && (
              <Button
                size="sm"
                onClick={() => {
                  if (onStartPracticeTarget) onStartPracticeTarget("ជំរាបសួរ");
                  onOpenChange(false);
                }}
                className="rounded-xl text-xs bg-amber-600 hover:bg-amber-500 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>
                  {language === "kh"
                    ? 'កំណត់គោលដៅអនុវត្ត៖ "ជំរាបសួរ"'
                    : 'Set Practice Goal: "Hello"'}
                </span>
              </Button>
            )}

            {currentStep === 3 && (
              <Button
                size="sm"
                onClick={() => {
                  if (onExportTranscript) onExportTranscript();
                }}
                className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {language === "kh"
                    ? "ទាញយកកំណត់ត្រា (.MD)"
                    : "Download Transcript (.MD)"}
                </span>
              </Button>
            )}

            {currentStep === 4 && (
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {language === "kh"
                    ? "សេវាកម្ម Service Worker កំពុងការពារទិន្នន័យក្រៅបណ្តាញ"
                    : "Service Worker Cache-First strategy active"}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Emergency Preset Injection Palette (Always Accessible) */}
        <div className="mt-3.5 p-3 rounded-xl bg-slate-950/50 border border-slate-800">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3 h-3 text-amber-400" />
              <span>
                {language === "kh"
                  ? "គ្រាអាសន្នពេលការពារសារណា៖ ចាក់បញ្ចូលកាយវិការភ្លាមៗ (Emergency Preset)"
                  : "Defense Backup: Instant Preset Injection"}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DEMO_PRESETS.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (onInjectSign) onInjectSign(p);
                }}
                className="h-7 px-2.5 rounded-lg text-xs font-semibold bg-slate-800/80 hover:bg-slate-700 border border-slate-700/80 hover:border-emerald-500/50 text-slate-200 hover:text-emerald-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                title={`Inject sign: ${p.khmer_text} (${p.text})`}
              >
                <span>{p.khmer_text}</span>
                <span className="text-[10px] text-slate-400">({p.text})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={currentStep === 0}
            onClick={() => setCurrentStep((s) => Math.max(0, s - 1))}
            className="text-xs text-slate-400 hover:text-white gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>{language === "kh" ? "ថយក្រោយ" : "Previous"}</span>
          </Button>

          <div className="flex items-center gap-2">
            {currentStep < steps.length - 1 ? (
              <Button
                size="sm"
                onClick={() =>
                  setCurrentStep((s) => Math.min(steps.length - 1, s + 1))
                }
                className="rounded-xl text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-semibold gap-1 cursor-pointer"
              >
                <span>{language === "kh" ? "បន្ទាប់" : "Next Step"}</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => onOpenChange(false)}
                className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer"
              >
                {language === "kh" ? "បញ្ចប់មគ្គុទ្ទេសក៍" : "Finish Walkthrough"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
