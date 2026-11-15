"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/navbar";
import { useLanguage } from "@/components/language-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const isDashboard = pathname.startsWith("/dashboard");
  const skipLabel =
    language === "kh" ? "លោតទៅខ្លឹមសារសំខាន់" : "Skip to main content";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        {skipLabel}
      </a>
      {!isDashboard && <Navbar />}
      {isDashboard ? (
        <div className="min-h-dvh w-full overflow-x-hidden">{children}</div>
      ) : (
        <main id="main-content" className="min-h-screen pt-16">
          {children}
        </main>
      )}
    </>
  );
}
