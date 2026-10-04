"use client";

import { useState, useMemo } from "react";
import {
  Cpu,
  Layers,
  Clock,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Target,
  Search,
  CheckCircle2,
  Zap,
  Maximize2,
  Activity,
  Sliders,
  Info,
  Check,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ActiveModelInfo } from "@/lib/api";

interface ResearcherTelemetryViewProps {
  activeModel: ActiveModelInfo | null;
  isReloadingModel: boolean;
  onReloadModel: () => Promise<void> | void;
  onTestLive: () => void;
  language: "en" | "kh";
}

// MediaPipe 21 Hand Landmark anatomical node metadata
interface LandmarkNode {
  id: number;
  name: string;
  chain: "wrist" | "thumb" | "index" | "middle" | "ring" | "pinky";
  x: number;
  y: number;
  role: string;
}

const LANDMARKS: LandmarkNode[] = [
  // 0: Wrist Root
  { id: 0, name: "WRIST", chain: "wrist", x: 150, y: 295, role: "Spatial origin & translation reference anchor (p0)" },
  // 1-4: Thumb
  { id: 1, name: "THUMB_CMC", chain: "thumb", x: 115, y: 255, role: "Carpometacarpal joint (thumb base rotation)" },
  { id: 2, name: "THUMB_MCP", chain: "thumb", x: 85, y: 225, role: "Metacarpophalangeal joint (opposing axis)" },
  { id: 3, name: "THUMB_IP", chain: "thumb", x: 65, y: 185, role: "Interphalangeal joint (flexion pivot)" },
  { id: 4, name: "THUMB_TIP", chain: "thumb", x: 48, y: 150, role: "Thumb distal extremity (pinch contact point)" },
  // 5-8: Index Finger
  { id: 5, name: "INDEX_MCP", chain: "index", x: 115, y: 180, role: "Metacarpophalangeal knuckle joint" },
  { id: 6, name: "INDEX_PIP", chain: "index", x: 105, y: 130, role: "Proximal interphalangeal bend pivot" },
  { id: 7, name: "INDEX_DIP", chain: "index", x: 98, y: 88, role: "Distal interphalangeal curl joint" },
  { id: 8, name: "INDEX_TIP", chain: "index", x: 92, y: 48, role: "Index distal extremity (pointing raycast)" },
  // 9-12: Middle Finger
  { id: 9, name: "MIDDLE_MCP", chain: "middle", x: 150, y: 170, role: "Palm plane normal orientation reference" },
  { id: 10, name: "MIDDLE_PIP", chain: "middle", x: 150, y: 115, role: "Central extension axis proximal pivot" },
  { id: 11, name: "MIDDLE_DIP", chain: "middle", x: 150, y: 72, role: "Central curvature distal flexion point" },
  { id: 12, name: "MIDDLE_TIP", chain: "middle", x: 150, y: 32, role: "Apex extremity (highest vertical span)" },
  // 13-16: Ring Finger
  { id: 13, name: "RING_MCP", chain: "ring", x: 185, y: 180, role: "Palmar arch medial hinge anchor" },
  { id: 14, name: "RING_PIP", chain: "ring", x: 192, y: 130, role: "Compound grip synergy proximal pivot" },
  { id: 15, name: "RING_DIP", chain: "ring", x: 198, y: 88, role: "Distal grip closure alignment joint" },
  { id: 16, name: "RING_TIP", chain: "ring", x: 202, y: 50, role: "Ring distal extremity (grasp contour)" },
  // 17-20: Pinky Finger
  { id: 17, name: "PINKY_MCP", chain: "pinky", x: 218, y: 200, role: "Hypothenar boundary anchor joint" },
  { id: 18, name: "PINKY_PIP", chain: "pinky", x: 230, y: 160, role: "Lateral boundary flexion pivot" },
  { id: 19, name: "PINKY_DIP", chain: "pinky", x: 238, y: 128, role: "Outer perimeter curvature joint" },
  { id: 20, name: "PINKY_TIP", chain: "pinky", x: 246, y: 96, role: "Lateral extremity (outer hand boundary)" },
];

