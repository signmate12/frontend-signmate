"use client";

import { useMemo, useState } from "react";
import {
  Shield,
  ShieldCheck,
  FlaskConical,
  Sparkles,
  Camera,
  Video,
  BookOpen,
  Volume2,
  Database,
  UploadCloud,
  ClipboardCheck,
  Cpu,
  Users,
  RefreshCw,
  ExternalLink,
  Check,
  ArrowRight,
  Hand,
  Clock,
  Send,
  AlertCircle,
  Building2,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/app/auth-provider";
import { submitResearcherApplication } from "@/lib/api";
import { toast } from "sonner";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

interface RoleCapabilitiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRole: "admin" | "researcher" | "user" | string;
  onNavigateTab?: (tab: "dashboard" | "detection" | "media" | "text-to-sign" | "vocabulary" | "researcher" | "admin") => void;
}

export function RoleCapabilitiesModal({
  isOpen,
  onClose,
  currentRole,
  onNavigateTab,
}: RoleCapabilitiesModalProps) {
  const { language } = useLanguage();
  const { token, profile, refreshProfile } = useAuth();

  const [isApplying, setIsApplying] = useState(false);
  const [organization, setOrganization] = useState("");
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const researcherApp = (profile?.profilePreferences as Record<string, any> | undefined)?.researcher_application;
  const isPending = researcherApp?.status === "PENDING";
  const isApproved = researcherApp?.status === "APPROVED";

  const normalizedRole = useMemo(() => {
    const r = currentRole.toLowerCase();
    if (r === "admin") return "admin";
    if (r === "researcher") return "researcher";
    return "user";
  }, [currentRole]);

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error("Please sign in to submit your application");
      return;
    }
    const cleanReason = reason.trim();
    if (cleanReason.length < 10) {
      setFormError(
        language === "kh"
          ? "សូមបញ្ជាក់ពីគោលបំណង និងការស្រាវជ្រាវយ៉ាងតិច ១០ តួអក្សរ"
          : "Please provide a research motivation statement of at least 10 characters"
      );
      return;
    }
    setIsSubmitting(true);
    setFormError(null);
    try {
      await submitResearcherApplication(apiUrl, token, {
        organization: organization.trim() || undefined,
        reason: cleanReason,
      });
      await refreshProfile();
      toast.success(
        language === "kh"
          ? "ពាក្យស្នើសុំតួនាទីអ្នកស្រាវជ្រាវត្រូវបានបញ្ជូនជោគជ័យ!"
          : "Researcher role application submitted successfully!"
      );
      setIsApplying(false);
      setOrganization("");
      setReason("");
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to submit application");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-3xl bg-white dark:bg-[#0c1322] border-slate-200 dark:border-slate-700/80 shadow-2xl dark:shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)]">
        <DialogHeader className="space-y-1.5 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {language === "kh" ? "សមត្ថភាពតួនាទី & សិទ្ធិប្រើប្រាស់ SignMate" : "SignMate Role Capabilities & Permissions"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                {language === "kh"
                  ? "ស្វែងយល់ពីលក្ខណៈពិសេស និងសិទ្ធិប្រើប្រាស់សម្រាប់តួនាទីនីមួយៗក្នុងប្រព័ន្ធ SignMate"
                  : "Explore the features, tools, and permissions available for each role across the SignMate platform"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Current Role Banner */}
        <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {language === "kh" ? "តួនាទីសកម្មរបស់អ្នក:" : "Your Active Platform Role:"}
            </span>
            <Badge
              variant="outline"
              className={`font-semibold text-xs px-2.5 py-0.5 rounded-full ${
                normalizedRole === "admin"
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                  : normalizedRole === "researcher"
                  ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
              }`}
            >
              {normalizedRole === "admin"
                ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator (Admin)"
                : normalizedRole === "researcher"
                ? language === "kh" ? "អ្នកស្រាវជ្រាវ (Researcher)" : "Researcher (AI Lab)"
                : language === "kh" ? "អ្នកប្រើប្រាស់ទូទៅ (User)" : "Citizen Signer (User)"}
            </Badge>
          </div>
          <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
            Keycloak OpenID SSO · PKCE
          </span>
        </div>

        {/* 3 Role Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-2">
          {/* ── ROLE 1: CITIZEN SIGNER (USER) ── */}
          <div
            className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
              normalizedRole === "user"
                ? "bg-emerald-500/[0.04] dark:bg-emerald-500/[0.08] border-emerald-500/40 shadow-md ring-1 ring-emerald-500/20"
                : "bg-white dark:bg-[#131d33]/85 border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Hand className="w-4 h-4" />
                </div>
                {normalizedRole === "user" && (
                  <Badge className="bg-emerald-600 text-white text-[10px] font-semibold">
                    {language === "kh" ? "តួនាទីបច្ចុប្បន្ន" : "Your Role"}
                  </Badge>
                )}
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                {language === "kh" ? "អ្នកប្រើប្រាស់ទូទៅ" : "Citizen Signer"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {language === "kh"
                  ? "សិទ្ធិមូលដ្ឋានសម្រាប់សមាជិកទាំងអស់"
                  : "Standard access for real-time sign recognition & learning"}
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "កាមេរ៉ាបកប្រែកាយវិការផ្ទាល់ (Live Webcam)" : "Live webcam gesture recognition"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "បកប្រែឯកសាររូបភាព & វីដេអូ" : "Media image & video translation"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "បណ្ណាល័យវាក្យសព្ទកាយវិការខ្មែរ" : "Khmer sign vocabulary explorer"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "សំឡេងបញ្ចេញភាសាខ្មែរ & អង់គ្លេស (TTS)" : "Khmer & English voice speech"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ដៃ Hologram 3D អន្តរកម្ម" : "3D interactive hand hologram"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ប្រវត្តិនៃការបកប្រែផ្ទាល់ខ្លួន" : "Personal translation history"}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onNavigateTab?.("detection");
                  onClose();
                }}
                className="w-full h-8 text-xs rounded-xl font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
              >
                <span>{language === "kh" ? "បើកកាមេរ៉ា" : "Open Camera"}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>

          {/* ── ROLE 2: RESEARCHER (AI LAB) ── */}
          <div
            className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
              normalizedRole === "researcher"
                ? "bg-teal-500/[0.04] dark:bg-teal-500/[0.08] border-teal-500/40 shadow-md ring-1 ring-teal-500/20"
                : "bg-white dark:bg-[#131d33]/85 border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <FlaskConical className="w-4 h-4" />
                </div>
                {normalizedRole === "researcher" && (
                  <Badge className="bg-teal-600 text-white text-[10px] font-semibold">
                    {language === "kh" ? "តួនាទីបច្ចុប្បន្ន" : "Your Role"}
                  </Badge>
                )}
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                {language === "kh" ? "អ្នកស្រាវជ្រាវ AI" : "Research Scientist"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {language === "kh"
                  ? "បង្ហោះសំណុំទិន្នន័យកាយវិការ និងរៀបចំសម្រាប់បង្វឹក"
                  : "Dataset curation, direct ZIP/URL uploads, and training readiness"}
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                <p className="text-[10px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-wide">
                  {language === "kh" ? "+ រួមបញ្ចូលសិទ្ធិ User ទាំងអស់" : "+ Includes All Signer Features"}
                </p>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "បង្ហោះឯកសារ ZIP ឬភ្ជាប់តំណ URL ផ្ទាល់" : "Direct ZIP file upload & URL import"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "បង្កើតសំណុំទិន្នន័យរួចរាល់សម្រាប់ការបង្វឹកភ្លាមៗ" : "Instant dataset readiness for model training"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "គ្រប់គ្រងសំណុំទិន្នន័យផ្ទាល់ខ្លួន" : "Manage personal dataset archives"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ពិនិត្យគំរូ AI & 21 សន្លាក់ដៃ (Telemetry)" : "Neural specs & 21-landmark telemetry"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ទាញយកសំណុំទិន្នន័យសម្រាប់បង្វឹកម៉ូដែល" : "Export approved training datasets"}</span>
                </div>
              </div>
            </div>

            {normalizedRole === "researcher" || normalizedRole === "admin" ? (
              <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    onNavigateTab?.("researcher");
                    onClose();
                  }}
                  className="w-full h-8 text-xs rounded-xl font-medium cursor-pointer bg-teal-600 hover:bg-teal-500 text-white shadow-sm"
                >
                  <span>{language === "kh" ? "បើកបន្ទប់ស្រាវជ្រាវ" : "Open Researcher Lab"}</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              </div>
            ) : isPending ? (
              <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 space-y-1">
                  <div className="flex items-center gap-1.5 font-semibold text-xs">
                    <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span>{language === "kh" ? "ពាក្យស្នើសុំកំពុងត្រួតពិនិត្យ" : "Application Pending Review"}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {language === "kh"
                      ? "ពាក្យស្នើសុំរបស់អ្នកត្រូវបានបញ្ជូន។ អ្នកគ្រប់គ្រងប្រព័ន្ធនឹងត្រួតពិនិត្យក្នុងពេលឆាប់ៗនេះ។"
                      : "Your application is currently being reviewed by a system administrator."}
                  </p>
                </div>
              </div>
            ) : isApplying ? (
              <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80">
                <form onSubmit={handleApplySubmit} className="space-y-2 text-xs">
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      {language === "kh" ? "ស្ថាប័ន / សាកលវិទ្យាល័យ (ស្រេចចិត្ត)" : "Institution / Affiliation (Optional)"}
                    </label>
                    <Input
                      placeholder={language === "kh" ? "ឧ. សាកលវិទ្យាល័យភូមិន្ទភ្នំពេញ" : "e.g. Royal University of Phnom Penh"}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      disabled={isSubmitting}
                      className="h-8 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                      {language === "kh" ? "គោលបំណង & ការស្រាវជ្រាវ *" : "Research Motivation & Goals *"}
                    </label>
                    <Textarea
                      placeholder={
                        language === "kh"
                          ? "សូមរៀបរាប់ពីគោលបំណងនៃការស្រាវជ្រាវ និងការប្រមូលទិន្នន័យកាយវិការ..."
                          : "Describe your research purpose, dataset collection plans, or sign language study..."
                      }
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={3}
                      disabled={isSubmitting}
                      className="text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border-slate-300 dark:border-slate-700 resize-none"
                    />
                  </div>

                  {formError && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-1.5 rounded-lg flex items-center gap-1 border border-rose-200 dark:border-rose-800">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{formError}</span>
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsApplying(false);
                        setFormError(null);
                      }}
                      disabled={isSubmitting}
                      className="w-1/2 h-8 text-xs rounded-xl"
                    >
                      {language === "kh" ? "បោះបង់" : "Cancel"}
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSubmitting}
                      className="w-1/2 h-8 text-xs rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold gap-1"
                    >
                      {isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                      <span>{language === "kh" ? "ផ្ញើពាក្យស្នើ" : "Submit"}</span>
                    </Button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setIsApplying(true)}
                  className="w-full h-8 text-xs rounded-xl font-medium bg-teal-600 hover:bg-teal-500 text-white shadow-sm gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-teal-200" />
                  <span>{language === "kh" ? "ស្នើសុំតួនាទីអ្នកស្រាវជ្រាវ" : "Apply for Researcher Role"}</span>
                </Button>
              </div>
            )}
          </div>

          {/* ── ROLE 3: ADMINISTRATOR (ADMIN) ── */}
          <div
            className={`rounded-2xl p-4 border transition-all flex flex-col justify-between ${
              normalizedRole === "admin"
                ? "bg-amber-500/[0.04] dark:bg-amber-500/[0.08] border-amber-500/40 shadow-md ring-1 ring-amber-500/20"
                : "bg-white dark:bg-[#131d33]/85 border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)]"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                {normalizedRole === "admin" && (
                  <Badge className="bg-amber-600 text-white text-[10px] font-semibold">
                    {language === "kh" ? "តួនាទីបច្ចុប្បន្ន" : "Your Role"}
                  </Badge>
                )}
              </div>

              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-0.5">
                {language === "kh" ? "អ្នកគ្រប់គ្រងប្រព័ន្ធ" : "System Administrator"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">
                {language === "kh"
                  ? "សិទ្ធិពេញលេញលើការអនុម័ត គណនី និងម៉ូដែល"
                  : "Platform governance, user management, and AI deployments"}
              </p>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">
                  {language === "kh" ? "+ រួមបញ្ចូលសិទ្ធិ User & Researcher" : "+ Includes All Signer & Researcher Features"}
                </p>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "បង្វឹកម៉ូដែល AI ថ្មីដោយផ្ទាល់ពីសំណុំទិន្នន័យ" : "Train new AI models directly from datasets"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "គ្រប់គ្រងអ្នកប្រើប្រាស់ & ផ្តល់សិទ្ធិ Researcher" : "Manage Keycloak users & assign Researcher role"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ផ្ទុកម៉ូដែលឡើងវិញ (Hot-Reload Model Weights)" : "Zero-downtime live model weights reload"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ផ្ញើអ៊ីមែលផ្ទៀងផ្ទាត់ & កំណត់ពាក្យសម្ងាត់ឡើងវិញ" : "Send verification & password reset emails"}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700 dark:text-slate-300">
                  <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                  <span>{language === "kh" ? "ចូលប្រើប្រព័ន្ធគ្រប់គ្រងកម្រិតខ្ពស់ (/admin)" : "Full dedicated /admin governance suite"}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/80">
              <Button
                variant={normalizedRole === "admin" ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  onNavigateTab?.("admin");
                  onClose();
                }}
                className={`w-full h-8 text-xs rounded-xl font-medium cursor-pointer ${
                  normalizedRole === "admin"
                    ? "bg-amber-600 hover:bg-amber-500 text-white shadow-sm"
                    : "border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                }`}
              >
                <span>{language === "kh" ? "បើកផ្ទាំងគ្រប់គ្រង Admin" : "Open Admin Console"}</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>
            {language === "kh"
              ? "ចង់ស្នើសុំសិទ្ធិបន្ថែមជា Researcher? សូមទាក់ទងអ្នកគ្រប់គ្រងប្រព័ន្ធ SignMate"
              : "Need Researcher privileges for your institution? Contact a SignMate administrator"}
          </p>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="rounded-xl h-8 px-4 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {language === "kh" ? "បិទផ្ទាំង" : "Close Window"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
