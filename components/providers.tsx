"use client";

import React from "react";
import { ThemeProvider, useTheme } from "@/components/theme-provider";
import { LanguageProvider } from "@/components/language-provider";
import { AuthProvider } from "@/app/auth-provider";
import { MouseGlowBackground } from "@/components/mouse-glow-background";
import { PwaRegister } from "@/components/pwa-register";
import { Toaster } from "sonner";

function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="bottom-right" richColors />;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <MouseGlowBackground />
          <PwaRegister />
          {children}
          <ThemedToaster />
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
