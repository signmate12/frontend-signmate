"use client";

import { useState, useMemo, ChangeEvent } from "react";
import {
  User,
  Mail,
  Phone,
  Building2,
  Globe,
  Calendar,
  Shield,
  ShieldCheck,
  KeyRound,
  Camera,
  Check,
  Copy,
  Pencil,
  Save,
  X,
  LogOut,
  Sparkles,
  Sun,
  Moon,
  Clock,
  Loader2,
  AlertCircle,
  FlaskConical,
  Lock,
  Layers,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

import { updateMyProfile, ProfileApiError } from "@/lib/profile";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLanguage } from "@/components/language-provider";

export interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  // User info
  displayName: string;
  username: string;
  cleanHandle: string;
  isUsernameEmail: boolean;
  email: string;
  isEmailVerified: boolean;
  phoneNumber: string;
  organization: string;
  preferredLanguage: string;
  accountStatus: string;
  primaryRole: string;
  applicationRoles: string[];
  formattedJoinedDate: string;
  userInitials: string;
  profileImageUrl?: string;
  accountSub?: string;
  // Auth & API actions
  token?: string;
  apiUrl: string;
  onRefreshProfile: () => Promise<unknown>;
  onLogout: () => void;
  onSessionExpired?: () => Promise<unknown>;
  onOpenRoleCapabilities?: () => void;
  researcherApplicationStatus?: string;
  // Appearance
  theme: string;
  setTheme: (theme: "light" | "dark") => void;
  // Meta updater
  onUpdateMeta?: (data: { phoneNumber: string; organization: string; preferredLanguage: string }) => void;
}

