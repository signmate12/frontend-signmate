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
  apiUrl,
  token,
  onSuccess,
}: PredictionFeedbackModalProps) {
  const { language } = useLanguage();
  const [suggestedLabel, setSuggestedLabel] = useState("");
  const [selectedReason, setSelectedReason] = useState<string>("");
  const [customComment, setCustomComment] = useState("");
  const [rating, setRating] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSuggestedLabel("");
      setSelectedReason(COMMON_REASONS[0].id);
      setCustomComment("");
      setRating(1);
    }
  }, [isOpen, predictedLabel]);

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
    } catch (err: any) {
      toast.error(err?.message || (language === "kh" ? "បរាជ័យក្នុងការបញ្ជូនមតិ" : "Failed to submit feedback"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-white dark:bg-[#0a0f1d] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white p-6 shadow-2xl rounded-2xl">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                {language === "kh" ? "រាយការណ៍បញ្ហានៃការបកប្រែ" : "Report Recognition Issue"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                {language === "kh"
                  ? "ជួយកែតម្រូវការទស្សន៍ទាយរបស់ AI ដើម្បីកែលម្អភាពត្រឹមត្រូវ"
                  : "Help refine AI prediction accuracy by submitting correct sign annotations"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Current AI Output */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {language === "kh" ? "ពាក្យដែល AI បានទាយ" : "AI Predicted Output"}
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                {predictedLabel} {khmerLabel && khmerLabel !== predictedLabel ? `(${khmerLabel})` : ""}
              </p>
            </div>
            {typeof confidence === "number" && (
              <Badge variant="outline" className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10">
                {Math.round(confidence * 100)}%
              </Badge>
            )}
          </div>

          {/* Intended / Correct Sign */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "តើកាយវិការនេះជាពាក្យអ្វីពិតប្រាកដ? *" : "What sign was actually performed? *"}
            </label>
            <Input
              value={suggestedLabel}
              onChange={(e) => setSuggestedLabel(e.target.value)}
              placeholder={language === "kh" ? "ឧ. អរគុណ, ជំរាបសួរ, សុំទោស..." : "e.g. Thank you, Hello, Water..."}
              required
              className="h-10 rounded-xl bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          {/* Issue Reason Category */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "មូលហេតុនៃបញ្ហា" : "Issue category"}
            </label>
            <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {COMMON_REASONS.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setSelectedReason(r.id)}
                  className={`text-left p-2 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-between border ${
                    selectedReason === r.id
                      ? "border-rose-500 bg-rose-500/10 text-rose-700 dark:text-rose-300 font-semibold"
                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-400"
                  }`}
                >
                  <span>{language === "kh" ? r.kh : r.en}</span>
                  {selectedReason === r.id && <CheckCircle2 className="w-3.5 h-3.5 text-rose-500 shrink-0 ml-1" />}
                </button>
              ))}
            </div>
          </div>

          {/* Additional details */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {language === "kh" ? "ចំណាំបន្ថែម (ស្រេចចិត្ត)" : "Additional notes (optional)"}
            </label>
            <Input
              value={customComment}
              onChange={(e) => setCustomComment(e.target.value)}
              placeholder={language === "kh" ? "បញ្ជាក់បន្ថែមអំពីចលនាដៃ..." : "Describe hand motion, finger orientation, etc."}
              className="h-9 rounded-xl text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400"
            />
          </div>

          <DialogFooter className="pt-2 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl text-xs border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {language === "kh" ? "បោះបង់" : "Cancel"}
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || !suggestedLabel.trim()}
              className="rounded-xl text-xs bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer gap-1.5 shadow-md shadow-rose-600/20"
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
