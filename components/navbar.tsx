"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  Menu,
  X,
  Hand,
  Shield,
  LogOut,
  User,
  Activity,
  Sun,
  Moon,
  Globe,
  Sparkles,
  Layers,
  Cpu,
  HeartHandshake,
  ArrowRight,
  Check,
  LayoutDashboard,
  BookOpen,
  MessageSquare,
  Database,
  Download,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/app/auth-provider";
import { useTheme } from "@/components/theme-provider";
import { useLanguage } from "@/components/language-provider";
import { usePwaInstall } from "@/components/pwa-register";
import { cn } from "@/lib/utils";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export function Navbar() {
  const pathname = usePathname();
  const { isReady, isAuthenticated, user, profile, login, register, logout } = useAuth();
  const { theme, setTheme, toggleTheme } = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileDrawerRef = useRef<HTMLDivElement>(null);
  const [isApiHealthy, setIsApiHealthy] = useState<boolean | null>(null);
  const [activeSection, setActiveSection] = useState<string>("");
  const { isInstallable, isInstalled, isOnline, promptInstall } = usePwaInstall();

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const res = await fetch(`${apiUrl}/api/v1/health`);
        setIsApiHealthy(res.ok);
      } catch {
        setIsApiHealthy(false);
      }
    };
    checkHealth();
  }, []);

  // Track active section on landing page via scroll & hash
  useEffect(() => {
    if (pathname !== "/") {
      setActiveSection("");
      return;
    }

    if (window.location.hash) {
      setActiveSection(window.location.hash);
    }

    const sectionIds = ["features", "glossary", "how-it-works", "about", "contact"];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(`#${entry.target.id}`);
          }
        });
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0.1 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    const handleHashChange = () => {
      setActiveSection(window.location.hash);
    };
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, [pathname]);

  // Close mobile drawer on ESC, lock background scroll, and move focus into the drawer
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    mobileDrawerRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobileMenuOpen]);

  const profileImage = profile?.imageUrl || user?.picture;
  const profileName = profile?.name || user?.preferred_username || "User";

  const rawRoles: string[] = [
    ...(Array.isArray(profile?.roles) ? profile.roles : []),
    ...(Array.isArray(user?.realm_access?.roles) ? user.realm_access.roles : []),
    ...(Array.isArray(user?.resource_access?.["signmate-web"]?.roles) ? user.resource_access["signmate-web"].roles : []),
    ...(profile?.primaryRole ? [profile.primaryRole] : []),
  ];
  const roles = Array.from(new Set(rawRoles.map((r) => String(r).trim()))).filter(Boolean);
  const isAdmin = roles.some((r) => r.toLowerCase() === "admin");
  const isResearcher = roles.some((r) => r.toLowerCase() === "researcher");
  const closeMenu = () => setIsMobileMenuOpen(false);

  // Do not render top navbar on dashboard route
  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  const navLinks = [
    {
      id: "features",
      href: "/#features",
      label: t.nav.features,
      icon: Layers,
      isActive: pathname === "/" && activeSection === "#features",
      descEn: "Camera, Image & Video",
      descKh: "កាមេរ៉ា រូបភាព និងវីដេអូ",
    },
    {
      id: "glossary",
      href: "/#glossary",
      label: language === "kh" ? "បណ្ណាល័យសញ្ញា" : "Glossary",
      icon: BookOpen,
      isActive: pathname === "/" && activeSection === "#glossary",
      descEn: "Sign Language Dictionary",
      descKh: "វចនានុក្រមកាយវិការខ្មែរ",
    },
    {
      id: "how-it-works",
      href: "/#how-it-works",
      label: t.nav.howItWorks,
      icon: Cpu,
      isActive: pathname === "/" && activeSection === "#how-it-works",
      descEn: "3-Step AI Workflow",
      descKh: "ដំណើរការងាយៗ ៣ ជំហាន",
    },
    {
      id: "about",
      href: "/#about",
      label: t.nav.aboutUs,
      icon: HeartHandshake,
      isActive: pathname === "/" && activeSection === "#about",
      descEn: "Mission & Privacy",
      descKh: "បេសកកម្ម និងឯកជនភាព",
    },
    {
      id: "contact",
      href: "/#contact",
      label: t.nav.contact,
      icon: MessageSquare,
      isActive: pathname === "/" && activeSection === "#contact",
      descEn: "Partnership & Feedback",
      descKh: "ភាពជាដៃគូ និងមតិយោបល់",
    },
    ...(isAdmin
      ? [
          {
            id: "admin",
            href: "/admin",
            label: t.nav.admin,
            icon: Shield,
            isActive: pathname === "/admin",
            descEn: "User Management",
            descKh: "គ្រប់គ្រងអ្នកប្រើប្រាស់",
          },
        ]
      : []),
  ];

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-border/60 bg-background/85 backdrop-blur-xl transition-colors duration-200">
        <div className="container mx-auto h-full px-4 sm:px-6 flex items-center justify-between">
          {/* ── LEFT: Logo & Brand Badge ── */}
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg p-1"
              onClick={() => {
                setActiveSection("");
                closeMenu();
              }}
            >
              <div className="p-1.5 rounded-xl bg-primary/10 border border-primary/20 group-hover:bg-primary/20 group-hover:border-primary/40 transition-all duration-300">
                <Hand className="h-4 w-4 sm:h-5 sm:w-5 text-primary transition-transform group-hover:rotate-12 duration-300" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-base sm:text-lg text-foreground tracking-tight leading-none">
                  sign<span className="text-primary">mate</span>
                </span>
                <span className="hidden sm:inline-block text-[9px] font-semibold text-muted-foreground uppercase tracking-widest mt-0.5">
                  {language === "kh" ? "កាយវិការដៃខ្មែរ AI" : "Khmer Hand Sign AI"}
                </span>
              </div>
            </Link>
          </div>

          {/* ── CENTER: Desktop Navigation Pill ── */}
          <nav
            aria-label="Main Navigation"
            className="hidden lg:flex items-center min-w-0 shrink px-1.5 py-1 rounded-full border border-border/70 bg-card/60 backdrop-blur-md shadow-sm"
          >
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.href}
                  asChild
                  variant="ghost"
                  size="sm"
                  className={cn(
                    "relative h-8 px-2.5 xl:px-3 text-xs font-medium rounded-full transition-all duration-200 gap-1.5 whitespace-nowrap shrink-0",
                    item.isActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-sm hover:bg-primary/90 hover:text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/70"
                  )}
                >
                  <Link
                    href={item.href}
                    aria-current={item.isActive ? "page" : undefined}
                    onClick={() => {
                      if (item.href.includes("#")) {
                        setActiveSection(item.href.slice(item.href.indexOf("#")));
                      }
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                    {item.isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary-foreground animate-pulse" />
                    )}
                  </Link>
                </Button>
              );
            })}
          </nav>

          {/* ── RIGHT: Quick Actions (Status, Language, Theme, Auth) ── */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Offline Edge Indicator */}
            {!isOnline && (
              <Badge
                variant="outline"
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border-amber-500/40 bg-amber-500/10 text-amber-400 text-[10px] font-semibold animate-pulse"
                title={
                  language === "kh"
                    ? "ទម្រង់ក្រៅបណ្តាញ (Offline Edge Mode)"
                    : "Operating in Offline Edge Mode"
                }
              >
                <WifiOff className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {language === "kh" ? "ក្រៅបណ្តាញ" : "Offline Edge"}
                </span>
              </Badge>
            )}

            {/* PWA Install Button */}
            {isInstallable && !isInstalled && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void promptInstall()}
                className="h-8 px-2.5 rounded-full border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs gap-1.5 font-semibold cursor-pointer shadow-xs"
                title={
                  language === "kh" ? "ដំឡើងកម្មវិធី SignMate" : "Install SignMate App"
                }
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">
                  {language === "kh" ? "ដំឡើង App" : "Install App"}
                </span>
              </Button>
            )}

            {/* Live API Health Pill */}
            <div
              className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary/60 border border-border/70 text-[11px] font-medium text-muted-foreground"
              title={`${t.nav.apiStatus}: ${
                isApiHealthy === true
                  ? t.nav.online
                  : isApiHealthy === false
                  ? t.nav.offline
                  : t.nav.checking
              }`}
            >
              <Activity className="h-3 w-3" />
              <div
                className={cn(
                  "h-1.5 w-1.5 rounded-full transition-colors",
                  isApiHealthy === true
                    ? "bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"
                    : isApiHealthy === false
                    ? "bg-destructive shadow-[0_0_8px_rgba(239,68,68,0.6)]"
                    : "bg-muted-foreground"
                )}
              />
              <span className="text-[10px]">
                {isApiHealthy === true
                  ? t.nav.online
                  : isApiHealthy === false
                  ? t.nav.offline
                  : t.nav.checking}
              </span>
            </div>

            {/* Language Switcher (hidden on mobile header to avoid clutter and duplication with drawer) */}
            <div className="hidden sm:block">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 sm:h-9 px-2 sm:px-2.5 text-xs font-medium gap-1 rounded-lg text-foreground hover:bg-secondary/70"
                    aria-label={t.nav.language}
                  >
                    <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-semibold text-[11px] sm:text-xs">
                      {language === "kh" ? "ខ្មែរ" : "ENG"}
                    </span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-36 rounded-xl p-1 shadow-lg">
                  <DropdownMenuItem
                    onClick={() => setLanguage("kh")}
                    className={cn(
                      "cursor-pointer text-xs font-medium flex items-center justify-between rounded-lg px-2.5 py-1.5",
                      language === "kh" ? "bg-primary/15 text-primary font-semibold" : ""
                    )}
                  >
                    <span>🇰🇭 ភាសាខ្មែរ</span>
                    {language === "kh" && <Check className="h-3.5 w-3.5 text-primary" />}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setLanguage("en")}
                    className={cn(
                      "cursor-pointer text-xs font-medium flex items-center justify-between rounded-lg px-2.5 py-1.5",
                      language === "en" ? "bg-primary/15 text-primary font-semibold" : ""
                    )}
                  >
                    <span>🇬🇧 English</span>
                    {language === "en" && <Check className="h-3.5 w-3.5 text-primary" />}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Theme Toggle Button (hidden on mobile header to avoid clutter and duplication with drawer) */}
            <div className="hidden sm:block">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-8 w-8 sm:h-9 sm:w-9 rounded-lg text-foreground hover:bg-secondary/70 transition-transform active:scale-95"
                title={theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
                aria-label={theme === "dark" ? t.nav.lightMode : t.nav.darkMode}
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4 text-primary transition-all rotate-0 scale-100" />
                ) : (
                  <Moon className="h-4 w-4 text-foreground transition-all rotate-0 scale-100" />
                )}
              </Button>
            </div>

            {/* Desktop Auth Button */}
            <div className="hidden md:flex items-center pl-1">
              {!isReady ? (
                <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
              ) : isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="p-0 rounded-full h-8 w-8 ring-2 ring-primary/30 hover:ring-primary focus:outline-none focus:ring-2 focus:ring-primary transition-all active:scale-95 cursor-pointer"
                      aria-label="User account menu"
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={profileImage} alt={profileName} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                          {user?.preferred_username
                            ? user.preferred_username.slice(0, 2).toUpperCase()
                            : <User className="h-4 w-4" />}
                        </AvatarFallback>
                      </Avatar>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2 shadow-xl border border-border/80 bg-card/95 backdrop-blur-xl">
                    <DropdownMenuLabel className="p-2 font-normal">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10 rounded-xl border border-primary/20">
                          <AvatarImage src={profileImage} alt={profileName} />
                          <AvatarFallback className="bg-primary/10 text-primary font-bold text-sm">
                            {profileName.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-foreground truncate">{profileName}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{user?.email || "Signed in"}</p>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {isAdmin && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-500/10 text-amber-500 border-amber-500/30 font-semibold">
                                Admin
                              </Badge>
                            )}
                            {isResearcher && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-semibold">
                                Researcher
                              </Badge>
                            )}
                            {!isAdmin && !isResearcher && (
                              <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-secondary text-muted-foreground border-border font-medium">
                                Member
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator className="my-1.5" />
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs py-2">
                      <Link href="/dashboard" className="flex items-center gap-2">
                        <LayoutDashboard className="h-4 w-4 text-primary" />
                        <span>{t.nav.dashboard}</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs py-2">
                      <Link href="/dashboard?tab=detection" className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-emerald-500" />
                        <span>{language === "kh" ? "បន្ទប់ពិសោធន៍បកប្រែ" : "Detection Lab"}</span>
                      </Link>
                    </DropdownMenuItem>
                    {(isResearcher || isAdmin) && (
                      <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs py-2">
                        <Link href="/dashboard?tab=researcher" className="flex items-center gap-2">
                          <Cpu className="h-4 w-4 text-emerald-500" />
                          <span>{language === "kh" ? "បន្ទប់ពិសោធន៍ស្រាវជ្រាវ" : "Researcher Lab"}</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    {isAdmin && (
                      <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs py-2">
                        <Link href="/admin" className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-amber-500" />
                          <span>{t.nav.admin}</span>
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem asChild className="cursor-pointer rounded-xl text-xs py-2">
                      <Link href="/dashboard?view=profile" className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span>{t.dashboard.profileTitle}</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1.5" />
                    <DropdownMenuItem
                      onClick={() => logout()}
                      className="cursor-pointer rounded-xl text-xs py-2 text-destructive focus:bg-destructive/10 focus:text-destructive flex items-center gap-2"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{t.nav.signOut}</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  onClick={() => login()}
                  size="sm"
                  className="h-8 px-4 rounded-full bg-primary text-primary-foreground font-semibold text-xs shadow-sm hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {t.nav.getStarted}
                </Button>
              )}
            </div>

            {/* Mobile Menu Hamburger Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-foreground h-8 w-8 rounded-lg hover:bg-secondary/70"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-nav-drawer"
            >
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* ── MOBILE RESPONSIVE DRAWER & BACKDROP ── */}
      {isMobileMenuOpen && (
        <>
          {/* Backdrop overlay */}
          <div
            className="fixed inset-0 top-16 z-40 bg-black/60 backdrop-blur-sm lg:hidden animate-fade-in"
            onClick={closeMenu}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div
            ref={mobileDrawerRef}
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={language === "kh" ? "ម៉ឺនុយរុករក" : "Navigation menu"}
            tabIndex={-1}
            className="fixed top-16 left-0 right-0 z-50 lg:hidden bg-background/98 border-b border-border/80 shadow-2xl backdrop-blur-2xl px-4 pt-3.5 pb-28 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain animate-slide-up-1 focus:outline-none"
          >
            {/* Nav links cards with icons & descriptions */}
            <div className="space-y-1 mb-4">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground px-2">
                Navigation
              </span>
              {navLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.isActive ? "page" : undefined}
                    onClick={() => {
                      if (item.href.includes("#")) {
                        setActiveSection(item.href.slice(item.href.indexOf("#")));
                      }
                      closeMenu();
                    }}
                    className={cn(
                      "flex items-center justify-between p-2.5 rounded-xl border transition-all duration-200 group",
                      item.isActive
                        ? "bg-primary/10 border-primary/30 text-primary font-semibold shadow-sm"
                        : "bg-card/50 border-border/50 hover:bg-secondary/70 text-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0",
                          item.isActive
                            ? "bg-primary text-primary-foreground font-bold"
                            : "bg-primary/10 text-primary group-hover:bg-primary/20"
                        )}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col text-left min-w-0">
                        <span className="text-xs sm:text-sm font-semibold truncate">{item.label}</span>
                        <span className="text-[11px] text-muted-foreground font-normal truncate">
                          {language === "kh" ? item.descKh : item.descEn}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:translate-x-1 group-hover:text-foreground transition-all shrink-0 ml-2" />
                  </Link>
                );
              })}
            </div>

            {/* Language & Theme Controls Segment */}
            <div className="grid grid-cols-2 gap-2 mb-4 border-t border-border/60 pt-3.5">
              {/* Language Switcher Button */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-medium uppercase text-muted-foreground px-1">
                  {t.nav.language}
                </span>
                <div className="grid grid-cols-2 p-1 bg-secondary/50 rounded-xl border border-border/70">
                  <button
                    type="button"
                    onClick={() => setLanguage("kh")}
                    aria-pressed={language === "kh"}
                    className={cn(
                      "py-1.5 text-xs font-semibold rounded-lg transition-all text-center",
                      language === "kh"
                        ? "bg-background text-foreground shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    🇰🇭 ខ្មែរ
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage("en")}
                    aria-pressed={language === "en"}
                    className={cn(
                      "py-1.5 text-xs font-semibold rounded-lg transition-all text-center",
                      language === "en"
                        ? "bg-background text-foreground shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    🇬🇧 EN
                  </button>
                </div>
              </div>

              {/* Theme Toggle Button */}
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-medium uppercase text-muted-foreground px-1">
                  Theme
                </span>
                <div className="grid grid-cols-2 p-1 bg-secondary/50 rounded-xl border border-border/70">
                  <button
                    type="button"
                    onClick={() => setTheme("light")}
                    aria-pressed={theme === "light"}
                    className={cn(
                      "py-1.5 text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1",
                      theme === "light"
                        ? "bg-background text-foreground shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Sun className="w-3.5 h-3.5 shrink-0" />
                    <span>{language === "kh" ? "ពន្លឺ" : "Light"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTheme("dark")}
                    aria-pressed={theme === "dark"}
                    className={cn(
                      "py-1.5 text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1",
                      theme === "dark"
                        ? "bg-background text-primary shadow-sm font-bold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Moon className="w-3.5 h-3.5 shrink-0" />
                    <span>{language === "kh" ? "ងងឹត" : "Dark"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* API Status Indicator */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/60 mb-4 text-xs">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="font-medium text-foreground">{t.nav.apiStatus}</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <div
                  className={cn(
                    "h-2 w-2 rounded-full",
                    isApiHealthy === true
                      ? "bg-green-500 animate-pulse shadow-[0_0_6px_rgba(34,197,94,0.6)]"
                      : isApiHealthy === false
                      ? "bg-destructive shadow-[0_0_6px_rgba(239,68,68,0.6)]"
                      : "bg-muted-foreground"
                  )}
                />
                <span
                  className={cn(
                    isApiHealthy === true
                      ? "text-green-500"
                      : isApiHealthy === false
                      ? "text-destructive"
                      : "text-muted-foreground"
                  )}
                >
                  {isApiHealthy === true
                    ? t.nav.online
                    : isApiHealthy === false
                    ? t.nav.offline
                    : t.nav.checking}
                </span>
              </div>
            </div>

            {/* Auth or CTA Section with generous bottom clearance */}
            <div className="border-t border-border/60 pt-3.5">
              {!isReady ? (
                <div className="h-11 w-full rounded-xl bg-muted animate-pulse" />
              ) : isAuthenticated ? (
                <div className="space-y-2">
                  <div className="p-3 rounded-2xl bg-secondary/40 border border-border/70 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 rounded-xl border border-primary/20">
                        <AvatarImage src={profileImage} alt={profileName} />
                        <AvatarFallback className="bg-primary/10 text-primary font-bold text-xs">
                          {profileName.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{profileName}</p>
                        <p className="text-[10px] text-muted-foreground truncate">{user?.email || "Signed in"}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {isAdmin && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-amber-500/10 text-amber-500 border-amber-500/30">
                          Admin
                        </Badge>
                      )}
                      {isResearcher && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-emerald-500/10 text-emerald-500 border-emerald-500/30">
                          Researcher
                        </Badge>
                      )}
                    </div>
                  </div>
                  <Button
                    asChild
                    variant="outline"
                    className="w-full h-10 justify-start rounded-xl font-medium text-xs border-border bg-card/60 hover:bg-secondary"
                    onClick={closeMenu}
                  >
                    <Link href="/dashboard?view=profile" className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{language === "kh" ? "ព័ត៌មានគណនី និងប្រវត្តិរូប" : "Account & Profile Settings"}</span>
                    </Link>
                  </Button>
                  <Button
                    variant="destructive"
                    className="w-full h-10 rounded-xl text-xs sm:text-sm font-semibold shadow-sm active:scale-[0.98]"
                    onClick={() => {
                      logout();
                      closeMenu();
                    }}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t.nav.signOut}
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm shadow-md hover:opacity-90 active:scale-[0.98] transition-all"
                  onClick={() => {
                    login();
                    closeMenu();
                  }}
                >
                  {t.nav.getStarted}
                </Button>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
