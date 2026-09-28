"use client";

import { useState, useRef, ChangeEvent } from "react";
import { useAuth } from "@/app/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { Prediction, predictMediaFile } from "@/lib/api";
import { PredictionEventGate } from "@/lib/recognition";
import { CameraPredictor } from "@/components/camera-predictor";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Camera, ImageIcon, Video, Upload, Loader2, Copy, Check, Clock, AlertCircle, Volume2, Trash2, Sparkles, UserPlus } from "lucide-react";
import { speakTranslation, playAudioChime } from "@/lib/speech";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export default function TranslatePage() {
  const { user, token, login, register } = useAuth();
  const { t, language } = useLanguage();
  
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [sentenceWords, setSentenceWords] = useState<Prediction[]>([]);
  const [status, setStatus] = useState<string>("Ready");
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadStatus, setUploadStatus] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const eventGateRef = useRef(new PredictionEventGate());

  const addToHistory = (result: Prediction) => {
    setHistory((prev) => {
      const newHistory = [result, ...prev];
      return newHistory.slice(0, 10);
    });

    // Auto-accumulate confident predictions into the sentence builder
    if (result.confidence >= 0.50 && result.text && result.text !== "waiting") {
      setSentenceWords((prev) => {
        // avoid duplicating the immediate previous word
        if (prev.length > 0 && prev[prev.length - 1].text === result.text) {
          return prev;
        }
        return [...prev, result];
      });
    }
  };

  const acceptPrediction = (result: Prediction): boolean => {
    if (!eventGateRef.current.accept(result, Date.now())) return false;
    setPrediction(result);
    addToHistory(result);
    return true;
  };

  const speakText = async (
    khmerText: string,
    englishText: string,
    mode: "khmer" | "english" | "both" = language === "kh" ? "khmer" : "english"
  ) => {
    playAudioChime();
    setIsSpeaking(true);
    try {
      const result = await speakTranslation({
        text: khmerText,
        english: englishText,
        langMode: mode,
        onKhmerUnavailable: () => {
          toast.info(
            language === "kh"
              ? `រកមិនឃើញសំឡេងខ្មែរលើឧបករណ៍នេះទេ។ កំពុងអានអត្ថន័យ "${englishText}"។`
              : `Khmer voice not installed on device; speaking "${englishText}".`
          );
        },
        onError: (msg) => {
          toast.error(msg);
        },
      });

      if (result === "spoken") {
        const label =
          mode === "both"
            ? `${khmerText} · ${englishText}`
            : mode === "english"
            ? englishText || khmerText
            : khmerText || englishText;

        toast.success(
          language === "kh"
            ? `កំពុងចាក់សំឡេង (${mode === "khmer" ? "ខ្មែរ" : mode === "english" ? "English" : "ទាំងពីរ"}): "${label}"`
            : `Playing ${mode === "khmer" ? "Khmer" : mode === "english" ? "English" : "Bilingual"} audio: "${label}"`
        );
      }
    } finally {
      setIsSpeaking(false);
    }
  };

  const speakSentence = (mode: "khmer" | "english" | "both" = language === "kh" ? "khmer" : "english") => {
    if (sentenceWords.length === 0) return;
    const khmerSentence = sentenceWords
      .map((w) => w.khmer_text || w.text)
      .join(" ");
    const englishSentence = sentenceWords
      .map((w) => w.text || w.khmer_text)
      .join(" ");
    void speakText(khmerSentence, englishSentence, mode);
  };

  const clearSentence = () => {
    eventGateRef.current.reset();
    setSentenceWords([]);
    toast.info(language === "kh" ? "បានលុបប្រយោគ" : "Sentence cleared");
  };

  const copyToClipboard = () => {
    if (prediction?.text) {
      const copyVal = language === "kh" && prediction.khmer_text
        ? `${prediction.khmer_text} (${prediction.text})`
        : prediction.text;
      navigator.clipboard.writeText(copyVal);
      setCopied(true);
      toast.success(t.translate.copied);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  async function handleFileUpload(file: File, type: "image" | "video") {
    if (!token) return;
    setIsUploading(true);
    setUploadStatus(t.translate.uploading);
    try {
      const result = await predictMediaFile(apiUrl, file, type, fetch, token);
      acceptPrediction(result);
      setUploadStatus(t.translate.complete);
      setStatus(t.translate.complete);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Upload failed";
      setUploadStatus(errorMsg);
      setStatus(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsUploading(false);
    }
  }

  const onImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0], "image");
    }
  };

  const onVideoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0], "video");
    }
  };

  if (!user || !token) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card border-border shadow-md">
          <CardHeader className="text-center pb-2">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary">
              <AlertCircle size={32} />
            </div>
            <CardTitle className="text-2xl font-bold">{t.translate.authRequiredTitle}</CardTitle>
            <CardDescription className="text-base mt-2">
              {t.translate.authRequiredDesc}
            </CardDescription>
          </CardHeader>
          <CardFooter className="pt-6 flex flex-col sm:flex-row gap-3">
            <Button onClick={() => login()} className="flex-1 h-12 text-base bg-primary text-primary-foreground font-semibold">
              {t.nav.signIn}
            </Button>
            <Button onClick={() => register()} variant="outline" className="flex-1 h-12 text-base font-semibold border-primary/40 text-primary hover:bg-primary/10">
              <UserPlus className="w-4 h-4 mr-2" />
              {t.nav.signUp}
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6 sm:py-8 max-w-[1440px] animate-in">
      <div className="flex items-center justify-between mb-6 sm:mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground">{t.translate.title}</h1>
          <p className="text-muted-foreground">{t.translate.subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Input area */}
        <div className="lg:col-span-7 space-y-5">
          <Tabs defaultValue="camera" className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-11 mb-4 bg-secondary/40 border border-border/70 rounded-xl p-1">
              <TabsTrigger value="camera" className="h-full">
                <Camera className="mr-2 h-4 w-4 text-primary" /> {t.translate.tabCamera}
              </TabsTrigger>
              <TabsTrigger value="image" className="h-full">
                <ImageIcon className="mr-2 h-4 w-4 text-primary" /> {t.translate.tabImage}
              </TabsTrigger>
              <TabsTrigger value="video" className="h-full">
                <Video className="mr-2 h-4 w-4 text-primary" /> {t.translate.tabVideo}
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="camera" className="mt-0 outline-none">
              <Card className="bg-card border-border/70 overflow-hidden shadow-none rounded-2xl">
                <CardContent className="p-4 sm:p-6">
                  <CameraPredictor
                    apiUrl={apiUrl}
                    accessToken={token}
                    eventGate={eventGateRef.current}
                    onPrediction={(result) => {
                      if (acceptPrediction(result)) {
                        setStatus("Live camera prediction received.");
                      }
                    }}
                    onStatus={setStatus}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="image" className="mt-0 outline-none">
              <Card className="bg-card border-border/70 shadow-none rounded-2xl">
                <CardHeader>
                  <CardTitle>{t.translate.imageUploadTitle}</CardTitle>
                  <CardDescription>{t.translate.imageUploadDesc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div 
                    className="border border-dashed border-border/80 rounded-2xl p-7 sm:p-10 text-center flex flex-col items-center justify-center min-h-[280px] sm:min-h-[320px] bg-secondary/15 hover:bg-secondary/30 hover:border-primary/50 cursor-pointer transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={onImageUpload}
                    />
                    {isUploading ? (
                      <div className="flex flex-col items-center">
                        <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                        <p className="text-lg font-medium text-foreground">{uploadStatus}</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                          <Upload className="h-7 w-7 text-primary" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">{t.translate.imageDragText}</h3>
                        <p className="text-muted-foreground mb-6 max-w-sm text-sm">
                          {t.translate.imageFormats}
                        </p>
                        <Button type="button" variant="outline">{t.translate.selectImage}</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="video" className="mt-0 outline-none">
              <Card className="bg-card border-border/70 shadow-none rounded-2xl">
                <CardHeader>
                  <CardTitle>{t.translate.videoUploadTitle}</CardTitle>
                  <CardDescription>{t.translate.videoUploadDesc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div 
                    className="border border-dashed border-border/80 rounded-2xl p-7 sm:p-10 text-center flex flex-col items-center justify-center min-h-[280px] sm:min-h-[320px] bg-secondary/15 hover:bg-secondary/30 hover:border-primary/50 cursor-pointer transition-colors"
                    onClick={() => videoInputRef.current?.click()}
                  >
                    <input 
                      type="file" 
                      ref={videoInputRef} 
                      className="hidden" 
                      accept="video/*" 
                      onChange={onVideoUpload}
                    />
                    {isUploading ? (
                      <div className="flex flex-col items-center">
                        <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                        <p className="text-lg font-medium text-foreground">{uploadStatus}</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                          <Video className="h-7 w-7 text-primary" />
                        </div>
                        <h3 className="text-xl font-semibold mb-2">{t.translate.videoDragText}</h3>
                        <p className="text-muted-foreground mb-6 max-w-sm text-sm">
                          {t.translate.videoFormats}
                        </p>
                        <Button type="button" variant="outline">{t.translate.selectVideo}</Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Right Column: Output Panel */}
        <div className="lg:col-span-5 space-y-5">
          <Card className="bg-card border-border/70 h-full flex flex-col shadow-none rounded-2xl">
            <CardHeader className="pb-3 border-b border-border">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  {t.translate.outputTitle}
                </CardTitle>
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25">
                  {status === "Analysis complete." || status.includes("prediction") ? t.translate.active : t.translate.idle}
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="pt-5 flex-grow flex flex-col gap-5">
              {/* Primary Translation Display */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-muted-foreground">{t.translate.predictedText}</h3>
                  {prediction && (
                    <div className="flex items-center gap-1">
                      {/* Khmer Sound Button */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                        onClick={() => {
                          void speakText(prediction.khmer_text || prediction.text, prediction.text, "khmer");
                        }}
                        title="Play Khmer sound"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                        <span className="font-semibold text-[11px]">ខ្មែរ</span>
                      </Button>

                      {/* English Sound Button */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                        onClick={() => {
                          void speakText(prediction.khmer_text || prediction.text, prediction.text, "english");
                        }}
                        title="Play English sound"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-primary" />
                        <span className="font-semibold text-[11px]">EN</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        onClick={copyToClipboard}
                        title={t.translate.copyTooltip}
                      >
                        {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    </div>
                  )}
                </div>
                
                {prediction ? (
                  <div className="bg-secondary/20 rounded-2xl p-5 min-h-[130px] flex flex-col items-center justify-center border border-border/70 relative overflow-hidden">
                    <div className="absolute top-2 right-2">
                      {prediction.category && (
                        <Badge variant="outline" className="text-[10px] uppercase font-mono tracking-wider bg-background/80">
                          {prediction.category.replace("_", " ")}
                        </Badge>
                      )}
                    </div>
                    {/* Main translated text: Khmer if in Khmer UI, English if in English UI */}
                    <p className="text-4xl md:text-5xl font-extrabold text-foreground text-center break-words w-full tracking-tight">
                      {language === "kh" ? (prediction.khmer_text || prediction.text) : prediction.text}
                    </p>
                    {/* Bilingual Subtitle */}
                    {(prediction.khmer_text || prediction.text) && (
                      <p className="text-sm font-medium text-muted-foreground mt-2 text-center">
                        {language === "kh" ? prediction.text : prediction.khmer_text}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="bg-secondary/20 rounded-xl p-6 min-h-[140px] flex flex-col items-center justify-center border border-border border-dashed text-muted-foreground">
                    <Loader2 className="h-8 w-8 mb-2 animate-pulse opacity-30" />
                    <p className="text-sm">{t.translate.waitingInput}</p>
                  </div>
                )}
              </div>

              {/* Confidence Metric & Model */}
              {prediction && (
                <div className="space-y-3 bg-secondary/30 p-4 rounded-xl border border-border/60">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{t.translate.confidence}</span>
                    <span className="font-semibold text-foreground">{(prediction.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <Progress value={prediction.confidence * 100} className="h-2 bg-secondary border border-border/60" />
                  
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground">{t.translate.model}</span>
                    <Badge variant="secondary" className="font-mono text-[11px] bg-background border border-border/60">
                      {prediction.model || "signmate-demo-v1"}
                    </Badge>
                  </div>
                </div>
              )}

              {/* Sentence Builder Component */}
              <div className="rounded-2xl border border-border/70 bg-card p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground uppercase tracking-wider">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    <span>{t.translate.sentenceBuilder}</span>
                  </div>
                  {sentenceWords.length > 0 && (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-1.5 text-[11px] gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                        onClick={() => speakSentence("khmer")}
                        title="Speak Sentence in Khmer"
                      >
                        <Volume2 className="h-3 w-3 text-emerald-500" />
                        <span>ខ្មែរ</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-6 px-1.5 text-[11px] gap-1 border-border text-foreground hover:text-primary hover:border-primary/50"
                        onClick={() => speakSentence("english")}
                        title="Speak Sentence in English"
                      >
                        <Volume2 className="h-3 w-3 text-primary" />
                        <span>EN</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        onClick={clearSentence}
                        title={t.translate.clearSentence}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>

                {sentenceWords.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 p-2.5 rounded-lg bg-secondary/40 border border-border min-h-[50px] items-center">
                    {sentenceWords.map((word, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="px-2.5 py-1 text-xs font-medium bg-background border border-border/80 hover:bg-primary/10 transition-colors"
                      >
                        {language === "kh" && word.khmer_text ? word.khmer_text : word.text}
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground/80 italic py-2">
                    {t.translate.emptySentence}
                  </p>
                )}
              </div>

              {/* Session History */}
              <div className="mt-auto border-t border-border pt-4">
                <h3 className="text-sm font-medium text-muted-foreground flex items-center mb-3">
                  <Clock className="h-4 w-4 mr-2" /> {t.translate.recentHistory}
                </h3>
                
                {history.length > 0 ? (
                  <div className="space-y-1.5 max-h-[160px] overflow-y-auto pr-1 custom-scrollbar">
                    {history.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-secondary/20 text-xs hover:bg-secondary/50 transition-colors"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-semibold text-foreground">
                            {language === "kh" && item.khmer_text ? item.khmer_text : item.text}
                          </span>
                          {item.khmer_text && language !== "kh" && (
                            <span className="text-muted-foreground font-light text-[11px]">({item.khmer_text})</span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                          {(item.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-3 italic">
                    {t.translate.noHistory}
                  </p>
                )}
              </div>
            </CardContent>
            
            <CardFooter className="border-t border-border bg-secondary/10 py-3 px-6 text-xs text-muted-foreground truncate">
              {t.translate.status}: {status}
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
