"use client";

import { useState, useEffect } from "react";
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Sparkles,
  Star,
  ThumbsDown,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { useLanguage } from "./language-provider";
import { submitPredictionFeedback } from "../lib/api";
import { toast } from "sonner";

interface PredictionFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  predictedLabel: string;
  khmerLabel?: string;
  confidence?: number;
  modelVersion?: string;
  inputMode?: string;
  landmarks?: number[][][] | number[][] | null;
  apiUrl: string;
  token?: string;
  onSuccess?: () => void;
}

const COMMON_REASONS = [
  { id: "wrong_handshape", en: "Incorrect hand posture / shape", kh: "ទម្រង់ដៃ ឬកាយវិការមិនត្រឹមត្រូវ" },
  { id: "wrong_word", en: "Recognized a completely different sign", kh: "បកប្រែចេញជាពាក្យផ្សេងស្រឡះ" },
  { id: "missing_sign", en: "Sign is missing or partially cut off", kh: "កាយវិការមិនពេញលេញ ឬកាត់ផ្ដាច់" },
  { id: "low_confidence", en: "Unstable or low confidence match", kh: "ការផ្គូផ្គងមានកម្រិតភាពប្រាកដទាប" },
  { id: "lighting_angle", en: "Lighting, camera angle, or background issue", kh: "បញ្ហាពន្លឺ មុំកាមេរ៉ា ឬផ្ទៃខាងក្រោយ" },
];

