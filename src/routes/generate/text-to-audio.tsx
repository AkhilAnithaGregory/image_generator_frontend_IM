import React, { useState, useRef, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import useInitAuth from "@/lib/context/useInitAuth";
import { useAuthStore } from "@/lib/store/authStore";
import { useProjectStore } from "@/lib/store/useProjectStore";
import * as api from "@/lib/api";
import { ModelSelector } from "@/components/common/ModelSelector";
import { PromptEnhancer } from "@/components/common/PromptEnhancer";
import { DeepAnalysisToggle } from "@/components/common/DeepAnalysisToggle";
import { QaRepairReportModal, type QaReportPayload } from "@/components/common/QaRepairReportModal";
import { openBackendProject } from "@/lib/helper/openBackendProject";
import { toast } from "sonner";
import {
  LuMic,
  LuSparkles,
  LuPlay,
  LuPause,
  LuDownload,
  LuVolume2,
  LuVolumeX,
  LuLoader,
  LuAudioWaveform,
  LuTrash2,
} from "react-icons/lu";
import { PiTreeStructure } from "react-icons/pi";

export const Route = createFileRoute("/generate/text-to-audio")({
  component: TextToAudioPage,
});

type BackendProjectOption = { _id: string; name: string; type?: string; liveBranch?: string };

const VOICES = [
  { name: "Puck", description: "Enthusiastic and clear tone" },
  { name: "Charon", description: "Deep, calm and authoritative" },
  { name: "Kore", description: "Warm, gentle and friendly" },
  { name: "Fenrir", description: "Dynamic and expressive narrator" },
  { name: "Aoede", description: "Melodic, articulate and elegant" },
];

const LANGUAGES = [
  { code: "en-US", name: "English (US)" },
  { code: "en-GB", name: "English (UK)" },
  { code: "es-ES", name: "Spanish (Spain)" },
  { code: "fr-FR", name: "French" },
  { code: "de-DE", name: "German" },
  { code: "ja-JP", name: "Japanese" },
];

const STYLES = [
  "Natural Conversational",
  "Professional Broadcast",
  "Warm Storyteller",
  "Energetic Commercial",
  "Dramatic Narrative",
  "Calm Meditation",
];

function TextToAudioPage() {
  useInitAuth();
  const queryClient = useQueryClient();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;

  const { projects, currentProjectId, backendProjectId, setCurrentProject } =
    useProjectStore();

  const [text, setText] = useState("");
  const [modelName, setModelName] = useState("gemini-3.8-flash-tts");
  const [voice, setVoice] = useState("Puck");
  const [language, setLanguage] = useState("en-US");
  const [speechStyle, setSpeechStyle] = useState("Natural Conversational");
  const [speed, setSpeed] = useState<number>(1.0);

  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deepAnalysis, setDeepAnalysis] = useState(false);
  const [lastAudioQa, setLastAudioQa] = useState<QaReportPayload | null>(null);
  const [showQaModal, setShowQaModal] = useState(false);
  const navigate = useNavigate();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedTtsProjectId, setSelectedTtsProjectId] = useState<string>(() => {
    return localStorage.getItem("tts_selected_project_id") || "";
  });

  const rawProjectId = selectedTtsProjectId;

  const { data: allBackendProjects = [] } = useQuery<BackendProjectOption[]>({
    queryKey: ["projects"],
    queryFn: api.getProjects,
    enabled: isLoggedIn,
  });
  const backendProjects = allBackendProjects.filter((p) => p.type === "text-to-audio");

  useEffect(() => {
    if (!isLoggedIn || backendProjects.length === 0) return;
    const isValid = backendProjects.some((p) => p._id === selectedTtsProjectId);
    if (!selectedTtsProjectId || !isValid) {
      const firstId = backendProjects[0]._id;
      setSelectedTtsProjectId(firstId);
      localStorage.setItem("tts_selected_project_id", firstId);
    }
  }, [isLoggedIn, backendProjects, selectedTtsProjectId]);

  const handleProjectChange = (projectId: string) => {
    setSelectedTtsProjectId(projectId);
    if (projectId) {
      localStorage.setItem("tts_selected_project_id", projectId);
    } else {
      localStorage.removeItem("tts_selected_project_id");
    }
  };

  const { data: ttsAssetsData, refetch: refetchTtsHistory } = useQuery({
    queryKey: ["project-assets", rawProjectId],
    queryFn: () => api.getProjectAssets(rawProjectId),
    enabled: isLoggedIn && !!rawProjectId,
  });

  const speechHistory = ttsAssetsData?.tree?.textToAudio?.generatedAudio || [];

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
      audio.pause();
    };
  }, []);

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error("Please enter the text you want converted to speech");
      return;
    }

    try {
      setIsGenerating(true);
      toast.info("Synthesizing neural speech with Gemini TTS...");
      const res = await api.generateTTS({
        text,
        modelName,
        voice,
        language,
        speechStyle,
        speed,
        projectId: rawProjectId,
        deepAnalysis,
      });

      if (res.audioUrl) {
        setActiveAudioUrl(res.audioUrl);
        if (audioRef.current) {
          audioRef.current.src = res.audioUrl;
          audioRef.current.playbackRate = speed;
          audioRef.current.play();
          setIsPlaying(true);
        }
        if (res.deepAnalysis) {
          setLastAudioQa({
            qaStatus: res.qaStatus,
            qaApproved: res.qaApproved,
            repairAttempts: res.repairAttempts,
            recheckOutcome: res.recheckOutcome,
            summary: res.audioQa?.summary,
            similarity: res.audioQa?.transcriptComparison?.similarity,
            repairHistory: res.repairHistory || [],
            qaInspection: res.qaInspection || null,
          });
          if (res.qaApproved) {
            toast.success(
              res.repairAttempts > 0
                ? `Speech passed AI-assisted QA after ${res.repairAttempts} replacement(s)!`
                : "Speech passed AI-assisted QA!"
            );
          } else {
            toast.warning("Speech Deep Analysis flagged issues; output marked unapproved.");
          }
        } else {
          setLastAudioQa(null);
          toast.success("Speech synthesized successfully!");
        }
        const targetProjectId = rawProjectId || res.project?._id || "";
        if (!rawProjectId && res.project?._id) {
          handleProjectChange(res.project._id);
          queryClient.invalidateQueries({ queryKey: ["projects"] });
        }
        refetchTtsHistory();
        queryClient.invalidateQueries({ queryKey: ["project-assets", targetProjectId] });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate speech");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !activeAudioUrl) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!audioRef.current) return;
    const time = parseFloat(e.target.value);
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
    if (val === 0) setIsMuted(true);
    else setIsMuted(false);
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    if (isMuted) {
      audioRef.current.volume = volume || 0.8;
      setIsMuted(false);
    } else {
      audioRef.current.volume = 0;
      setIsMuted(true);
    }
  };

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins}:${remainingSecs < 10 ? "0" : ""}${remainingSecs}`;
  };

  const currentProjectName =
    backendProjects.find((p: any) => p._id === rawProjectId)?.name ||
    projects.find((p) => p.id === currentProjectId)?.name ||
    "Select Project";

  return (
    <DefaultLayout>
      <div className="flex flex-col lg:flex-row w-full h-full relative overflow-hidden bg-[#080b12] text-gray-200">
        {/* ================= LEFT PANEL: SETTINGS ================= */}
        <div className="w-full lg:w-[380px] border-r border-white/[0.06] flex flex-col h-full bg-[#080b12] shrink-0 select-none">
          <div className="px-5 pt-5 pb-3 border-b border-white/[0.06]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.08em] text-gray-300">
                Text to Speech
              </span>
              <span className="text-[10px] text-amber-400/80 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                Private Workspace
              </span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
            {/* Text Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-400">
                  Speech Script
                </label>
                <PromptEnhancer
                  prompt={text}
                  onEnhanced={(t) => setText(t)}
                  modality="text-to-audio"
                />
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter text to synthesize into high-fidelity speech..."
                rows={5}
                className="w-full p-3 bg-white/4 border border-white/8 rounded-xl text-white text-sm placeholder:text-gray-600 outline-none focus:border-amber-500/50 resize-none transition-colors leading-relaxed"
              />
              <div className="flex justify-between items-center text-[10px] text-gray-500 mt-1">
                <span>{text.split(/\s+/).filter(Boolean).length} words</span>
                <span>{text.length} chars</span>
              </div>
            </div>

            {/* Model Selector */}
            <ModelSelector
              category="text-to-audio"
              value={modelName}
              onChange={(id) => setModelName(id)}
            />

            {/* Voice Selection */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Neural Voice Persona
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {VOICES.map((v) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => setVoice(v.name)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                      voice === v.name
                        ? "bg-amber-500/15 border-amber-500/60 text-white shadow-sm"
                        : "bg-white/[0.02] border-white/5 text-gray-400 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div>
                      <span className="font-semibold block text-white">{v.name}</span>
                      <span className="text-[10px] text-gray-400 block">{v.description}</span>
                    </div>
                    {voice === v.name && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Language & Accent */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-amber-500/50 cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code} className="bg-[#0f1219]">
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Speech Style */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Speaking Style
              </label>
              <select
                value={speechStyle}
                onChange={(e) => setSpeechStyle(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-amber-500/50 cursor-pointer"
              >
                {STYLES.map((s) => (
                  <option key={s} value={s} className="bg-[#0f1219]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Speed slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">
                  Speed Rate
                </span>
                <span className="text-xs font-mono text-amber-400">{speed.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>

            <DeepAnalysisToggle
              checked={deepAnalysis}
              onChange={setDeepAnalysis}
              accentColor="amber"
              disabled={isGenerating}
            />
          </div>

          <div className="p-4 border-t border-white/[0.06] bg-[#0c0f18]/80">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !text.trim()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 transition-all cursor-pointer disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <LuLoader className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Voice...</span>
                </>
              ) : (
                <>
                  <LuSparkles className="w-4 h-4" />
                  <span>Generate Audio</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ================= CENTER PANEL: AUDIO PLAYER (NO HISTORY PANEL AS SPECIFIED) ================= */}
        <div className="flex-1 flex flex-col items-center justify-center relative p-6 lg:p-12 h-full overflow-hidden">
          {isGenerating && (
            <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center gap-4 text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                <LuAudioWaveform className="w-8 h-8 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Synthesizing Neural Speech</h3>
                <p className="text-xs text-gray-400 max-w-sm">
                  Computing voice inflections and phonemes with {modelName}...
                </p>
              </div>
            </div>
          )}

          {activeAudioUrl ? (
            <div className="w-full max-w-2xl p-8 rounded-3xl bg-[#0c0f18]/90 border border-white/10 shadow-2xl space-y-6 flex flex-col items-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-orange-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-xl">
                <LuMic size={36} />
              </div>

              <div className="text-center space-y-1 max-w-md">
                <h3 className="text-base font-bold text-white">Synthesized Audio Speech</h3>
                <p className="text-xs text-gray-400 line-clamp-2 italic">
                  &quot;{text.slice(0, 100)}...&quot;
                </p>
                <div className="flex items-center justify-center gap-2 pt-1 text-[11px] text-gray-500 flex-wrap">
                  <span className="px-2 py-0.5 rounded-full bg-white/5">{voice}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/5">{language}</span>
                  <span className="px-2 py-0.5 rounded-full bg-white/5">{speed}x</span>
                  {lastAudioQa && (
                    <button
                      type="button"
                      onClick={() => setShowQaModal(true)}
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] border cursor-pointer transition-opacity hover:opacity-90 ${
                        lastAudioQa.qaApproved
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-red-500/15 text-red-300 border-red-500/30"
                      }`}
                      title="Click to view QA & repair report"
                    >
                      {lastAudioQa.qaApproved ? "QA Passed" : "Unapproved (QA Failed)"}
                      {lastAudioQa.repairAttempts ? ` · ${lastAudioQa.repairAttempts} repair(s)` : ""}
                      {typeof lastAudioQa.similarity === "number"
                        ? ` · ${Math.round(lastAudioQa.similarity * 100)}% match`
                        : ""}
                      {" · View Report"}
                    </button>
                  )}
                </div>
              </div>

              {/* Waveform Graphic */}
              <div className="w-full flex items-center justify-center gap-1.5 h-16 px-6 bg-white/[0.02] rounded-2xl border border-white/5">
                {Array.from({ length: 36 }).map((_, i) => {
                  const h = isPlaying
                    ? Math.sin(i * 0.3 + currentTime * 6) * 16 + 22
                    : 10 + (i % 4) * 4;
                  return (
                    <div
                      key={i}
                      className="w-1.5 rounded-full bg-gradient-to-t from-amber-500 to-orange-500 transition-all duration-75"
                      style={{ height: `${Math.max(6, h)}px` }}
                    />
                  );
                })}
              </div>

              {/* Progress */}
              <div className="w-full space-y-1">
                <input
                  type="range"
                  min="0"
                  max={duration || 10}
                  step="0.05"
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(duration)}</span>
                </div>
              </div>

              {/* Playback Controls */}
              <div className="w-full flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="p-2 text-gray-400 hover:text-white cursor-pointer"
                  >
                    {isMuted ? <LuVolumeX size={18} /> : <LuVolume2 size={18} />}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-16 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>

                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-4 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-xl shadow-amber-500/25 transition-all transform active:scale-95 cursor-pointer"
                >
                  {isPlaying ? <LuPause size={24} /> : <LuPlay size={24} className="ml-0.5" />}
                </button>

                <a
                  href={activeAudioUrl}
                  download="synthesized-speech.wav"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white transition-colors cursor-pointer shadow-lg"
                >
                  <LuDownload size={14} />
                  <span>Download Audio</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 text-gray-500">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-gray-400 mb-3">
                <LuMic size={32} />
              </div>
              <h3 className="text-sm font-semibold text-gray-300">No Speech Synthesized</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                Enter your script on the left, choose a persona, and tap Generate Audio.
              </p>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANEL: PRIVATE SPEECH HISTORY ================= */}
        <div className="w-full lg:w-[290px] border-t lg:border-t-0 lg:border-l border-white/[0.06] flex flex-col h-full bg-[#080b12] shrink-0 select-none">
          <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
            <span className="text-xs font-semibold text-white uppercase tracking-[0.08em]">
              Speech History ({speechHistory.length})
            </span>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2.5 custom-scrollbar">
            {speechHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-center text-gray-500 p-4">
                <LuMic size={20} className="mb-2 opacity-40 text-gray-400" />
                <p className="text-xs font-medium text-gray-400">No Speech History</p>
                <p className="text-[11px] text-gray-600 mt-1">
                  Generated audio will appear here for playback or download.
                </p>
              </div>
            ) : (
              speechHistory.map((item: any) => {
                const isSelected = activeAudioUrl === item.mediaUrl;
                return (
                  <div
                    key={item.id || item._id}
                    onClick={() => {
                      setActiveAudioUrl(item.mediaUrl);
                      if (item.prompt) setText(item.prompt);
                      if (audioRef.current) {
                        audioRef.current.src = item.mediaUrl;
                        audioRef.current.play();
                        setIsPlaying(true);
                      }
                    }}
                    className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? "bg-amber-500/10 border-amber-500/40"
                        : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05]"
                    }`}
                  >
                    <p className="text-xs text-gray-200 line-clamp-2">
                      {item.prompt || item.title || "Synthesized Speech"}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-gray-500">
                      <span>{item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Saved"}</span>
                      <div className="flex items-center gap-2.5">
                        <a
                          href={item.mediaUrl}
                          download="synthesized-speech.wav"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-amber-400 hover:text-amber-300"
                        >
                          <LuDownload size={12} />
                          <span>Download</span>
                        </a>
                        <button
                          type="button"
                          onClick={async (e) => {
                            e.stopPropagation();
                            try {
                              await api.deleteProjectAsset(item.id || item._id);
                              if (activeAudioUrl === item.mediaUrl) setActiveAudioUrl(null);
                              toast.success("Speech deleted");
                              refetchTtsHistory();
                            } catch (err: any) {
                              toast.error(err.message || "Failed to delete speech");
                            }
                          }}
                          className="flex items-center gap-1 text-red-400 hover:text-red-300 cursor-pointer"
                          title="Delete speech"
                        >
                          <LuTrash2 size={12} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      <QaRepairReportModal
        open={showQaModal}
        onOpenChange={setShowQaModal}
        title="Speech Quality & Repair Report"
        report={lastAudioQa}
      />
    </DefaultLayout>
  );
}
