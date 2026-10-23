"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLanguage } from "./language-provider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    __signmate_deferred_prompt?: BeforeInstallPromptEvent | null;
  }
}

/**
 * PwaRegister: Handles Service Worker registration, network status monitoring,
 * and PWA install prompt events.
 */
export function PwaRegister() {
  const { language } = useLanguage();

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Register Service Worker in browser
    if ("serviceWorker" in navigator && process.env.NODE_ENV !== "test") {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          // Check for periodic background updates
          registration.update().catch(() => {});
        })
        .catch(() => {
          // Ignore registration failures in unsupported contexts
        });
    }

    // 2. Monitor Network Connectivity
    const handleOnline = () => {
      toast.success(
        language === "kh"
          ? "បានភ្ជាប់បណ្តាញឡើងវិញជោគជ័យ។"
          : "Online connection restored.",
        { id: "pwa-online-status", duration: 3000 }
      );
    };

    const handleOffline = () => {
      toast.info(
        language === "kh"
          ? "អ្នកកំពុងស្ថិតក្នុងទម្រង់ក្រៅបណ្តាញ (Offline Edge Mode) — ម៉ូដែល AI នៅតែដំណើរការបាន។"
          : "Offline Edge Mode active — AI models remain operational offline.",
        { id: "pwa-offline-status", duration: 5000 }
      );
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // 3. Capture PWA beforeinstallprompt
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      window.__signmate_deferred_prompt = e as BeforeInstallPromptEvent;
      window.dispatchEvent(new CustomEvent("signmate-pwa-installable"));
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
    };
  }, [language]);

  return null;
}

/**
 * React hook to access PWA installation and online status across components.
 */
export function usePwaInstall() {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const onInstallable = () => setIsInstallable(true);
    const onAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
    };

    window.addEventListener("signmate-pwa-installable", onInstallable);
    window.addEventListener("appinstalled", onAppInstalled);

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
    }

    if (window.__signmate_deferred_prompt) {
      setIsInstallable(true);
    }

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("signmate-pwa-installable", onInstallable);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const promptInstall = async (): Promise<boolean> => {
    if (typeof window === "undefined" || !window.__signmate_deferred_prompt) {
      return false;
    }
    const promptEvent = window.__signmate_deferred_prompt;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    window.__signmate_deferred_prompt = null;
    setIsInstallable(false);
    return outcome === "accepted";
  };

  return { isInstallable, isInstalled, isOnline, promptInstall };
}