export function PredictionFeedbackModal({
  isOpen,
  onClose,
  predictedLabel,
  khmerLabel,
  confidence,
  modelVersion,
  inputMode = "camera",
  landmarks = null,
  apiUrl,
  token,
  onSuccess,
}: PredictionFeedbackModalProps) {
  const { language } = useLanguage();
  const [suggestedLabel, setSuggestedLabel] = useState("");
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [customComment, setCustomComment] = useState("");
  const [rating, setRating] = useState<number>(1);
  const [attachLandmarks, setAttachLandmarks] = useState<boolean>(Boolean(landmarks));
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSuggestedLabel("");
      setSelectedReason(COMMON_REASONS[0].id);
      setCustomComment("");
      setRating(1);
      setAttachLandmarks(Boolean(landmarks));
    }
  }, [isOpen, predictedLabel, landmarks]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSuggested = suggestedLabel.trim();
    if (!cleanSuggested) {
      toast.error(language === "kh" ? "សូមបញ្ចូលពាក្យកាយវិការត្រឹមត្រូវ" : "Please provide the intended or correct sign name");
      return;
    }

    setIsSubmitting(true);
    const chosenReasonObj = COMMON_REASONS.find((r) => r.id === selectedReason);
    const fullReason = [
      chosenReasonObj ? (language === "kh" ? chosenReasonObj.kh : chosenReasonObj.en) : selectedReason,
      customComment.trim() ? `Note: ${customComment.trim()}` : "",
    ]
      .filter(Boolean)
      .join(" - ");

    try {
      await submitPredictionFeedback(
        apiUrl,
        {
          predicted_label: predictedLabel,
          suggested_label: cleanSuggested,
          model_version: modelVersion || "active",
          confidence: confidence ?? null,
          reason: fullReason || null,
          rating,
          input_mode: inputMode,
          ...(attachLandmarks && landmarks ? { landmark_payload: landmarks } : {}),
        },
        token,
      );

      toast.success(
        language === "kh"
          ? "បានបញ្ជូនមតិកែលម្អដោយជោគជ័យ! អរគុណសម្រាប់ការចូលរួម។"
          : "Thank you! Your feedback helps train and improve our AI models."
      );
      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      toast.error(
        (err instanceof Error ? err.message : "") ||
          (language === "kh" ? "បរាជ័យក្នុងការបញ្ជូនមតិ" : "Failed to submit feedback")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[440px] bg-white dark:bg-[#0b1120] border border-slate-200/80 dark:border-slate-800/90 text-slate-900 dark:text-white p-0 overflow-hidden shadow-2xl rounded-2xl gap-0">
        {/* Clean Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800/80 space-y-0">
          <div className="flex items-start gap-3.5 pr-6">
            <div className="w-9 h-9 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-4.5 h-4.5" />
            </div>
            <div className="space-y-1 text-left">
              <DialogTitle className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                {language === "kh" ? "រាយការណ៍បញ្ហានៃការបកប្រែ" : "Report Recognition Issue"}
              </DialogTitle>
              <DialogDescription className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {language === "kh"
                  ? "ជួយកែតម្រូវការទស្សន៍ទាយរបស់ AI ដើម្បីកែលម្អភាពត្រឹមត្រូវ"
                  : "Submit the correct sign label to help improve AI recognition accuracy."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
          {/* Current AI Output Banner */}
          <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {language === "kh" ? "ពាក្យដែល AI បានទាយ" : "AI Predicted Output"}
              </p>
              <p className="text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                {predictedLabel}{" "}
                {khmerLabel && khmerLabel !== predictedLabel ? (
                  <span className="font-normal text-slate-500 dark:text-slate-400">({khmerLabel})</span>
                ) : (
                  ""
                )}
              </p>
            </div>
            {typeof confidence === "number" && (
              <Badge
                variant="outline"
                className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10 shrink-0"
              >
                {Math.round(confidence * 100)}%
              </Badge>
            )}
          </div>

          {/* Intended / Correct Sign */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "តើកាយវិការនេះជាពាក្យអ្វីពិតប្រាកដ?" : "What sign was actually performed?"}{" "}
              <span className="text-rose-500">*</span>
            </label>
            <Input
              value={suggestedLabel}
              onChange={(e) => setSuggestedLabel(e.target.value)}
              placeholder={language === "kh" ? "ឧ. អរគុណ, ជំរាបសួរ, ទឹក..." : "e.g. Thank you, Hello, Water..."}
              required
              className="h-9 rounded-lg text-xs bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-rose-500/60 focus-visible:border-rose-500/60"
            />
          </div>

          {/* Issue Reason Category (No inner scrollbar, clean radio list) */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "មូលហេតុនៃបញ្ហា" : "Issue category"}
            </label>
            <div className="grid grid-cols-1 gap-1.5">
              {COMMON_REASONS.map((r) => {
                const isSelected = selectedReason === r.id;
                return (
                  <button
                    type="button"
                    key={r.id}
                    onClick={() => setSelectedReason(r.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all cursor-pointer flex items-center justify-between gap-2.5 border ${
                      isSelected
                        ? "border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-medium shadow-2xs"
                        : "border-slate-200/80 dark:border-slate-800/90 bg-white dark:bg-slate-900/40 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-3.5 h-3.5 rounded-full flex items-center justify-center border shrink-0 transition-colors ${
                          isSelected
                            ? "border-rose-500 bg-rose-500"
                            : "border-slate-300 dark:border-slate-600 bg-transparent"
                        }`}
                      >
                        {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                      <span className="truncate">{language === "kh" ? r.kh : r.en}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Additional details */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "ចំណាំបន្ថែម" : "Additional notes"}{" "}
              <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500">
                ({language === "kh" ? "ស្រេចចិត្ត" : "optional"})
              </span>
            </label>
            <Input
              value={customComment}
              onChange={(e) => setCustomComment(e.target.value)}
              placeholder={
                language === "kh"
                  ? "បញ្ជាក់បន្ថែមអំពីចលនាដៃ..."
                  : "Describe hand motion, finger orientation, etc."
              }
              className="h-9 rounded-lg text-xs bg-white dark:bg-slate-900/90 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-rose-500/60 focus-visible:border-rose-500/60"
            />
          </div>

          {/* Opt-in Anonymized Landmark Attachment for Active Learning */}
          {landmarks && (
            <label className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={attachLandmarks}
                onChange={(e) => setAttachLandmarks(e.target.checked)}
                className="mt-0.5 accent-emerald-500"
              />
              <span>
                {language === "kh"
                  ? "ភ្ជាប់ចំណុចឆ្អឹងដៃ ៣០ ស៊ុមអនាមិក (គ្មានវីដេអូដើម) ដើម្បីជួយបណ្តុះបណ្តាលម៉ូដែលឡើងវិញ"
                  : "Attach anonymized 30-frame hand landmarks (no raw video) so admins can promote this correction into retraining."}
              </span>
            </label>
          )}

          {/* Footer Bar */}
          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 rounded-lg text-xs font-medium border-slate-200 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {language === "kh" ? "បោះបង់" : "Cancel"}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || !suggestedLabel.trim()}
              className="h-9 px-4 rounded-lg text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer gap-1.5 shadow-sm shadow-rose-600/20 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{language === "kh" ? "បញ្ជូនមតិ" : "Submit Correction"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
