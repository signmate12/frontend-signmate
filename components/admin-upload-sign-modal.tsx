"use client";

import { useState, useRef, useEffect } from "react";
import {
  UploadCloud,
  Film,
  AlertCircle,
  Loader2,
  CheckCircle2,
  X,
  Play,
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
import { uploadSignPhraseClip, type SignPhraseOption } from "../lib/api";
import { toast } from "sonner";

interface AdminUploadSignModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  token?: string;
  prefilledText?: string;
  onSuccess: (newPhrase: SignPhraseOption) => void;
}

export function AdminUploadSignModal({
  isOpen,
  onClose,
  apiUrl,
  token,
  prefilledText,
  onSuccess,
}: AdminUploadSignModalProps) {
  const { language } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [textEn, setTextEn] = useState("");
  const [textKh, setTextKh] = useState("");
  const [phraseId, setPhraseId] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Initialize or reset when modal opens or prefilledText changes
  useEffect(() => {
    if (!isOpen) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSelectedFile(null);
      setErrorMessage(null);
      return;
    }

    setErrorMessage(null);
    if (prefilledText) {
      const isKhmer = /[\u1780-\u17FF]/.test(prefilledText);
      if (isKhmer) {
        setTextKh(prefilledText);
        setTextEn("");
        setPhraseId("");
      } else {
        setTextEn(prefilledText);
        setTextKh("");
        const slug = prefilledText
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_+|_+$/g, "");
        setPhraseId(slug);
      }
    } else {
      setTextEn("");
      setTextKh("");
      setPhraseId("");
    }
  }, [isOpen, prefilledText]);

  const handleEnTextChange = (val: string) => {
    setTextEn(val);
    const slug = val
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    setPhraseId(slug);
  };

  const handleFileChange = (file: File | null) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (file.size > 50 * 1024 * 1024) {
      setErrorMessage(
        language === "kh"
          ? "ទំហំវីដេអូធំជាង 50MB។ សូមជ្រើសរើសវីដេអូតូចជាងនេះ។"
          : "Video exceeds 50MB maximum size limit.",
      );
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "mp4" && ext !== "webm") {
      setErrorMessage(
        language === "kh"
          ? "ទម្រង់វីដេអូមិនត្រឹមត្រូវ។ សូមប្រើប្រាស់វីដេអូ MP4 ឬ WebM។"
          : "Invalid format. Please select an MP4 or WebM video file.",
      );
      return;
    }

    setErrorMessage(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMessage(
        language === "kh"
          ? "សូមជ្រើសរើសវីដេអូកាយវិការបង្ហាញ"
          : "Please select a demonstration video file",
      );
      return;
    }

    if (!textKh.trim()) {
      setErrorMessage(
        language === "kh"
          ? "សូមបញ្ចូលឈ្មោះកាយវិការជាភាសាខ្មែរ"
          : "Khmer phrase text is required",
      );
      return;
    }

    if (!textEn.trim()) {
      setErrorMessage(
        language === "kh"
          ? "សូមបញ្ចូលឈ្មោះកាយវិការជាភាសាអង់គ្លេស"
          : "English phrase text is required",
      );
      return;
    }

    const cleanPhraseId = phraseId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");

    if (!cleanPhraseId) {
      setErrorMessage(
        language === "kh"
          ? "លេខសម្គាល់កាយវិការមិនត្រឹមត្រូវ (ត្រូវតែជាអក្សរតូច និងសញ្ញា _)"
          : "Phrase ID must be lowercase letters, numbers, and underscores",
      );
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);

    try {
      const created = await uploadSignPhraseClip(
        apiUrl,
        {
          file: selectedFile,
          phrase_id: cleanPhraseId,
          text_en: textEn.trim(),
          text_kh: textKh.trim(),
        },
        fetch,
        token,
      );

      toast.success(
        language === "kh"
          ? `បានផ្ទុកឡើងវីដេអូកាយវិការ "${created.text_kh}" ដោយជោគជ័យ!`
          : `Demonstration clip for "${created.text_en}" uploaded successfully!`,
      );

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      setSelectedFile(null);
      onSuccess(created);
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload sign clip";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0c111f] p-6 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                {language === "kh"
                  ? "ផ្ទុកឡើងវីដេអូកាយវិការបង្ហាញ"
                  : "Upload Demonstration Sign Clip"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                {language === "kh"
                  ? "បន្ថែមវីដេអូភាសាសញ្ញាខ្មែរ (KSL) ថ្មីទៅកាន់កម្រងវីដេអូឌីណាមិកដោយផ្ទាល់"
                  : "Add a verified Cambodian Sign Language (KSL) clip to the dynamic catalog"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Error alert */}
          {errorMessage && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Khmer Text */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>{language === "kh" ? "ឈ្មោះជាភាសាខ្មែរ *" : "Khmer Text *"}</span>
                <span className="text-[10px] text-slate-400 font-normal">ឧ. ស្វាគមន៍</span>
              </label>
              <Input
                value={textKh}
                onChange={(e) => setTextKh(e.target.value)}
                placeholder={language === "kh" ? "បញ្ចូលពាក្យខ្មែរ..." : "e.g. ស្វាគមន៍"}
                required
                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-sm font-medium focus-visible:ring-indigo-500"
              />
            </div>

            {/* English Text */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>{language === "kh" ? "ឈ្មោះជាភាសាអង់គ្លេស *" : "English Text *"}</span>
                <span className="text-[10px] text-slate-400 font-normal">e.g. Welcome</span>
              </label>
              <Input
                value={textEn}
                onChange={(e) => handleEnTextChange(e.target.value)}
                placeholder="e.g. Welcome"
                required
                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-sm font-medium focus-visible:ring-indigo-500"
              />
            </div>
          </div>

          {/* Phrase ID */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>{language === "kh" ? "លេខសម្គាល់កាយវិការ (Phrase ID) *" : "Phrase Identifier (ID) *"}</span>
              <span className="text-[10px] text-slate-400 font-mono">e.g. welcome_sign</span>
            </label>
            <Input
              value={phraseId}
              onChange={(e) => setPhraseId(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
              placeholder="e.g. welcome"
              required
              className="h-10 font-mono text-xs rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 focus-visible:ring-indigo-500"
            />
          </div>

          {/* Video file upload & preview */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>{language === "kh" ? "វីដេអូកាយវិការ (MP4 ឬ WebM) *" : "Video Clip (MP4 or WebM) *"}</span>
              <span className="text-[10px] text-slate-400 font-normal">Max 50MB</span>
            </label>

            <input
              type="file"
              ref={fileInputRef}
              accept="video/mp4,video/webm"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileChange(e.target.files[0]);
                }
              }}
            />

            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-black aspect-video flex items-center justify-center group">
                <video
                  src={previewUrl}
                  controls
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-contain"
                />
                <div className="absolute top-2 right-2 flex items-center gap-1.5">
                  <Badge className="bg-black/70 backdrop-blur-md text-white text-[10px] border border-white/20">
                    {selectedFile?.name} ({(selectedFile ? selectedFile.size / (1024 * 1024) : 0).toFixed(1)} MB)
                  </Badge>
                  <Button
                    type="button"
                    size="icon"
                    variant="destructive"
                    className="h-7 w-7 rounded-lg cursor-pointer"
                    onClick={() => {
                      if (previewUrl) URL.revokeObjectURL(previewUrl);
                      setPreviewUrl(null);
                      setSelectedFile(null);
                    }}
                    title="Remove video"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 text-center flex flex-col items-center justify-center min-h-[160px] bg-slate-50/50 dark:bg-slate-900/30 hover:border-indigo-500/60 hover:bg-indigo-500/5 cursor-pointer transition-all"
              >
                <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                  {language === "kh" ? "ចុចដើម្បីជ្រើសរើសវីដេអូ ឬទម្លាក់ឯកសារទីនេះ" : "Click to select or drag & drop video here"}
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  MP4 or WebM format • Up to 50MB
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-col-reverse sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isUploading}
              className="rounded-xl text-xs h-10 border-slate-200 dark:border-slate-800 cursor-pointer"
            >
              {language === "kh" ? "បោះបង់" : "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={isUploading || !selectedFile || !textKh.trim() || !textEn.trim()}
              className="rounded-xl text-xs h-10 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold shadow-md shadow-indigo-600/20 cursor-pointer gap-2"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{language === "kh" ? "កំពុងផ្ទុកឡើង..." : "Uploading Clip..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{language === "kh" ? "ផ្ទុកឡើង និងរក្សាទុក" : "Upload & Save Clip"}</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
