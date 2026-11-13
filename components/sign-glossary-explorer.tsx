"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Volume2,
  Sparkles,
  BookOpen,
  ArrowRight,
  Filter,
  Check,
  Copy,
  ExternalLink,
  Award,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { speakTranslation, playAudioChime } from "@/lib/speech";
import { useLanguage } from "@/components/language-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SignPracticeQuizModal } from "@/components/sign-practice-quiz-modal";
import { VolumetricHologramHand } from "@/components/volumetric-hologram-hand";

interface SignItem {
  id: string;
  khmer: string;
  english: string;
  categoryEn: string;
  categoryKh: string;
  difficulty: "Beginner" | "Intermediate" | "Essential";
  descriptionEn: string;
  descriptionKh: string;
  handshape: string;
}

const GLOSSARY_SIGNS: SignItem[] = [
  {
    id: "sign-hello",
    khmer: "ជំរាបសួរ",
    english: "Hello / Formal Greeting",
    categoryEn: "Greetings",
    categoryKh: "ការសួរសុខទុក្ខ",
    difficulty: "Beginner",
    descriptionEn: "Gentle palm raised to chest level with a respectful nod",
    descriptionKh: "លើកបាតដៃឡើងកម្ពស់ដើមទ្រូង រួមទាំងការងក់ក្បាលដោយការគោរព",
    handshape: "Open Flat Palm",
  },
  {
    id: "sign-thankyou",
    khmer: "អរគុណ",
    english: "Thank You",
    categoryEn: "Courtesy",
    categoryKh: "ការគួរសម",
    difficulty: "Beginner",
    descriptionEn: "Right hand touching chest or chin, then moving gently outward",
    descriptionKh: "ដៃស្តាំប៉ះដើមទ្រូង ឬចង្កា រួចរំកិលចេញទៅមុខដោយទន់ភ្លន់",
    handshape: "Flat Hand to Chest",
  },
  {
    id: "sign-howareyou",
    khmer: "សុខសប្បាយទេ",
    english: "How are you?",
    categoryEn: "Conversation",
    categoryKh: "ការសន្ទនា",
    difficulty: "Intermediate",
    descriptionEn: "Both hands turning upward with an inquisitive smile",
    descriptionKh: "បាតដៃទាំងពីរបែរឡើងលើដោយស្នាមញញឹមរួសរាយ",
    handshape: "Dual Palms Up",
  },
  {
    id: "sign-yes",
    khmer: "បាទ / ចាស",
    english: "Yes (Agreement)",
    categoryEn: "Basic Response",
    categoryKh: "ការឆ្លើយតប",
    difficulty: "Beginner",
    descriptionEn: "Closed fist nodding up and down like a head nod",
    descriptionKh: "កណ្តាប់ដៃងក់ឡើងចុះដូចជាការងក់ក្បាលយល់ព្រម",
    handshape: "Nodding Fist (S-hand)",
  },
  {
    id: "sign-no",
    khmer: "ទេ",
    english: "No (Refusal)",
    categoryEn: "Basic Response",
    categoryKh: "ការឆ្លើយតប",
    difficulty: "Beginner",
    descriptionEn: "Index and middle finger tapping thumb shut",
    descriptionKh: "ចង្អុលដៃ និងម្រាមដៃកណ្តាលទះបិទជាមួយមេដៃ",
    handshape: "Snap Fingers Shut",
  },
  {
    id: "sign-goodbye",
    khmer: "លាហើយ",
    english: "Goodbye",
    categoryEn: "Greetings",
    categoryKh: "ការសួរសុខទុក្ខ",
    difficulty: "Beginner",
    descriptionEn: "Open hand waving from side to side",
    descriptionKh: "បាតដៃបើកបក់ចុះឡើងសងខាង",
    handshape: "Open Hand Wave",
  },
  {
    id: "sign-sorry",
    khmer: "សុំទោស",
    english: "Excuse me / Sorry",
    categoryEn: "Courtesy",
    categoryKh: "ការគួរសម",
    difficulty: "Beginner",
    descriptionEn: "Closed hand rubbing gently over chest in small circle",
    descriptionKh: "កណ្តាប់ដៃត្រដុសជារង្វង់តូចលើដើមទ្រូងដោយសុភាព",
    handshape: "Circular Chest Rub",
  },
  {
    id: "sign-help",
    khmer: "ជួយខ្ញុំ",
    english: "Help Me",
    categoryEn: "Emergency & Help",
    categoryKh: "គ្រាអាសន្ន",
    difficulty: "Essential",
    descriptionEn: "Closed fist resting on flat palm lifted upward together",
    descriptionKh: "កណ្តាប់ដៃស្តាំដាក់លើបាតដៃឆ្វេងរួចលើកឡើងជាមួយគ្នា",
    handshape: "Fist on Palm Lift",
  },
  {
    id: "sign-understand",
    khmer: "យល់",
    english: "Understand",
    categoryEn: "Conversation",
    categoryKh: "ការសន្ទនា",
    difficulty: "Intermediate",
    descriptionEn: "Flick index finger upward near forehead like a lightbulb",
    descriptionKh: "លោតម្រាមដៃចង្អុលឡើងក្បែរថ្ងាសដូចជាការនឹកឃើញ",
    handshape: "Forehead Finger Flick",
  },
  {
    id: "sign-water",
    khmer: "ទឹក",
    english: "Water",
    categoryEn: "Daily Life",
    categoryKh: "ជីវិតប្រចាំថ្ងៃ",
    difficulty: "Beginner",
    descriptionEn: "Three fingers (W handshape) tapping the chin twice",
    descriptionKh: "ម្រាមដៃបីប៉ះចង្កាពីរដង",
    handshape: "Three Fingers to Chin",
  },
  {
    id: "sign-food",
    khmer: "បាយ / ម្ហូប",
    english: "Food / Eat",
    categoryEn: "Daily Life",
    categoryKh: "ជីវិតប្រចាំថ្ងៃ",
    difficulty: "Beginner",
    descriptionEn: "Fingertips bunched together tapping near mouth",
    descriptionKh: "ចុងម្រាមដៃរួបរួមប៉ះមាត់ជាកាយវិការញ៉ាំ",
    handshape: "Bunched Hand to Mouth",
  },
  {
    id: "sign-love",
    khmer: "ស្រឡាញ់",
    english: "Love / Care",
    categoryEn: "Emotion",
    categoryKh: "អារម្មណ៍",
    difficulty: "Beginner",
    descriptionEn: "Both arms crossed over chest hugging gently",
    descriptionKh: "ដៃទាំងពីរខ្វែងអោបដើមទ្រូងដោយក្តីស្រលាញ់",
    handshape: "Crossed Arms Hug",
  },
];