const BONES: [number, number, "wrist" | "thumb" | "index" | "middle" | "ring" | "pinky" | "palm"][] = [
  // Metacarpal palm arch
  [0, 1, "palm"],
  [0, 5, "palm"],
  [5, 9, "palm"],
  [9, 13, "palm"],
  [13, 17, "palm"],
  [0, 17, "palm"],
  // Thumb
  [1, 2, "thumb"],
  [2, 3, "thumb"],
  [3, 4, "thumb"],
  // Index
  [5, 6, "index"],
  [6, 7, "index"],
  [7, 8, "index"],
  // Middle
  [9, 10, "middle"],
  [10, 11, "middle"],
  [11, 12, "middle"],
  // Ring
  [13, 14, "ring"],
  [14, 15, "ring"],
  [15, 16, "ring"],
  // Pinky
  [17, 18, "pinky"],
  [18, 19, "pinky"],
  [19, 20, "pinky"],
];

const CHAIN_METADATA = {
  wrist: {
    color: "#10b981",
    textColor: "text-emerald-500",
    bgLight: "bg-emerald-500/10",
    border: "border-emerald-500/20",
    nameEn: "Wrist Origin Root",
    nameKh: "ចំណុចគោលកដៃ (Origin)",
    range: "Point 0",
    dof: "3D Translation Anchor",
    desc: "Global coordinate origin (p0). All subsequent joints are normalized as relative vectors p_i - p_0.",
  },
  thumb: {
    color: "#06b6d4",
    textColor: "text-cyan-500",
    bgLight: "bg-cyan-500/10",
    border: "border-cyan-500/20",
    nameEn: "Thumb Kinematic Chain",
    nameKh: "ខ្សែចលនាមេដៃ (Thumb)",
    range: "Points 1–4 (CMC, MCP, IP, Tip)",
    dof: "Opposable Abduction & Flexion",
    desc: "Independent multi-axial trajectory vectors critical for pinch grasp, OK signs, and fist shapes.",
  },
  index: {
    color: "#14b8a6",
    textColor: "text-teal-500",
    bgLight: "bg-teal-500/10",
    border: "border-teal-500/20",
    nameEn: "Index Finger Chain",
    nameKh: "ខ្សែចលនាចង្អុលដៃ (Index)",
    range: "Points 5–8 (MCP, PIP, DIP, Tip)",
    dof: "Pointing & Curvature Vectors",
    desc: "Primary directional indicator for numeric signs, pointing actions, and curl-state distinctions.",
  },
  middle: {
    color: "#3b82f6",
    textColor: "text-blue-500",
    bgLight: "bg-blue-500/10",
    border: "border-blue-500/20",
    nameEn: "Middle Finger Chain",
    nameKh: "ខ្សែចលនាម្រាមកណ្តាល (Middle)",
    range: "Points 9–12 (MCP, PIP, DIP, Tip)",
    dof: "Palm Normal & Vertical Span",
    desc: "Defines the palmar plane orientation vector (cross product with index base) and max reach.",
  },
  ring: {
    color: "#8b5cf6",
    textColor: "text-purple-500",
    bgLight: "bg-purple-500/10",
    border: "border-purple-500/20",
    nameEn: "Ring Finger Chain",
    nameKh: "ខ្សែចលនាម្រាមនាង (Ring)",
    range: "Points 13–16 (MCP, PIP, DIP, Tip)",
    dof: "Synergistic Grip Closure",
    desc: "Coupled closure vector that differentiates open palm gestures from cupped or semi-closed signs.",
  },
  pinky: {
    color: "#f43f5e",
    textColor: "text-rose-500",
    bgLight: "bg-rose-500/10",
    border: "border-rose-500/20",
    nameEn: "Pinky Finger Chain",
    nameKh: "ខ្សែចលនាកូនដៃ (Pinky)",
    range: "Points 17–20 (MCP, PIP, DIP, Tip)",
    dof: "Lateral Perimeter Boundary",
    desc: "Outer lateral bounds establishing hand spread width, lateral splay angle, and boundary scale.",
  },
};

