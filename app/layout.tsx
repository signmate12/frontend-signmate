import type { Metadata } from "next";
import { Kantumruy_Pro } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import { InlineScript } from "@/components/inline-script";

const kantumruyPro = Kantumruy_Pro({
  subsets: ["khmer", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-kantumruy",
  display: "swap",
});

export const metadata: Metadata = {
  title: "SignMate | AI Hand Sign Detection & Khmer Sign Language Studio",
  description: "SignMate — Real-time AI hand gesture detection and Khmer Sign Language (KSL) translation workspace.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "SignMate",
  },
};

// Apply the saved theme before first paint (defaults to Style 4 Warm Alabaster light theme).
const themeBootstrapScript = `(function(){try{var t=localStorage.getItem("signmate_theme");if(t!=="light"&&t!=="dark"){t="light";}var r=document.documentElement;r.classList.toggle("dark",t==="dark");r.classList.toggle("light",t==="light");r.style.colorScheme=t;}catch(e){document.documentElement.classList.add("light");}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={kantumruyPro.variable}>
      <head>
        <InlineScript id="theme-bootstrap" html={themeBootstrapScript} />
      </head>
      <body className={kantumruyPro.className}>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