export function UserProfileModal({
  isOpen,
  onClose,
  displayName,
  username,
  cleanHandle,
  isUsernameEmail,
  email,
  isEmailVerified,
  phoneNumber,
  organization,
  preferredLanguage,
  accountStatus,
  primaryRole,
  applicationRoles,
  formattedJoinedDate,
  userInitials,
  profileImageUrl,
  accountSub,
  token,
  apiUrl,
  onRefreshProfile,
  onLogout,
  onSessionExpired,
  onOpenRoleCapabilities,
  researcherApplicationStatus,
  theme,
  setTheme,
  onUpdateMeta,
}: UserProfileModalProps) {
  const { language } = useLanguage();

  const [activeTab, setActiveTab] = useState<"overview" | "roles" | "security">("overview");
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Helper to filter out legacy hardcoded defaults
  const isLegacyPhone = (p?: string) => !p || p === "+855 96 821 4590";
  const isLegacyOrg = (o?: string) =>
    !o ||
    o === "SignMate Citizen Community" ||
    o === "SignMate Research Lab · RUPP" ||
    o === "SignMate Systems Administration";

  const cleanPhone = isLegacyPhone(phoneNumber) ? "" : (phoneNumber || "");
  const cleanOrg = isLegacyOrg(organization) ? "" : (organization || "");

  // Form drafts
  const [draftDisplayName, setDraftDisplayName] = useState(displayName);
  const [draftUsername, setDraftUsername] = useState(cleanHandle || username || "");
  const [draftPhoneNumber, setDraftPhoneNumber] = useState(cleanPhone);
  const [draftOrganization, setDraftOrganization] = useState(cleanOrg);
  const [draftPreferredLanguage, setDraftPreferredLanguage] = useState(
    preferredLanguage || (language === "kh" ? "km-KH" : "en-US")
  );
  const [selectedImage, setSelectedImage] = useState<File>();
  const [imagePreview, setImagePreview] = useState<string>();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!isOpen) return null;

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    toast.success(language === "kh" ? `បានចម្លង ${fieldName}` : `${fieldName} copied`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const beginEdit = () => {
    setDraftDisplayName(displayName);
    setDraftUsername(cleanHandle || username || "");
    setDraftPhoneNumber(cleanPhone);
    setDraftOrganization(cleanOrg);
    setDraftPreferredLanguage(preferredLanguage || (language === "kh" ? "km-KH" : "en-US"));
    setSelectedImage(undefined);
    setImagePreview(undefined);
    setFormError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setSelectedImage(undefined);
    setImagePreview(undefined);
    setFormError(null);
    setIsEditing(false);
  };

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setFormError(language === "kh" ? "ទំហំរូបភាពត្រូវតែតិចជាង 2MB" : "Image size must be under 2MB");
      return;
    }
    if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setFormError(null);
  };

  const handleSave = async () => {
    if (!token) return;
    const trimmedName = draftDisplayName.trim();
    if (!trimmedName) {
      setFormError(language === "kh" ? "សូមបញ្ចូលឈ្មោះបង្ហាញ" : "Display name cannot be empty");
      return;
    }
    const cleanDraftUser = draftUsername.trim().replace(/^@/, "").toLowerCase();
    if (cleanDraftUser && !/^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$/.test(cleanDraftUser)) {
      setFormError(
        language === "kh"
          ? "ឈ្មោះគណនីត្រូវតែមានពី 3 ទៅ 30 តួអក្សរ (អក្សរតូច លេខ ចុច _ ឬ -)"
          : "Username must be 3-30 lowercase characters (letters, numbers, periods, underscores, hyphens)"
      );
      return;
    }

    setIsSaving(true);
    setFormError(null);
    try {
      await updateMyProfile(apiUrl, token, {
        displayName: trimmedName,
        username: cleanDraftUser || undefined,
        phoneNumber: draftPhoneNumber.trim(),
        organization: draftOrganization.trim(),
        preferredLanguage: draftPreferredLanguage,
        image: selectedImage,
      });
      await onRefreshProfile();
      if (onUpdateMeta) {
        onUpdateMeta({
          phoneNumber: draftPhoneNumber.trim(),
          organization: draftOrganization.trim(),
          preferredLanguage: draftPreferredLanguage,
        });
      }
      try {
        if (accountSub) {
          localStorage.setItem(
            `signmate_user_profile_meta_${accountSub}`,
            JSON.stringify({
              phoneNumber: draftPhoneNumber.trim(),
              organization: draftOrganization.trim(),
              preferredLanguage: draftPreferredLanguage,
            })
          );
        }
      } catch {
        // Ignore quota error
      }
      toast.success(language === "kh" ? "ព័ត៌មានគណនីត្រូវបានកែប្រែជោគជ័យ" : "Profile updated successfully");
      setIsEditing(false);
    } catch (err: unknown) {
      if (err instanceof ProfileApiError && err.status === 401 && onSessionExpired) {
        await onSessionExpired();
        return;
      }
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      setFormError(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const roleLabel =
    primaryRole === "admin"
      ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator"
      : primaryRole === "researcher"
      ? language === "kh" ? "អ្នកស្រាវជ្រាវ (Researcher)" : "AI Researcher"
      : language === "kh" ? "អ្នកប្រើប្រាស់ (User)" : "Citizen Signer";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-white dark:bg-[#0d1424] border border-slate-200 dark:border-slate-700/80 rounded-3xl shadow-2xl dark:shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85),inset_0_1px_0_0_rgba(255,255,255,0.08)] overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200 text-slate-900 dark:text-white">
        {/* ── 1. Hero Cover Banner ── */}
        <div className="relative h-28 sm:h-32 w-full bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-700 overflow-hidden shrink-0">
          {/* Subtle gradient pattern overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white/20 via-transparent to-black/30 pointer-events-none" />
          <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-cyan-400/20 blur-2xl pointer-events-none" />
          <div className="absolute left-1/4 -top-8 w-36 h-36 rounded-full bg-emerald-400/25 blur-xl pointer-events-none" />

          {/* Close button on cover */}
          <button
            type="button"
            onClick={() => {
              if (isEditing) cancelEdit();
              onClose();
            }}
            className="absolute top-3.5 right-3.5 h-8 w-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-md transition-all cursor-pointer border border-white/15 shadow-sm"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ── 2. Floating Profile Bar (Avatar + Identity) ── */}
        <div className="px-5 sm:px-6 pb-2 pt-0 relative shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 -mt-12 sm:-mt-14 mb-3">
            {/* Avatar with Status Ring */}
            <div className="relative inline-block">
              <div
                className={`relative rounded-2xl overflow-hidden border-4 border-white dark:border-[#0d1424] shadow-xl shadow-black/20 ${
                  isEditing ? "cursor-pointer group" : ""
                }`}
                onClick={() => {
                  if (isEditing) document.getElementById("profile-upload-input")?.click();
                }}
              >
                <Avatar className="h-20 w-20 sm:h-22 sm:w-22 rounded-xl">
                  <AvatarImage src={imagePreview || profileImageUrl} className="object-cover" />
                  <AvatarFallback className="bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 text-white font-black text-2xl">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>

                {isEditing && (
                  <div className="absolute inset-0 bg-black/65 rounded-xl flex flex-col items-center justify-center text-white transition-opacity group-hover:bg-black/75">
                    <Camera className="w-5 h-5 text-emerald-400 mb-0.5" />
                    <span className="text-[10px] font-bold tracking-tight">
                      {language === "kh" ? "ប្តូររូប" : "Change"}
                    </span>
                  </div>
                )}
              </div>

              {/* Online / Active status pulse ring */}
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0d1424] flex items-center justify-center shadow-md"
                title="Account Active"
              >
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              </span>
            </div>

            {/* Quick Header Action (Edit / Save Button) */}
            <div className="flex items-center gap-2 self-start sm:self-end">
              {!isEditing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={beginEdit}
                  className="rounded-xl text-xs h-8 px-3.5 border-slate-300 dark:border-slate-700 hover:border-emerald-500/50 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 gap-1.5 cursor-pointer shadow-2xs font-semibold"
                >
                  <Pencil className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{language === "kh" ? "កែប្រែគណនី" : "Edit Profile"}</span>
                </Button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={cancelEdit}
                    disabled={isSaving}
                    className="rounded-xl text-xs h-8 px-3 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    {language === "kh" ? "បោះបង់" : "Cancel"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleSave()}
                    disabled={isSaving}
                    className="rounded-xl text-xs h-8 px-4 bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5 cursor-pointer font-bold shadow-md shadow-emerald-600/20"
                  >
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    <span>{language === "kh" ? "រក្សាទុក" : "Save"}</span>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* User Name & Handle */}
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                {displayName}
              </h2>
              <span className="inline-flex items-center text-emerald-500" title="Verified Identity">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold px-2 py-0.2 rounded-full border ${
                  primaryRole === "admin"
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
                    : primaryRole === "researcher"
                    ? "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                }`}
              >
                {roleLabel}
              </Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                @{cleanHandle || username || "user"}
              </span>
              <span>·</span>
              <span className="truncate max-w-[220px] sm:max-w-xs">{email}</span>
              <button
                type="button"
                onClick={() => copyToClipboard(`@${cleanHandle || username || "user"}`, "Username")}
                className="text-slate-400 hover:text-emerald-500 transition-colors cursor-pointer"
                title="Copy username"
              >
                {copiedField === "Username" ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Navigation Tabs (Overview / Roles / Security) */}
          {!isEditing && (
            <div
              role="tablist"
              className="grid grid-cols-3 gap-1.5 p-1 mt-3.5 rounded-2xl bg-slate-100 dark:bg-[#070d19] border border-slate-200 dark:border-slate-800 shadow-xs"
            >
              {(
                [
                  { id: "overview", Icon: User, label: language === "kh" ? "ព័ត៌មានទូទៅ" : "Overview", count: 0 },
                  { id: "roles", Icon: Shield, label: language === "kh" ? "តួនាទី & សិទ្ធិ" : "Roles & Access", count: applicationRoles.length },
                  { id: "security", Icon: KeyRound, label: language === "kh" ? "សុវត្ថិភាព & រូបរាង" : "Security & Theme", count: 0 },
                ] as const
              ).map(({ id, Icon, label, count }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(id)}
                    className={`h-9 sm:h-9.5 px-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0 ${
                      active
                        ? "bg-white dark:bg-[#131d33] text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-emerald-500/35 ring-1 ring-emerald-500/20"
                        : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 text-[10px] font-mono leading-4 shrink-0 ${
                          active
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* ── 3. Scrollable Modal Body ── */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Form Error Banner */}
          {formError && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {isEditing ? (
            /* ── EDIT MODE FORM ── */
            <div className="space-y-4 text-xs">
              {/* Photo Input (Hidden triggered by avatar click or browse button) */}
              <input
                id="profile-upload-input"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                disabled={isSaving}
                className="hidden"
              />

              <div className="p-3 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
                    <Camera className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {language === "kh" ? "រូបភាពគណនី" : "Profile Picture"}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      JPG, PNG, WebP · Max 2MB
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedImage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (imagePreview?.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
                        setSelectedImage(undefined);
                        setImagePreview(undefined);
                      }}
                      className="text-xs text-rose-500 hover:bg-rose-500/10 h-8 rounded-lg cursor-pointer"
                    >
                      {language === "kh" ? "ដកចេញ" : "Clear"}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById("profile-upload-input")?.click()}
                    disabled={isSaving}
                    className="text-xs h-8 rounded-lg border-slate-300 dark:border-slate-700 cursor-pointer"
                  >
                    {language === "kh" ? "ជ្រើសរើសរូបភាព" : "Choose File"}
                  </Button>
                </div>
              </div>

              {/* 2-Column Responsive Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* Full Name */}
                <div className="space-y-1">
                  <label htmlFor="edit-name" className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{language === "kh" ? "ឈ្មោះពេញ" : "Full Name"}</span>
                  </label>
                  <Input
                    id="edit-name"
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    disabled={isSaving}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 text-xs font-medium focus:border-emerald-500"
                    placeholder="e.g. Sok Pisey"
                  />
                </div>

                {/* Username */}
                <div className="space-y-1">
                  <label htmlFor="edit-username" className="font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="font-mono text-emerald-500 font-bold">@</span>
                      <span>{language === "kh" ? "ឈ្មោះគណនី (Handle)" : "Username"}</span>
                    </span>
                    <span className="text-[10px] text-slate-400">3–30 chars</span>
                  </label>
                  <Input
                    id="edit-username"
                    value={draftUsername}
                    onChange={(e) => setDraftUsername(e.target.value.replace(/^@/, ""))}
                    disabled={isSaving}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 font-mono text-xs focus:border-emerald-500"
                    placeholder="pisey_ksl"
                  />
                </div>

                {/* Phone Number */}
                <div className="space-y-1">
                  <label htmlFor="edit-phone" className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{language === "kh" ? "លេខទូរស័ព្ទ" : "Phone Number"}</span>
                  </label>
                  <Input
                    id="edit-phone"
                    value={draftPhoneNumber}
                    onChange={(e) => setDraftPhoneNumber(e.target.value)}
                    disabled={isSaving}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 font-mono text-xs focus:border-emerald-500"
                    placeholder="+855 96 821 4590"
                  />
                </div>

                {/* Organization / Lab */}
                <div className="space-y-1">
                  <label htmlFor="edit-org" className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>{language === "kh" ? "ស្ថាប័ន / អង្គភាព" : "Organization / Lab"}</span>
                  </label>
                  <Input
                    id="edit-org"
                    value={draftOrganization}
                    onChange={(e) => setDraftOrganization(e.target.value)}
                    disabled={isSaving}
                    className="h-10 rounded-xl bg-slate-50 dark:bg-slate-900/80 border-slate-300 dark:border-slate-700 text-xs focus:border-emerald-500"
                    placeholder="SignMate Research Lab · RUPP"
                  />
                </div>
              </div>

              {/* Language Selector */}
              <div className="space-y-1 pt-1">
                <label htmlFor="edit-lang" className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  <span>{language === "kh" ? "ភាសាពេញចិត្ត" : "Preferred Language"}</span>
                </label>
                <select
                  id="edit-lang"
                  value={draftPreferredLanguage}
                  onChange={(e) => setDraftPreferredLanguage(e.target.value)}
                  disabled={isSaving}
                  className="w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs focus:border-emerald-500 focus:outline-none cursor-pointer"
                >
                  <option value="en-US">English (United States) · EN</option>
                  <option value="km-KH">ភាសាខ្មែរ (Khmer) · KH</option>
                </select>
              </div>
            </div>
          ) : (
            /* ── VIEW MODE (Tabs) ── */
            <>
              {activeTab === "overview" && (
                <div className="space-y-4">
                  {/* 3 Quick Stat Ribbon Cards */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-1">
                      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {language === "kh" ? "តួនាទី" : "Role"}
                      </p>
                      <p className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="truncate">{roleLabel}</span>
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-1">
                      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {language === "kh" ? "ស្ថានភាព" : "Status"}
                      </p>
                      <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>{accountStatus === "ACTIVE" ? (language === "kh" ? "សកម្ម" : "Active") : accountStatus}</span>
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-1">
                      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                        {language === "kh" ? "ចូលរួមតាំងពី" : "Joined"}
                      </p>
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                        <Calendar className="w-3.5 h-3.5 text-cyan-500 shrink-0" />
                        <span className="truncate">{formattedJoinedDate}</span>
                      </p>
                    </div>
                  </div>

                  {/* 2x2 Bento Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {/* Email */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#131d33]/80 border border-slate-200 dark:border-slate-700/75 hover:border-emerald-500/30 dark:hover:border-emerald-500/40 transition-colors dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] space-y-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-300 text-xs">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Mail className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                          <span>{language === "kh" ? "អ៊ីមែល" : "Email Address"}</span>
                        </span>
                        <Badge
                          variant="outline"
                          className="text-[9px] px-1.5 py-0 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-medium"
                        >
                          {isEmailVerified ? (language === "kh" ? "ផ្ទៀងផ្ទាត់ហើយ" : "Verified") : "Active"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                          {email}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(email, "Email")}
                          className="text-slate-400 hover:text-emerald-500 cursor-pointer"
                        >
                          {copiedField === "Email" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    {/* Phone */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#131d33]/80 border border-slate-200 dark:border-slate-700/75 hover:border-emerald-500/30 dark:hover:border-emerald-500/40 transition-colors dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] space-y-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-300 text-xs">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-teal-500 dark:text-teal-400" />
                          <span>{language === "kh" ? "លេខទូរស័ព្ទ" : "Phone Number"}</span>
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-xs text-slate-900 dark:text-white">
                          {cleanPhone ? (
                            cleanPhone
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 font-normal italic font-sans">
                              {language === "kh" ? "មិនទាន់កំណត់" : "Not set"}
                            </span>
                          )}
                        </span>
                        {cleanPhone && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(cleanPhone, "Phone")}
                            className="text-slate-400 hover:text-emerald-500 cursor-pointer"
                          >
                            {copiedField === "Phone" ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Organization */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#131d33]/80 border border-slate-200 dark:border-slate-700/75 hover:border-emerald-500/30 dark:hover:border-emerald-500/40 transition-colors dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] space-y-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-300 text-xs">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Building2 className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                          <span>{language === "kh" ? "ស្ថាប័ន / អង្គភាព" : "Organization"}</span>
                        </span>
                      </div>
                      <p className="font-semibold text-xs text-slate-900 dark:text-white truncate">
                        {cleanOrg ? (
                          cleanOrg
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 font-normal italic">
                            {language === "kh" ? "មិនទាន់កំណត់" : "Not set"}
                          </span>
                        )}
                      </p>
                    </div>

                    {/* Preferred Language */}
                    <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-[#131d33]/80 border border-slate-200 dark:border-slate-700/75 hover:border-emerald-500/30 dark:hover:border-emerald-500/40 transition-colors dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)] space-y-1.5 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-slate-500 dark:text-slate-300 text-xs">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Globe className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
                          <span>{language === "kh" ? "ភាសាពេញចិត្ត" : "Language Locale"}</span>
                        </span>
                      </div>
                      <p className="font-semibold text-xs text-slate-900 dark:text-white">
                        {(preferredLanguage || (language === "kh" ? "km-KH" : "en-US")) === "km-KH"
                          ? language === "kh" ? "ភាសាខ្មែរ (Khmer)" : "Khmer (Cambodia · km-KH)"
                          : language === "kh" ? "អង់គ្លេស (United States)" : "English (United States · en-US)"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "roles" && (
                <div className="space-y-3 text-xs">
                  {/* System Roles Breakdown */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <Shield className="w-4 h-4 text-emerald-500" />
                        <span>{language === "kh" ? "តួនាទីសកម្មក្នុងប្រព័ន្ធ" : "Assigned System Roles"}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        RBAC Access Level
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {applicationRoles.length > 0 ? (
                        applicationRoles.map((role) => {
                          const isAdm = role.toLowerCase() === "admin";
                          const isRes = role.toLowerCase() === "researcher";
                          return (
                            <div
                              key={role}
                              className={`p-2.5 rounded-xl border flex items-center gap-2.5 flex-1 min-w-[160px] ${
                                isAdm
                                  ? "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300"
                                  : isRes
                                  ? "bg-teal-500/10 border-teal-500/30 text-teal-700 dark:text-teal-300"
                                  : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                              }`}
                            >
                              <div className="w-7 h-7 rounded-lg bg-background flex items-center justify-center font-bold text-xs shadow-2xs">
                                {isAdm ? "👑" : isRes ? "🔬" : "🤟"}
                              </div>
                              <div>
                                <p className="font-bold text-xs">
                                  {isAdm
                                    ? language === "kh" ? "អ្នកគ្រប់គ្រង (Admin)" : "Administrator"
                                    : isRes
                                    ? language === "kh" ? "អ្នកស្រាវជ្រាវ (Researcher)" : "AI Researcher"
                                    : language === "kh" ? "អ្នកប្រើប្រាស់ (User)" : "Citizen Signer"}
                                </p>
                                <p className="text-[10px] opacity-80">
                                  {isAdm ? "Full system & user triage" : isRes ? "Dataset curation & peer review" : "Camera translation & dictionary"}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-2.5 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 flex items-center gap-2 flex-1">
                          <span className="text-lg">🤟</span>
                          <div>
                            <p className="font-bold text-xs">{language === "kh" ? "អ្នកប្រើប្រាស់ (User)" : "Citizen Signer"}</p>
                            <p className="text-[10px] opacity-80">Standard translation & learning access</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Researcher Upgrade Opportunity Card (if Citizen Signer) */}
                  {primaryRole === "user" && (
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 via-cyan-500/10 to-indigo-500/10 border border-teal-500/30 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                            <FlaskConical className="w-5 h-5" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                              {language === "kh" ? "តួនាទីអ្នកស្រាវជ្រាវ (AI Researcher)" : "Become an AI Researcher"}
                            </h4>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {researcherApplicationStatus === "PENDING"
                                ? language === "kh"
                                  ? "ពាក្យស្នើសុំរបស់អ្នកកំពុងស្ថិតក្នុងការត្រួតពិនិត្យដោយអ្នកគ្រប់គ្រង"
                                  : "Your application is currently under review by administrators"
                                : language === "kh"
                                ? "ចូលរួមបង្កើតសំណុំទិន្នន័យ ត្រួតពិនិត្យគុណភាព និងចែករំលែកទិន្នន័យកាយវិការដៃ"
                                : "Unlock dataset upload, samples explorer, and health analytics"}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          onClick={() => {
                            onClose();
                            if (onOpenRoleCapabilities) onOpenRoleCapabilities();
                          }}
                          className="rounded-xl text-xs bg-teal-600 hover:bg-teal-500 text-white shrink-0 font-bold shadow-xs cursor-pointer gap-1.5"
                        >
                          {researcherApplicationStatus === "PENDING" ? (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-300" />
                              <span>{language === "kh" ? "មើលស្ថានភាព" : "View Status"}</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{language === "kh" ? "ស្នើសុំឥឡូវនេះ" : "Apply Now"}</span>
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === "security" && (
                <div className="space-y-3 text-xs">
                  {/* Security Provider Badge */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {language === "kh" ? "សុវត្ថិភាពគណនី SignMate" : "SignMate Account Security"}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-300">
                          {language === "kh" ? "សម័យចូលប្រើប្រាស់ត្រូវបានការពារដោយប្រព័ន្ធសុវត្ថិភាព" : "Encrypted session & verified identity protection"}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-[10px] border-indigo-500/30 text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 font-mono">
                      Secured
                    </Badge>
                  </div>

                  {/* Theme Switcher */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-[#131d33]/90 border border-slate-200 dark:border-slate-700/75 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
                        {theme === "dark" ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
                      </div>
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {language === "kh" ? "ទម្រង់រូបរាង (Theme)" : "Appearance"}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-300">
                          {theme === "dark" ? "Dark Mode (Obsidian Slate)" : "Light Mode (Bright)"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-[#090e1c] p-1 rounded-xl border border-slate-300 dark:border-slate-700/80">
                      <button
                        type="button"
                        onClick={() => setTheme("light")}
                        className={`h-7 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                          theme === "light"
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                        <span>{language === "kh" ? "ពន្លឺ" : "Light"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTheme("dark")}
                        className={`h-7 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                          theme === "dark"
                            ? "bg-indigo-600 text-white shadow-sm shadow-indigo-500/30"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        <Moon className="w-3.5 h-3.5 text-indigo-200" />
                        <span>{language === "kh" ? "ងងឹត" : "Dark"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── 4. Modal Actions Footer ── */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#090e1c]/80 flex items-center justify-between gap-3 shrink-0">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onLogout}
            className="rounded-xl text-xs h-8 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 cursor-pointer gap-1.5 font-bold"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{language === "kh" ? "ចាកចេញ" : "Sign Out"}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="rounded-xl text-xs h-8 px-4 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-medium"
          >
            {language === "kh" ? "បិទ" : "Close"}
          </Button>
        </div>
      </div>
    </div>
  );
}
