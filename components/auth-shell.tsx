"use client";

import Link from "next/link";
import { Hand, ShieldCheck, Sparkles, Subtitles } from "lucide-react";
import { useLanguage } from "@/components/language-provider";

type AuthShellProps = {
  activeTab: "login" | "register";
  redirectPath: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export function AuthShell({
  activeTab,
  redirectPath,
  title,
  subtitle,
  children,
}: AuthShellProps) {
  const { language } = useLanguage();
  const redirectQuery =
    redirectPath && redirectPath !== "/dashboard"
      ? `?redirect=${encodeURIComponent(redirectPath)}`
      : "";

  const highlights = [
    {
      icon: Sparkles,
      title: language === "kh" ? "បកប្រែភាសាសញ្ញាខ្មែរផ្ទាល់" : "Real-time Khmer Sign AI",
      desc:
        language === "kh"
          ? "ស្គាល់កាយវិការដៃ ទឹកមុខ និងបំលែងជាសំឡេងខ្មែរ និងអង់គ្លេស។"
          : "Dynamic gesture tracking with bilingual Khmer & English output.",
    },
    {
      icon: ShieldCheck,
      title: language === "kh" ? "ការពារឯកជនភាពជាមុន" : "Privacy-first landmarks only",
      desc:
        language === "kh"
          ? "វីដេអូកាមេរ៉ារបស់អ្នកមិនត្រូវបានផ្ញើទៅម៉ាស៊ីនមេទេ ផ្ញើតែចំណុចកូអរដោណេអនាមិក។"
          : "Camera frames stay on your device — only anonymized coordinates are processed.",
    },
    {
      icon: Subtitles,
      title: language === "kh" ? "ចំណងជើងរងផ្ទាល់ & Avatar" : "Avatar & live call subtitles",
      desc:
        language === "kh"
          ? "គាំទ្រការបកប្រែពីអត្ថបទទៅកាយវិការ និងកម្មវិធីបន្ថែម Google Meet, Zoom និង Teams។"
          : "Text-to-Sign skeletal avatar and Chrome Extension for video calls.",
    },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-background text-foreground">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl grid-cols-1 lg:grid-cols-12">
        {/* Left Editorial Brand Panel (Desktop) */}
        <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-border bg-secondary/40 px-10 py-12">
          <div className="space-y-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
                <Hand className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-semibold tracking-tight leading-none">
                  Sign<span className="text-primary">Mate</span>
                </span>
                <span className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                  {language === "kh" ? "កាយវិការដៃខ្មែរ AI" : "Khmer Sign AI"}
                </span>
              </div>
            </Link>

            <div className="space-y-3">
              <h2 className="text-3xl font-semibold tracking-tight text-foreground leading-snug">
                {language === "kh"
                  ? "ស្ពានទំនាក់ទំនងភាសាសញ្ញាខ្មែរ ដោយបញ្ញាសិប្បនិម្មិត"
                  : "Accessible Khmer Sign Language translation for everyone."}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {language === "kh"
                  ? "ប្រើប្រាស់កន្លែងធ្វើការបកប្រែផ្ទាល់ ស្ទូឌីយោរួមចំណែកសហគមន៍ និងវចនានុក្រមកាយវិការខ្មែរ។"
                  : "Access the live translator, guided contribution studio, saved sign favorites, and research tools."}
              </p>
            </div>

            <div className="space-y-5 pt-2">
              {highlights.map(({ icon: Icon, title: itemTitle, desc }) => (
                <div key={itemTitle} className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-foreground">{itemTitle}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} SignMate ·{" "}
            {language === "kh" ? "បច្ចេកវិទ្យាភាសាសញ្ញាខ្មែរ" : "Khmer Sign Language Platform"}
          </p>
        </aside>

        {/* Right Form Panel */}
        <section className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
          <div className="w-full max-w-md space-y-5">
            {/* Mobile Brand Mark */}
            <div className="flex justify-center lg:hidden">
              <Link href="/" className="inline-flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Hand className="h-4.5 w-4.5" />
                </div>
                <span className="text-base font-semibold tracking-tight">
                  Sign<span className="text-primary">Mate</span>
                </span>
              </Link>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              {/* Top 2-Tab Segmented Switcher */}
              <div className="grid grid-cols-2 border-b border-border bg-secondary/40 p-1.5 gap-1">
                <Link
                  href={`/login${redirectQuery}`}
                  className={`flex h-9 items-center justify-center rounded-xl text-xs font-medium transition-all ${
                    activeTab === "login"
                      ? "bg-card text-foreground shadow-2xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "kh" ? "ចូលគណនី" : "Sign In"}
                </Link>
                <Link
                  href={`/register${redirectQuery}`}
                  className={`flex h-9 items-center justify-center rounded-xl text-xs font-medium transition-all ${
                    activeTab === "register"
                      ? "bg-card text-foreground shadow-2xs border border-border/80"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {language === "kh" ? "បង្កើតគណនី" : "Create Account"}
                </Link>
              </div>

              <div className="px-6 py-7 sm:px-8">
                <div className="mb-6 space-y-1">
                  <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
                  <p className="text-sm text-muted-foreground">{subtitle}</p>
                </div>

                {children}
              </div>
            </div>

            <div className="text-center">
              <Link
                href="/"
                className="inline-block text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                {language === "kh" ? "← ត្រឡប់ទៅទំព័រដើម" : "← Back to Home"}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