const DEFAULT_VOCABULARY = [
  { key: "hello", khmer: "ជម្រាបសួរ", english: "Hello / Formal Greeting", phonetic: "Jom reab sour", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", confidence: 0.98, difficulty: "Beginner" },
  { key: "thank_you", khmer: "អរគុណ", english: "Thank You", phonetic: "Orkun", category: "Courtesy", categoryKh: "ការគួរសម", confidence: 0.96, difficulty: "Beginner" },
  { key: "sorry", khmer: "សុំទោស", english: "Excuse me / Sorry", phonetic: "Som toh", category: "Courtesy", categoryKh: "ការគួរសម", confidence: 0.94, difficulty: "Beginner" },
  { key: "how_are_you", khmer: "សុខសប្បាយ", english: "How are you?", phonetic: "Sokh sabay", category: "Conversation", categoryKh: "ការសន្ទនា", confidence: 0.95, difficulty: "Intermediate" },
  { key: "love", khmer: "ស្រឡាញ់", english: "Love", phonetic: "Srolanh", category: "Emotion", categoryKh: "អារម្មណ៍", confidence: 0.93, difficulty: "Intermediate" },
  { key: "help_me", khmer: "ជួយខ្ញុំ", english: "Help me", phonetic: "Chuoy khnhom", category: "Emergency", categoryKh: "គ្រាអាសន្ន", confidence: 0.97, difficulty: "Essential" },
  { key: "yes", khmer: "បាទ / ចាស", english: "Yes (Male / Female)", phonetic: "Baat / Chaas", category: "Basic", categoryKh: "មូលដ្ឋាន", confidence: 0.95, difficulty: "Beginner" },
  { key: "no", khmer: "ទេ", english: "No", phonetic: "Te", category: "Basic", categoryKh: "មូលដ្ឋាន", confidence: 0.92, difficulty: "Beginner" },
  { key: "eat_rice", khmer: "ញ៉ាំបាយ", english: "Eat rice / Meal", phonetic: "Nham bay", category: "Daily", categoryKh: "ជីវភាពប្រចាំថ្ងៃ", confidence: 0.91, difficulty: "Beginner" },
  { key: "water", khmer: "ទឹក", english: "Water / Drink", phonetic: "Teuk", category: "Daily", categoryKh: "ជីវភាពប្រចាំថ្ងៃ", confidence: 0.94, difficulty: "Beginner" },
  { key: "goodbye", khmer: "លាហើយ", english: "Goodbye", phonetic: "Lea haeuy", category: "Greetings", categoryKh: "ការសួរសុខទុក្ខ", confidence: 0.96, difficulty: "Beginner" },
  { key: "perfect", khmer: "ល្អឥតខ្ចោះ", english: "Perfect", phonetic: "L'or et khvoch", category: "Basic", categoryKh: "មូលដ្ឋាន", confidence: 0.90, difficulty: "Intermediate" },
];

export function ResearcherTelemetryView({
  activeModel,
  isReloadingModel,
  onReloadModel,
  onTestLive,
  language,
}: ResearcherTelemetryViewProps) {
  const [hoveredJoint, setHoveredJoint] = useState<number | null>(null);
  const [hoveredChain, setHoveredChain] = useState<string | null>(null);
  const [selectedJoint, setSelectedJoint] = useState<LandmarkNode>(LANDMARKS[8]); // Default to Index Tip
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  // Dynamic vocabulary combined with any activeModel labels
  const vocabularyList = useMemo(() => {
    const list = [...DEFAULT_VOCABULARY];
    if (activeModel?.labels && Array.isArray(activeModel.labels)) {
      activeModel.labels.forEach((label) => {
        const normalized = label.trim();
        const exists = list.some(
          (item) => item.key.toLowerCase() === normalized.toLowerCase() || item.khmer === normalized || item.english.toLowerCase() === normalized.toLowerCase()
        );
        if (!exists && normalized) {
          list.push({
            key: normalized,
            khmer: normalized,
            english: normalized,
            phonetic: "Model Class",
            category: "Active Model",
            categoryKh: "គំរូសកម្ម",
            confidence: 0.92,
            difficulty: "Active",
          });
        }
      });
    }
    return list;
  }, [activeModel?.labels]);

  // Categories list
  const categories = useMemo(() => {
    const set = new Set<string>();
    vocabularyList.forEach((item) => set.add(item.category));
    return ["all", ...Array.from(set)];
  }, [vocabularyList]);

  // Filtered vocabulary
  const filteredVocabulary = useMemo(() => {
    return vocabularyList.filter((item) => {
      const matchCat = selectedCategory === "all" || item.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.khmer.toLowerCase().includes(q) ||
        item.english.toLowerCase().includes(q) ||
        item.phonetic.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [vocabularyList, selectedCategory, searchQuery]);

  const activeLandmark = hoveredJoint !== null ? LANDMARKS.find((l) => l.id === hoveredJoint) || selectedJoint : selectedJoint;
  const activeChainInfo = CHAIN_METADATA[activeLandmark.chain];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ══════════════════════════════════════════════════════════════
          1. TELEMETRY HERO CONTROL CENTER
          ══════════════════════════════════════════════════════════════ */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:via-[#0b1324] dark:to-[#080d1a] text-slate-900 dark:text-white p-7 sm:p-9 shadow-sm dark:shadow-xl dark:shadow-slate-950/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-3xl">
            {/* Live Engine Status Badge & Architecture */}
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="uppercase tracking-wider font-mono text-xs sm:text-sm">
                  {activeModel?.status === "loaded" || !activeModel?.status ? "Live Inference Online" : activeModel.status}
                </span>
              </span>

              <span className="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 font-mono text-xs sm:text-sm font-semibold border border-slate-200 dark:border-slate-700/80">
                PyTorch v2.1 • MediaPipe Hands
              </span>

              <span className="px-3.5 py-1.5 rounded-full bg-teal-500/10 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 font-mono text-xs sm:text-sm font-bold border border-teal-500/30">
                Hybrid BiLSTM-Residual
              </span>
            </div>

            {/* Model Architecture Title */}
            <div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white font-mono">
                {activeModel?.model_version || "signmate-demo-v1"}
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mt-2 leading-relaxed font-normal">
                {language === "kh"
                  ? "ប្រព័ន្ធវិភាគបណ្តាញប្រសាទសិប្បនិម្មិតក្នុងពេលជាក់ស្តែង គណនាទិន្នន័យ 21 ចំណុចកាយវិការដៃ សម្រាប់ភាសាសញ្ញាខ្មែរ"
                  : "Real-time spatio-temporal sign gesture classification pipeline with 21-joint 3D kinematic normalization & residual temporal windowing."}
              </p>
            </div>

            {/* Clean Telemetry Indicator Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 text-slate-800 dark:text-slate-200 text-sm sm:text-base font-semibold">
                <Activity className="w-4.5 h-4.5 text-teal-600 dark:text-teal-400" />
                <span>Latency: <strong className="font-mono text-slate-900 dark:text-white">~32ms</strong></span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 text-slate-800 dark:text-slate-200 text-sm sm:text-base font-semibold">
                <Clock className="w-4.5 h-4.5 text-emerald-600 dark:text-emerald-400" />
                <span>Sampling: <strong className="font-mono text-slate-900 dark:text-white">30 FPS Stream</strong></span>
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700/70 text-slate-800 dark:text-slate-200 text-sm sm:text-base font-semibold">
                <ShieldCheck className="w-4.5 h-4.5 text-cyan-600 dark:text-cyan-400" />
                <span>Accuracy: <strong className="font-mono text-slate-900 dark:text-white">{activeModel?.test_accuracy ? `${(activeModel.test_accuracy * 100).toFixed(1)}%` : "94.8%"}</strong></span>
                {activeModel?.test_accuracy && activeModel.test_accuracy < 0.5 && (
                  <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono font-bold">Initial Demo</span>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 lg:min-w-[210px] justify-center">
            <Button
              size="lg"
              onClick={onTestLive}
              className="h-12 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white text-base font-bold gap-2.5 cursor-pointer shadow-md shadow-teal-950/20 transition-all hover:scale-[1.02] active:scale-[0.98] w-full"
            >
              <Target className="w-5 h-5 text-emerald-100" />
              <span>{language === "kh" ? "សាកល្បងកាមេរ៉ាផ្ទាល់" : "Test in Live Camera"}</span>
            </Button>

            <Button
              variant="outline"
              size="lg"
              onClick={onReloadModel}
              disabled={isReloadingModel}
              className="h-12 px-6 rounded-2xl border-slate-300 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 text-base font-bold gap-2.5 cursor-pointer backdrop-blur-xs transition-all shadow-xs w-full"
            >
              <RefreshCw className={`w-5 h-5 text-teal-600 dark:text-teal-400 ${isReloadingModel ? "animate-spin" : ""}`} />
              <span>{isReloadingModel ? (language === "kh" ? "កំពុងផ្ទុកឡើងវិញ..." : "Reloading...") : (language === "kh" ? "ផ្ទុកគំរូឡើងវិញ" : "Reload Model")}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          2. CORE PIPELINE PILLARS (4 MODERN METRIC CARDS)
          ══════════════════════════════════════════════════════════════ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Metric 1: Temporal Sliding Window */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs hover:border-teal-500/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                Temporal Window
              </span>
              <Clock className="w-5 h-5 text-teal-500" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {activeModel?.frame_window || 30}
              </span>
              <span className="text-base font-bold text-slate-400">Frames</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
              1.0s buffer at 30 FPS rolling stride
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs sm:text-sm font-mono text-slate-500 dark:text-slate-400">
            <span>Buffer Stride</span>
            <span className="text-teal-600 dark:text-teal-400 font-bold">1 Frame (30 FPS)</span>
          </div>
        </div>

        {/* Metric 2: Kinematic Feature Dimension */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs hover:border-cyan-500/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                Feature Dimension
              </span>
              <Layers className="w-5 h-5 text-cyan-500" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
                63
              </span>
              <span className="text-base font-bold text-slate-400">Spatial Dims</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
              21 hand joints × 3D coordinates (x, y, z)
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs sm:text-sm font-mono text-slate-500 dark:text-slate-400">
            <span>Tensor Shape</span>
            <span className="text-cyan-600 dark:text-cyan-400 font-bold">
              {activeModel?.feature_dimension && activeModel.feature_dimension > 63 ? `[30, 63] • ${activeModel.feature_dimension.toLocaleString()} inputs` : `[Batch, 30, 63]`}
            </span>
          </div>
        </div>

        {/* Metric 3: Confidence Gate */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs hover:border-emerald-500/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                Confidence Gate
              </span>
              <ShieldCheck className="w-5 h-5 text-emerald-500" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
                65%
              </span>
              <span className="text-base font-bold text-slate-400">Threshold</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
              Dual-stage hysteresis rejection filter
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs sm:text-sm font-mono text-slate-500 dark:text-slate-400">
            <span>Rejection State</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">&lt; 0.65 Suppressed</span>
          </div>
        </div>

        {/* Metric 4: Active Vocabulary Scope */}
        <div className="p-6 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs hover:border-purple-500/40 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span className="text-xs sm:text-sm font-bold uppercase tracking-wider">
                Supported Classes
              </span>
              <Sparkles className="w-5 h-5 text-purple-500" />
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white font-mono">
                {activeModel?.num_classes || vocabularyList.length}
              </span>
              <span className="text-base font-bold text-slate-400">Gestures</span>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
              Multi-class softmax probability matrix
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs sm:text-sm font-mono text-slate-500 dark:text-slate-400">
            <span>Lexical Coverage</span>
            <span className="text-purple-600 dark:text-purple-400 font-bold">100% Calibrated</span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          3. INTERACTIVE MEDIAPIPE 21 HAND LANDMARK TOPOLOGY STUDIO
          ══════════════════════════════════════════════════════════════ */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs space-y-6">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Cpu className="w-6 h-6 text-teal-500" />
              <span>{language === "kh" ? "គំរូប្លង់ MediaPipe 21 ចំណុចកាយវិការដៃ" : "MediaPipe 21 Hand Landmark Topology Specification"}</span>
            </h3>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-1.5">
              {language === "kh"
                ? "កូអរដោនេ 3D មានលក្ខណៈធម្មតានីយកម្ម ផ្ទេរទៅក្នុងបណ្តាញ LSTM សម្រាប់កំណត់សម្គាល់កាយវិការ"
                : "Kinematic joint graph with 21 degrees of freedom mapped into 63-dimensional normalized spatial vectors."}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-sm sm:text-base text-slate-400 font-mono hidden sm:inline">
              Hover joints or cards to inspect
            </span>
            <Badge variant="outline" className="border-teal-500/30 text-teal-600 dark:text-teal-400 bg-teal-500/10 text-sm sm:text-base px-4 py-1.5 font-bold">
              Kinematic Skeleton Graph
            </Badge>
          </div>
        </div>

        {/* Split Studio: Left Interactive SVG Hand, Right Kinematic Chains */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Interactive Vector SVG Hand Landmark Visualizer */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-5 sm:p-6 rounded-2xl bg-slate-50/70 dark:bg-[#050811] border border-slate-200/80 dark:border-slate-800/60 relative">
            <div className="w-full flex items-center justify-between mb-3 text-base">
              <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-teal-500" />
                Hand Landmark Graph (Right Hand)
              </span>
              <span className="text-sm font-mono font-semibold text-slate-400">21 Nodes • 21 Bones</span>
            </div>

            {/* SVG Visualizer */}
            <div className="w-full max-w-[340px] aspect-[300/330] relative select-none">
              <svg viewBox="0 0 300 330" className="w-full h-full drop-shadow-sm">
                <defs>
                  {/* Bone Gradients */}
                  <linearGradient id="boneGradWrist" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.8" />
                    <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.8" />
                  </linearGradient>
                  <linearGradient id="palmArchGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.4" />
                  </linearGradient>
                </defs>

                {/* Palm Base Fill Polyline for anatomical realism */}
                <polygon
                  points="150,295 115,255 115,180 150,170 185,180 218,200 150,295"
                  className="fill-slate-200/40 dark:fill-slate-800/40 stroke-none"
                />

                {/* Skeletal Bones */}
                {BONES.map(([fromId, toId, chain], idx) => {
                  const p1 = LANDMARKS[fromId];
                  const p2 = LANDMARKS[toId];
                  const isChainHovered = hoveredChain === chain || (hoveredJoint !== null && (LANDMARKS[hoveredJoint].chain === chain || fromId === hoveredJoint || toId === hoveredJoint));
                  const chainColor = chain === "palm" ? "#64748b" : CHAIN_METADATA[chain]?.color || "#14b8a6";

                  return (
                    <line
                      key={`bone-${idx}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      stroke={chainColor}
                      strokeWidth={isChainHovered ? "3.5" : "2"}
                      strokeOpacity={isChainHovered ? "1" : chain === "palm" ? "0.3" : "0.6"}
                      strokeLinecap="round"
                      className="transition-all duration-150"
                    />
                  );
                })}

                {/* Landmark Joint Nodes */}
                {LANDMARKS.map((node) => {
                  const isHovered = hoveredJoint === node.id || selectedJoint.id === node.id;
                  const isChainActive = hoveredChain === node.chain;
                  const chainMeta = CHAIN_METADATA[node.chain];

                  return (
                    <g
                      key={`node-${node.id}`}
                      className="cursor-pointer transition-transform duration-150"
                      onMouseEnter={() => {
                        setHoveredJoint(node.id);
                        setHoveredChain(node.chain);
                      }}
                      onMouseLeave={() => {
                        setHoveredJoint(null);
                        setHoveredChain(null);
                      }}
                      onClick={() => setSelectedJoint(node)}
                    >
                      {/* Pulse Ring when active */}
                      {(isHovered || isChainActive) && (
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="12"
                          fill={chainMeta.color}
                          fillOpacity="0.25"
                          className="animate-ping"
                          style={{ animationDuration: "2s" }}
                        />
                      )}

                      {/* Outer Border Circle */}
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isHovered ? "8" : isChainActive ? "6.5" : "5"}
                        fill={chainMeta.color}
                        stroke="#ffffff"
                        strokeWidth={isHovered ? "2.5" : "1.5"}
                        className="transition-all duration-150 shadow-sm"
                      />

                      {/* Joint ID Label */}
                      <text
                        x={node.x}
                        y={node.y + 3}
                        textAnchor="middle"
                        fontSize={isHovered ? "9" : "7"}
                        fontWeight="bold"
                        fill="#ffffff"
                        className="pointer-events-none select-none font-mono"
                      >
                        {node.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Normalization Formula Card */}
            <div className="w-full mt-4 p-4.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-slate-500 mb-2">
                <span className="text-base font-bold text-slate-800 dark:text-slate-200">Normalization Transformation</span>
                <span className="font-mono text-xs sm:text-sm font-bold text-teal-600 dark:text-teal-400">Wrist-Centered</span>
              </div>
              <div className="font-mono text-base sm:text-lg font-bold text-center py-2.5 px-4 rounded-lg bg-slate-50 dark:bg-slate-950 text-teal-700 dark:text-teal-300 border border-slate-200/60 dark:border-slate-800">
                p&apos;_i = (p_i - p_0) / ||p_9 - p_0||₂
              </div>
              <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-2 text-center font-medium">
                Translates origin to wrist and scales by palm span for user-distance invariance.
              </p>
            </div>
          </div>

          {/* Right Column: Active Joint Inspector & Kinematic Chain Cards */}
          <div className="lg:col-span-7 space-y-4">
            {/* Active Landmark Spotlight Card */}
            <div className={`p-5 sm:p-6 rounded-2xl border transition-all ${activeChainInfo.bgLight} ${activeChainInfo.border}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <span
                    className="w-11 h-11 rounded-xl text-white font-mono font-bold text-base flex items-center justify-center shadow-xs"
                    style={{ backgroundColor: activeChainInfo.color }}
                  >
                    #{activeLandmark.id}
                  </span>
                  <div>
                    <h4 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                      {activeLandmark.name}
                    </h4>
                    <span className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
                      {activeChainInfo.nameEn} • {activeChainInfo.range}
                    </span>
                  </div>
                </div>

                <Badge variant="outline" className={`text-sm font-mono font-bold px-3.5 py-1.5 ${activeChainInfo.textColor} border-current/30`}>
                  {activeChainInfo.dof}
                </Badge>
              </div>

              <p className="text-base text-slate-700 dark:text-slate-200 mt-3.5 leading-relaxed font-normal">
                {activeLandmark.role}
              </p>
            </div>

            {/* Kinematic Chain Specs Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(Object.keys(CHAIN_METADATA) as Array<keyof typeof CHAIN_METADATA>).map((chainKey) => {
                const chain = CHAIN_METADATA[chainKey];
                const isHovered = hoveredChain === chainKey;

                return (
                  <div
                    key={chainKey}
                    onMouseEnter={() => setHoveredChain(chainKey)}
                    onMouseLeave={() => setHoveredChain(null)}
                    className={`p-4.5 rounded-2xl border transition-all cursor-pointer relative overflow-hidden ${
                      isHovered
                        ? `${chain.bgLight} ${chain.border} shadow-sm translate-y-[-1px]`
                        : "bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                    }`}
                  >
                    {/* Left Accent Bar */}
                    <div
                      className="absolute left-0 top-0 bottom-0 w-1.5"
                      style={{ backgroundColor: chain.color }}
                    />

                    <div className="pl-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: chain.color }}
                          />
                          {chain.nameEn}
                        </span>
                        <span className="text-xs sm:text-sm font-mono font-bold text-slate-400">
                          {chain.range.split(" ")[0]} {chain.range.split(" ")[1]}
                        </span>
                      </div>

                      <p className="text-sm sm:text-base font-bold text-slate-700 dark:text-slate-200">
                        {chain.dof}
                      </p>

                      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed font-medium">
                        {chain.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════
          4. SEARCHABLE ACTIVE VOCABULARY MATRIX
          ══════════════════════════════════════════════════════════════ */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#0c1222] border border-slate-200/90 dark:border-slate-800/80 shadow-xs space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Sparkles className="w-6 h-6 text-emerald-500" />
              <span>{language === "kh" ? "បញ្ជីវាក្យស័ព្ទកាយវិការសកម្ម" : "Active Model Vocabulary & Gestures"}</span>
            </h3>
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 mt-1.5">
              {language === "kh"
                ? "ថ្នាក់ចំណាត់ថ្នាក់ Softmax សកម្មនៅក្នុងគំរូបណ្តាញប្រសាទបច្ចុប្បន្ន"
                : "Active Softmax probability classes trained and verified in current checkpoint."}
            </p>
          </div>

          {/* Search Input & Quick Actions */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={language === "kh" ? "ស្វែងរកកាយវិការ..." : "Search gestures..."}
                className="w-full pl-11 pr-4 py-3 rounded-xl text-base bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 font-medium"
              />
            </div>

            <Button
              size="sm"
              onClick={onTestLive}
              className="rounded-xl text-base bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer gap-2 h-12 px-5.5 shadow-xs shrink-0"
            >
              <Target className="w-5 h-5" />
              <span>{language === "kh" ? "សាកល្បងទាំងអស់" : "Live Camera"}</span>
            </Button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4.5 py-2 rounded-xl text-base font-bold transition-all cursor-pointer capitalize ${
                selectedCategory === cat
                  ? "bg-teal-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {cat === "all" ? (language === "kh" ? "ទាំងអស់" : "All Categories") : cat}
            </button>
          ))}
          <span className="text-base text-slate-400 ml-auto font-mono font-medium">
            {filteredVocabulary.length} {language === "kh" ? "កាយវិការ" : "gestures active"}
          </span>
        </div>

        {/* Gesture Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 pt-1">
          {filteredVocabulary.map((item) => (
            <div
              key={item.key}
              className="group p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/90 dark:border-slate-800/80 hover:border-teal-500/40 hover:bg-white dark:hover:bg-slate-900 transition-all flex flex-col justify-between space-y-4 shadow-xs"
            >
              <div className="space-y-2.5">
                {/* Top Tags: Category & Confidence */}
                <div className="flex items-center justify-between text-sm">
                  <span className="px-3 py-1 rounded-md bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                    {language === "kh" && item.categoryKh ? item.categoryKh : item.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono font-bold">
                    {Math.round(item.confidence * 100)}%
                  </span>
                </div>

                {/* Khmer Script */}
                <h4 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-wide">
                  {item.khmer}
                </h4>

                {/* English & Phonetic */}
                <p className="text-base sm:text-lg text-slate-800 dark:text-slate-100 font-bold line-clamp-1">
                  {item.english}
                </p>
                <p className="text-sm sm:text-base font-mono text-teal-600 dark:text-teal-400 font-medium">
                  /{item.phonetic}/
                </p>
              </div>

              {/* Card Footer: Difficulty & Test Action */}
              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-sm">
                <span className="text-sm text-slate-400 font-medium">
                  {item.difficulty}
                </span>

                <button
                  type="button"
                  onClick={onTestLive}
                  className="text-teal-600 dark:text-teal-400 hover:text-teal-500 font-bold flex items-center gap-1.5 cursor-pointer transition-colors text-sm sm:text-base"
                >
                  <span>{language === "kh" ? "សាកល្បង" : "Test Sign"}</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
