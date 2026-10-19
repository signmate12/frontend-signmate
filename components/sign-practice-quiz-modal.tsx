"use client";

import { useState, useMemo } from "react";
import {
  Award,
  CheckCircle2,
  XCircle,
  Flame,
  Volume2,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Hand,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";

import { speakTranslation, playAudioChime } from "@/lib/speech";
import { useLanguage } from "@/components/language-provider";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export type QuizSignItem = {
  id: string;
  khmer: string;
  english: string;
  categoryEn: string;
  categoryKh: string;
  difficulty: "Beginner" | "Intermediate" | "Essential";
  descriptionEn: string;
  descriptionKh: string;
  handshape: string;
};

export type SignPracticeQuizModalProps = {
  isOpen: boolean;
  onClose: () => void;
  signs: QuizSignItem[];
  initialSignId?: string | null;
};

export function SignPracticeQuizModal({
  isOpen,
  onClose,
  signs,
  initialSignId,
}: SignPracticeQuizModalProps) {
  const { language } = useLanguage();

  const initialIdx = useMemo(() => {
    if (!initialSignId) return 0;
    const found = signs.findIndex((s) => s.id === initialSignId);
    return found >= 0 ? found : 0;
  }, [initialSignId, signs]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [answeredCount, setAnsweredCount] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  const activeIndex = (currentIndex + initialIdx) % Math.max(1, signs.length);
  const currentSign = signs[activeIndex] || signs[0];

  // Generate 4 deterministic options for the current question
  const choices = useMemo(() => {
    if (!currentSign || signs.length === 0) return [];
    const others = signs.filter((s) => s.id !== currentSign.id);
    const picked: QuizSignItem[] = [currentSign];
    for (let i = 0; i < Math.min(3, others.length); i++) {
      const idx = (activeIndex * 3 + i * 2 + 1) % others.length;
      const candidate = others[idx];
      if (candidate && !picked.some((p) => p.id === candidate.id)) {
        picked.push(candidate);
      }
    }
    // Fill any remaining slots if modulo collided
    for (const item of others) {
      if (picked.length >= 4) break;
      if (!picked.some((p) => p.id === item.id)) {
        picked.push(item);
      }
    }
    // Rotate deterministically by activeIndex
    const rotated = [...picked];
    const shift = activeIndex % rotated.length;
    return [...rotated.slice(shift), ...rotated.slice(0, shift)];
  }, [currentSign, signs, activeIndex]);

  if (!currentSign) return null;

  const isAnswered = selectedChoiceId !== null;
  const isCorrect = selectedChoiceId === currentSign.id;
  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 100;

  const handleSelectChoice = (choiceId: string) => {
    if (isAnswered) return;
    setSelectedChoiceId(choiceId);
    setAnsweredCount((c) => c + 1);

    if (choiceId === currentSign.id) {
      playAudioChime();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
      setScore((s) => s + 10 + Math.min(20, nextStreak * 2));
      if (!masteredIds.includes(currentSign.id)) {
        setMasteredIds((prev) => [...prev, currentSign.id]);
      }
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    setSelectedChoiceId(null);
    setShowHint(false);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleResetQuiz = () => {
    setSelectedChoiceId(null);
    setShowHint(false);
    setScore(0);
    setStreak(0);
    setAnsweredCount(0);
    setCorrectCount(0);
    setMasteredIds([]);
    setCurrentIndex(0);
    toast.success(
      language === "kh" ? "បានចាប់ផ្តើមការប្រឡងសាកល្បងឡើងវិញ" : "Practice quiz reset"
    );
  };

  const handleSpeakCurrent = async () => {
    playAudioChime();
    await speakTranslation({
      text: currentSign.khmer,
      english: currentSign.english,
      langMode: language === "kh" ? "khmer" : "english",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl w-full p-0 overflow-hidden bg-slate-950 text-slate-100 border-slate-800 rounded-3xl shadow-2xl">
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-slate-800/80 bg-slate-900/60 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-900/30">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>
                  {language === "kh"
                    ? "ការហាត់សម និងប្រឡងសាកល្បងកាយវិការ"
                    : "Interactive Sign Practice & Self-Test Quiz"}
                </span>
                <Badge
                  variant="outline"
                  className="border-emerald-500/40 text-emerald-400 bg-emerald-500/10 text-[10px] font-mono uppercase"
                >
                  CADT
                </Badge>
              </DialogTitle>
              <p className="text-xs text-slate-400">
                {language === "kh"
                  ? "ផ្គូផ្គងការពិពណ៌នាកាយវិការដៃទៅនឹងពាក្យភាសាសញ្ញាខ្មែរឱ្យបានត្រឹមត្រូវ"
                  : "Match the handshape & movement posture to the correct Cambodian sign"}
              </p>
            </div>
          </div>

          {/* Score & Streak Pills */}
          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center gap-1 font-bold">
              <Flame className="w-3.5 h-3.5" />
              <span>{streak}</span>
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold">
              {score} pts
            </div>
            <div className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-800 text-slate-300">
              {accuracyPct}% acc
            </div>
          </div>
        </div>

        {/* Quiz Body */}
        <div className="p-6 space-y-5">
          {/* Prompt Card */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-indigo-950/30 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge
                variant="outline"
                className="text-[10px] uppercase font-mono border-indigo-500/30 text-indigo-300 bg-indigo-500/10"
              >
                {language === "kh" ? currentSign.categoryKh : currentSign.categoryEn} ·{" "}
                {currentSign.difficulty}
              </Badge>
              <span className="text-xs font-mono text-slate-400">
                Mastered: {masteredIds.length}/{signs.length}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs uppercase tracking-wider font-mono text-emerald-400 flex items-center gap-1.5">
                <Hand className="w-3.5 h-3.5" />
                <span>
                  {language === "kh" ? "ទម្រង់កាយវិការដៃ (Hand Posture):" : "Target Handshape & Motion:"}
                </span>
              </div>
              <p className="text-base sm:text-lg font-bold text-white leading-snug">
                “{language === "kh" ? currentSign.descriptionKh : currentSign.descriptionEn}”
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>
                  {showHint
                    ? `${language === "kh" ? "ទម្រង់ដៃ" : "Handshape"}: ${currentSign.handshape}`
                    : language === "kh"
                    ? "បង្ហាញជំនួយ (Show Handshape Hint)"
                    : "Show Handshape Hint"}
                </span>
              </button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => void handleSpeakCurrent()}
                className="h-7 px-2.5 rounded-lg text-xs text-emerald-400 hover:bg-emerald-500/10 gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>{language === "kh" ? "ស្ដាប់សំឡេងគំរូ" : "Listen Audio Clue"}</span>
              </Button>
            </div>
          </div>

          {/* 4 Multiple Choice Sign Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {choices.map((choice) => {
              const isSelected = selectedChoiceId === choice.id;
              const isTarget = choice.id === currentSign.id;

              let cardStyle =
                "bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900 text-slate-200";
              if (isAnswered) {
                if (isTarget) {
                  cardStyle =
                    "bg-emerald-500/15 border-emerald-500/50 text-emerald-200 shadow-md shadow-emerald-950/30";
                } else if (isSelected && !isTarget) {
                  cardStyle = "bg-rose-500/15 border-rose-500/50 text-rose-200";
                } else {
                  cardStyle = "bg-slate-950/40 border-slate-900 text-slate-500 opacity-60";
                }
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => handleSelectChoice(choice.id)}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${cardStyle}`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-lg font-bold truncate">{choice.khmer}</div>
                    <div className="text-xs text-slate-400 truncate">{choice.english}</div>
                  </div>

                  {isAnswered && isTarget && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {isAnswered && isSelected && !isTarget && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback Banner */}
          {isAnswered && (
            <div
              className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs ${
                isCorrect
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {isCorrect ? (
                  <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>
                  {isCorrect
                    ? language === "kh"
                      ? `ត្រឹមត្រូវ! "${currentSign.khmer}" (${currentSign.english}) — ទម្រង់ដៃ: ${currentSign.handshape}`
                      : `Correct! "${currentSign.khmer}" (${currentSign.english}) uses ${currentSign.handshape}.`
                    : language === "kh"
                    ? `ចម្លើយត្រឹមត្រូវគឺ "${currentSign.khmer}" (${currentSign.english})`
                    : `Correct answer: "${currentSign.khmer}" (${currentSign.english}).`}
                </span>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={handleNextQuestion}
                className="h-8 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold gap-1.5 shrink-0 cursor-pointer"
              >
                <span>{language === "kh" ? "សំណួរបន្ទាប់" : "Next Sign"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800/80 bg-slate-900/50 flex items-center justify-between gap-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetQuiz}
            className="h-8 rounded-xl text-xs text-slate-400 hover:text-white gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ចាប់ផ្តើមឡើងវិញ" : "Reset Score"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="h-8 rounded-xl border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs cursor-pointer"
          >
            {language === "kh" ? "បិទ" : "Close Quiz"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