export function SignGlossaryExplorer() {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [active3DSign, setActive3DSign] = useState<SignItem | null>(null);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    GLOSSARY_SIGNS.forEach((s) => cats.add(s.categoryEn));
    return ["all", ...Array.from(cats)];
  }, []);

  const filteredSigns = useMemo(() => {
    return GLOSSARY_SIGNS.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categoryEn === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.khmer.toLowerCase().includes(q) ||
        item.english.toLowerCase().includes(q) ||
        item.descriptionEn.toLowerCase().includes(q) ||
        item.categoryEn.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  const handleSpeak = async (khmerText: string, englishText: string, mode: "khmer" | "english" = "khmer") => {
    playAudioChime();
    await speakTranslation({
      text: khmerText,
      english: englishText,
      langMode: mode,
      onKhmerUnavailable: () => {
        toast.info(
          language === "kh"
            ? `រកមិនឃើញសំឡេងខ្មែរទេ។ កំពុងអានជាភាសាអង់គ្លេស: "${englishText}"`
            : `Khmer voice unavailable; speaking "${englishText}".`
        );
      },
    });
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success(language === "kh" ? "បានចម្លងទៅក្ដារតម្បៀតខ្ទាស់" : "Copied to clipboard");
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error(language === "kh" ? "មិនអាចចម្លងបានទេ" : "Failed to copy");
    }
  };

  return (
    <section id="glossary" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>
            {language === "kh" ? "បណ្ណាល័យកាយវិការខ្មែរ" : "Cambodian Sign Glossary"}
          </span>
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
          {language === "kh" ? "ស្វែងយល់កាយវិការភាសាសញ្ញា" : "Explore Everyday Cambodian Signs"}
        </h2>

        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          {language === "kh"
            ? "រៀនសូត្រពីកាយវិការមូលដ្ឋាន ស្ដាប់សំឡេងអានទ្វេភាសា និងសាកល្បងហាត់អនុវត្តដោយផ្ទាល់។"
            : "Browse verified foundational signs, hear dual-language pronunciation, and discover proper hand shapes before testing live in the AI studio."}
        </p>

        <div className="pt-2">
          <Button
            type="button"
            onClick={() => setIsQuizOpen(true)}
            className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs sm:text-sm font-bold gap-2 px-5 h-10 shadow-md shadow-emerald-900/20 cursor-pointer"
          >
            <Award className="w-4 h-4" />
            <span>
              {language === "kh"
                ? "ប្រឡងសាកល្បងចំណេះដឹងកាយវិការ (Interactive Quiz)"
                : "Start Interactive Sign Mastery Quiz"}
            </span>
          </Button>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
        {/* Search Bar */}
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              language === "kh"
                ? "ស្វែងរកពាក្យខ្មែរ ឬអង់គ្លេស…"
                : "Search Khmer or English sign..."
            }
            className="pl-10 h-11 rounded-xl bg-card border-border/80 shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-150 ${
                selectedCategory === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground border border-border/50"
              }`}
            >
              {cat === "all" ? (language === "kh" ? "ទាំងអស់" : "All Signs") : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Signs Cards Grid */}
      {filteredSigns.length === 0 ? (
        <div className="rounded-2xl border border-border/80 bg-card p-12 text-center text-muted-foreground card-cinematic animate-stagger-up">
          <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40 animate-scale-pulse" />
          <p className="text-sm font-medium">
            {language === "kh" ? "រកមិនឃើញកាយវិការដែលត្រូវនឹងការស្វែងរកទេ" : "No signs found matching your search"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredSigns.map((item, idx) => (
            <div
              key={item.id}
              className={`group p-5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 hover:shadow-lg transition-all duration-300 card-cinematic animate-stagger-up flex flex-col justify-between`}
              style={{ animationDelay: `${idx * 80}ms` }}
            >
              <div>
                {/* Card Top Row: Badges */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <Badge variant="outline" className="text-[10px] border-primary/25 bg-primary/10 text-primary font-semibold group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    {language === "kh" ? item.categoryKh : item.categoryEn}
                  </Badge>

                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full transition-all duration-200 ${item.difficulty === "Beginner" ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : item.difficulty === "Intermediate" ? "bg-amber-500/10 text-amber-600 border-amber-500/20" : "bg-cyan-500/10 text-cyan-600 border-cyan-500/20"}`}>
                    {item.difficulty}
                  </span>
                </div>

                {/* Sign Words */}
                <div className="space-y-1 mb-3">
                  <h3 className="text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                    {item.khmer}
                  </h3>
                  <p className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors">
                    {item.english}
                  </p>
                </div>

                {/* Handshape description */}
                <p className="text-xs text-muted-foreground/90 leading-relaxed mb-4 line-clamp-2 group-hover:text-muted-foreground transition-colors">
                  {language === "kh" ? item.descriptionKh : item.descriptionEn}
                </p>
              </div>

              {/* Card Footer: Audio & Action */}
              <div className="pt-3 border-t border-border/60 space-y-2 group-hover:border-primary/40 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleSpeak(item.khmer, item.english, "khmer")}
                      className="h-8 px-2 rounded-lg text-xs gap-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                      title="Speak Khmer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>ខ្មែរ</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleSpeak(item.khmer, item.english, "english")}
                      className="h-8 px-2 rounded-lg text-xs gap-1 text-primary hover:bg-primary/20 hover:text-primary transition-colors"
                      title="Speak English"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>EN</span>
                    </Button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setActive3DSign(item)}
                      className="h-8 px-2 rounded-lg text-xs border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 font-semibold gap-1 cursor-pointer transition-all"
                      title="Inspect in 3D Hologram"
                    >
                      <Sparkles className="w-3 h-3 group-hover:animate-spin transition-transform" />
                      <span>3D</span>
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => void handleCopy(`${item.khmer} (${item.english})`, item.id)}
                      className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors"
                      title="Copy word"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    </Button>
                  </div>
                </div>

                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="w-full h-8 rounded-lg text-xs border-border/70 hover:bg-secondary hover:text-primary transition-colors font-medium gap-1"
                >
                  <Link href="/dashboard">
                    <span>{language === "kh" ? "ហាត់" : "Practice"}</span>
                    <ArrowRight className="w-3 h-3 text-primary group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Interactive 3D Hologram Inspector Modal for Glossary Signs */}
      {active3DSign && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => setActive3DSign(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-card border border-border shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-secondary/40">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <div>
                  <h3 className="text-base font-extrabold text-foreground">
                    {active3DSign.khmer} ({active3DSign.english})
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    {language === "kh" ? active3DSign.descriptionKh : active3DSign.descriptionEn} · {active3DSign.handshape}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setActive3DSign(null)}
                className="h-8 w-8 rounded-lg"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            <div className="aspect-[16/10] w-full bg-[#030712] relative">
              <VolumetricHologramHand
                signKey={active3DSign.id}
                signKhmer={active3DSign.khmer}
                signEnglish={active3DSign.english}
                className="w-full h-full"
              />
            </div>

            <div className="px-5 py-3.5 border-t border-border bg-secondary/20 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSpeak(active3DSign.khmer, active3DSign.english, "khmer")}
                  className="rounded-xl text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "សំឡេងខ្មែរ" : "Speak Khmer"}</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleSpeak(active3DSign.khmer, active3DSign.english, "english")}
                  className="rounded-xl text-xs gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{language === "kh" ? "សំឡេង English" : "Speak English"}</span>
                </Button>
              </div>
              <Button asChild size="sm" variant="default" className="rounded-xl text-xs gap-1.5">
                <Link href="/dashboard?tab=detection">
                  <span>{language === "kh" ? "អនុវត្តផ្ទាល់ជាមួយកាមេរ៉ា" : "Practice Live with Camera"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Footer Call to Action Banner */}
      <div className="mt-10 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 border border-blue-500/20 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div>
          <h4 className="text-base font-bold text-foreground">
            {language === "kh"
              ? "ចង់ហាត់កាយវិការទាំងនេះដោយផ្ទាល់ជាមួយ AI ដែរឬទេ?"
              : "Ready to test these signs live with real-time AI recognition?"}
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            {language === "kh"
              ? "ចូលទៅកាន់ផ្ទាំងគ្រប់គ្រង ដើម្បីសាកល្បងម៉ាស៊ីន AI ដោយសុវត្ថិភាពឯកជនភាព ១០០%។"
              : "Launch the Detection Lab to track 21 hand landmarks directly on your device."}
          </p>
        </div>
        <Button asChild className="rounded-xl bg-primary text-primary-foreground font-semibold px-5 h-11 shrink-0 shadow-sm">
          <Link href="/dashboard">
            <span>{language === "kh" ? "បើកផ្ទាំងគ្រប់គ្រង" : "Open Dashboard"}</span>
            <ArrowRight className="w-4 h-4 ml-1.5" />
          </Link>
        </Button>
      </div>

      <SignPracticeQuizModal
        isOpen={isQuizOpen}
        onClose={() => setIsQuizOpen(false)}
        signs={GLOSSARY_SIGNS}
      />
    </section>
  );
}
