"use client";

import { useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Loader2 } from "lucide-react";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { AdminPortalSuite } from "@/components/admin-portal-suite";

export default function AdminPage() {
  const { isReady, isAuthenticated, user, profile, token, login } = useAuth();
  const { language } = useLanguage();

  const roles = useMemo(() => {
    const collected = [
      ...(Array.isArray(profile?.roles) ? profile.roles : []),
      ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
      ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
      ...(profile?.primaryRole ? [profile.primaryRole] : []),
    ];
    return Array.from(new Set(collected.map((r) => String(r).trim().toLowerCase())));
  }, [profile, user]);

  const isAdmin = roles.includes("admin");

  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#060a14]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-teal-600 dark:text-teal-400" />
          <span className="text-xs font-medium font-mono">Authenticating System Access...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#060a14]">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-500/20">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {language === "kh" ? "ទាមទារការចូលគណនី" : "Authentication Required"}
          </h2>
          <p className="text-base text-slate-500 dark:text-slate-400">
            {language === "kh"
              ? "សូមចូលគណនីជាអ្នកគ្រប់គ្រងដើម្បីចូលប្រើផ្ទាំងរដ្ឋបាលនេះ"
              : "Please sign in with administrator credentials to access the governance console."}
          </p>
          <Button
            onClick={() => login()}
            className="w-full h-12 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-base cursor-pointer shadow-md shadow-teal-900/20"
          >
            {language === "kh" ? "ចូលគណនីឥឡូវនេះ" : "Sign In with Keycloak"}
          </Button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-[#060a14]">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white dark:bg-[#0c111f] border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-500/20">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {language === "kh" ? "គ្មានសិទ្ធិចូលប្រើប្រាស់" : "Access Restricted"}
          </h2>
          <p className="text-base text-slate-500 dark:text-slate-400">
            {language === "kh"
              ? "គណនីរបស់អ្នកមិនមានតួនាទីជាអ្នកគ្រប់គ្រង (Admin) ទេ។"
              : "Your current account is authenticated but lacks required administrative privileges."}
          </p>
          <Link href="/dashboard">
            <Button
              variant="outline"
              className="w-full h-12 rounded-xl text-base font-bold cursor-pointer border-slate-200 dark:border-slate-800 mt-2"
            >
              ← {language === "kh" ? "ត្រឡប់ទៅផ្ទាំងគ្រប់គ្រង" : "Return to Dashboard"}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-[#050811] text-slate-900 dark:text-white">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#080d1a]/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                className="rounded-xl text-base font-bold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white gap-2.5 cursor-pointer h-11 px-4"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>{language === "kh" ? "ផ្ទាំងគ្រប់គ្រង" : "Dashboard"}</span>
              </Button>
            </Link>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800" />
            <span className="text-base font-mono font-bold text-slate-400 hidden sm:inline">
              SignMate Enterprise Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              <span>Admin Role Verified</span>
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AdminPortalSuite token={token} />
      </main>
    </div>
  );
}
