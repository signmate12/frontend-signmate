"use client";

import { useEffect } from "react";
import {
  Keyboard,
  X,
  Camera,
  SwitchCamera,
  Volume2,
  Trash2,
  Crosshair,
  Eye,
  Maximize,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "./language-provider";
import { Button } from "./ui/button";

interface PresenterShortcutsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function isDemoShortcutsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ENABLE_DEMO_SHORTCUTS === "true";
}

export function PresenterShortcutsModal({
  open,
  onOpenChange,
}: PresenterShortcutsModalProps) {
  const { language } = useLanguage();
  const enabled = isDemoShortcutsEnabled();

  useEffect(() => {
    if (!enabled || !open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enabled, open, onOpenChange]);

  if (!enabled || !open) return null;

  const shortcuts = [
    {
      keys: ["Space"],
      icon: Camera,
      titleEn: "Start / Stop Camera",
      titleKh: "បើក / បញ្ឈប់កាមេរ៉ា",
      descEn: "Toggle live hand tracking and model inference",
      descKh: "បើក ឬបិទការចាប់សញ្ញាដៃ និងការទស្សន៍ទាយ",
      tag: "Stream",
      tagColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
    },
    {
      keys: ["C"],
      icon: SwitchCamera,
      titleEn: "Flip Camera Source",
      titleKh: "ប្តូរកាមេរ៉ា មុខ / ក្រោយ",
      descEn: "Switch between user (front) and environment (back) camera",
      descKh: "ប្តូររវាងកាមេរ៉ាមុខ និងកាមេរ៉ាក្រោយ",
      tag: "Hardware",
      tagColor: "bg-cyan-500/10 text-cyan-400 border-cyan-500/30",
    },
    {
      keys: ["S"],
      icon: Volume2,
      titleEn: "Speak Sentence (TTS)",
      titleKh: "ចាក់សំឡេងប្រយោគ (TTS)",
      descEn: "Read aloud the composed sentence or latest sign",
      descKh: "ចាក់សំឡេងអានប្រយោគ ឬកាយវិការចុងក្រោយ",
      tag: "Audio",
      tagColor: "bg-indigo-500/10 text-indigo-400 border-indigo-500/30",
    },
    {
      keys: ["X"],
      icon: Trash2,
      titleEn: "Clear Sentence Words",
      titleKh: "សម្អាតពាក្យប្រយោគ",
      descEn: "Clear accumulated words from the sentence buffer",
      descKh: "លុបពាក្យដែលបានប្រមូលក្នុងប្រយោគចេញ",
      tag: "Buffer",
      tagColor: "bg-rose-500/10 text-rose-400 border-rose-500/30",
    },
    {
      keys: ["B"],
      icon: Crosshair,
      titleEn: "Toggle Bounding Boxes",
      titleKh: "បិទ / បើកប្រអប់កំណត់ដៃ",
      descEn: "Show or hide dynamic hand bounding box reticles",
      descKh: "បង្ហាញ ឬលាក់ប្រអប់កំណត់ទីតាំងដៃលើកាមេរ៉ា",
      tag: "HUD",
      tagColor: "bg-amber-500/10 text-amber-400 border-amber-500/30",
    },
    {
      keys: ["K"],
      icon: Eye,
      titleEn: "Toggle Skeleton Mesh",
      titleKh: "បិទ / បើកឆ្អឹងដៃ ២១ ចំណុច",
      descEn: "Show or hide 21-landmark hand joints and connections",
      descKh: "បង្ហាញ ឬលាក់ខ្សែឆ្អឹងតំណភ្ជាប់សន្លាក់ដៃ ២១ ចំណុច",
      tag: "HUD",
      tagColor: "bg-purple-500/10 text-purple-400 border-purple-500/30",
    },
    {
      keys: ["M"],
      icon: Volume2,
      titleEn: "Toggle Auto-Speak on Pause",
      titleKh: "បិទ / បើកអានស្វ័យប្រវត្តិ",
      descEn: "Auto-narrate sentences when hands pause for 2.2s",
      descKh: "អានប្រយោគដោយស្វ័យប្រវត្តិពេលអ្នកដាក់ដៃចុះ ២.២ វិនាទី",
      tag: "Smart TTS",
      tagColor: "bg-teal-500/10 text-teal-400 border-teal-500/30",
    },
    {
      keys: ["F"],
      icon: Maximize,
      titleEn: "Toggle Fullscreen View",
      titleKh: "ទិដ្ឋភាពពេញអេក្រង់",
      descEn: "Switch camera feed to borderless fullscreen presentation mode",
      descKh: "ពង្រីកទិដ្ឋភាពកាមេរ៉ាឱ្យពេញអេក្រង់សម្រាប់បទបង្ហាញ",
      tag: "Display",
      tagColor: "bg-sky-500/10 text-sky-400 border-sky-500/30",
    },
    {
      keys: ["?"],
      icon: HelpCircle,
      titleEn: "Shortcuts Cheat Sheet",
      titleKh: "ជំនួយផ្លូវកាត់ក្តារចុច",
      descEn: "Open or close this presentation shortcut reference dialog",
      descKh: "បើក ឬបិទផ្ទាំងបង្ហាញផ្លូវកាត់ក្តារចុចនេះ",
      tag: "Help",
      tagColor: "bg-slate-500/10 text-slate-400 border-slate-500/30",
    },
  ];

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
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
                <span>
                  {language === "kh"
                    ? "ផ្លូវកាត់ក្តារចុចសម្រាប់បទបង្ហាញ"
                    : "Presenter Keyboard Shortcuts"}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>HUD Mode</span>
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === "kh"
                  ? "បញ្ជា SignMate ដោយមិនបាច់ប៉ះកណ្តុរ អំឡុងពេលធ្វើបទបង្ហាញ ឬការការពារសារណា"
                  : "Hands-free controls for live presentations, thesis defenses, and stage demos"}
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

        {/* Shortcuts Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[62vh] overflow-y-auto pr-1">
          {shortcuts.map((sc, i) => {
            const Icon = sc.icon;
            return (
              <div
                key={i}
                className="flex items-start justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-200">
                        {language === "kh" ? sc.titleKh : sc.titleEn}
                      </span>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${sc.tagColor}`}
                      >
                        {sc.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {language === "kh" ? sc.descKh : sc.descEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {sc.keys.map((k, kIdx) => (
                    <kbd
                      key={kIdx}
                      className="px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-emerald-300 shadow-xs"
                    >
                      {k}
                    </kbd>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer info & action */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              {language === "kh"
                ? "ផ្លូវកាត់សកម្មដោយស្វ័យប្រវត្តិកំឡុងពេលប្រើកាមេរ៉ា (លើកលែងពេលវាយអត្ថបទ)"
                : "Active during live camera view (except when typing in text fields)"}
            </span>
          </div>
          <Button
            onClick={() => onOpenChange(false)}
            size="sm"
            className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold cursor-pointer w-full sm:w-auto"
          >
            {language === "kh" ? "យល់ព្រម" : "Got it"}
          </Button>
        </div>
      </div>
    </div>
  );
}
