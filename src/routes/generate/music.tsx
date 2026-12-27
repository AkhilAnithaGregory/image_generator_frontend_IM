import React, { useState, useRef, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import useInitAuth from "@/lib/context/useInitAuth";
import { useAuthStore } from "@/lib/store/authStore";
import { useProjectStore } from "@/lib/store/useProjectStore";
import * as api from "@/lib/api";
import { ModelSelector } from "@/components/common/ModelSelector";
import { PromptEnhancer } from "@/components/common/PromptEnhancer";
import { DeepAnalysisToggle } from "@/components/common/DeepAnalysisToggle";
import { ProjectSyncBar } from "@/components/common/ProjectSyncBar";
import { QaRepairReportModal, type QaReportPayload } from "@/components/common/QaRepairReportModal";
import { openBackendProject } from "@/lib/helper/openBackendProject";
import { toast } from "sonner";
import {
  LuMusic,
  LuSparkles,
  LuPlay,
  LuPause,
  LuDownload,
  LuTrash2,
  LuVolume2,
  LuVolumeX,
  LuLoader,
  LuDisc,
  LuHistory,
  LuRadio,
} from "react-icons/lu";
import { PiTreeStructure } from "react-icons/pi";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/generate/music")({
  component: MusicGenerationPage,
});

type BackendProjectOption = { _id: string; name: string; type?: string; liveBranch?: string };

const GENRES = [
  "Electronic / Synthwave",
  "Cinematic Orchestral",
  "Lo-Fi Hip Hop",
  "Ambient Chillout",
  "Rock & Alternative",
  "Jazz & Blues",
  "Cyberpunk Industrial",
  "Classical Piano",
];

const MOODS = [
  "Uplifting & Inspiring",
  "Dark & Atmospheric",
  "Calm & Meditative",
  "High Energy & Driving",
  "Melancholic & Emotional",
  "Futuristic & Cybernetic",
];

function MusicGenerationPage() {
  useInitAuth();
  const queryClient = useQueryClient();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;

  const { projects, currentProjectId, backendProjectId, setCurrentProject } =
    useProjectStore();

  const [prompt, setPrompt] = useState("");
  const [modelName, setModelName] = useState("lyria-3.5");
  const [genre, setGenre] = useState("Electronic / Synthwave");
  const [mood, setMood] = useState("Uplifting & Inspiring");
  const [duration, setDuration] = useState<number>(30);
  const [instruments, setInstruments] = useState("Analog Synthesizers, 808 Drums, Bassline");
  const [vocalOption, setVocalOption] = useState<"instrumental" | "vocal">("instrumental");
  const [lyrics, setLyrics] = useState("");

  const [activeTrackUrl, setActiveTrackUrl] = useState<string | null>(null);
  const [activeTitle, setActiveTitle] = useState("New Composition");
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [totalDuration, setTotalDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deepAnalysis, setDeepAnalysis] = useState(false);
  const [lastAudioQa, setLastAudioQa] = useState<QaReportPayload | null>(null);
  const [showQaModal, setShowQaModal] = useState(false);
  const [trackToDelete, setTrackToDelete] = useState<{ id: string; title: string } | null>(null);

  const navigate = useNavigate();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [selectedMusicProjectId, setSelectedMusicProjectId] = useState<string>(() => {
    return localStorage.getItem("music_selected_project_id") || "";
  });
  const [isFreshStart, setIsFreshStart] = useState(false);

  const rawProjectId = selectedMusicProjectId;

  const { data: allBackendProjects = [] } = useQuery<BackendProjectOption[]>({
    queryKey: ["projects"],
    queryFn: api.getProjects,
    enabled: isLoggedIn,
  });
  const backendProjects = allBackendProjects.filter((p) => p.type === "music");

  useEffect(() => {
    if (!isLoggedIn || isFreshStart || backendProjects.length === 0) return;
    const isValid = backendProjects.some((p) => p._id === selectedMusicProjectId);
    if (!selectedMusicProjectId || !isValid) {
      const firstId = backendProjects[0]._id;
      setSelectedMusicProjectId(firstId);
      localStorage.setItem("music_selected_project_id", firstId);
    }
  }, [isLoggedIn, isFreshStart, backendProjects, selectedMusicProjectId]);

  const { data: branches = [] } = useQuery({
    queryKey: ["branches", rawProjectId],
    queryFn: () => api.getBranches(rawProjectId),
    enabled: !!rawProjectId,
  });

  const [currentBranchId, setCurrentBranchId] = useState<string>("");

  const { data: historyData, refetch: refetchHistory } = useQuery({
    queryKey: ["music-history", rawProjectId],
    queryFn: () => api.getMusicHistory(rawProjectId),
    enabled: !!rawProjectId,
  });

  const tracks = rawProjectId ? historyData?.tracks || [] : [];

  const handleProjectChange = (projectId: string) => {
    setIsFreshStart(false);
    setSelectedMusicProjectId(projectId);
    if (projectId) {
      localStorage.setItem("music_selected_project_id", projectId);
    } else {
      localStorage.removeItem("music_selected_project_id");
    }
  };

  const handleNewProject = () => {
    setIsFreshStart(true);
    setSelectedMusicProjectId("");
    localStorage.removeItem("music_selected_project_id");
    setActiveTrackUrl(null);
    setActiveTitle("");
    setLastAudioQa(null);
    setPrompt("");
  };

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setTotalDuration(audio.duration || duration);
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
  }, [duration]);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a music prompt description");
      return;
    }

    try {
      setIsGenerating(true);
      toast.info("Composing music with Lyria 3.5... This takes 15-30 seconds.");
      const res = await api.generateMusic({
        prompt,
        modelName,
        genre,
        mood,
        duration,
        instruments,
        vocalOption,
        lyrics: vocalOption === "vocal" ? lyrics : undefined,
        projectId: rawProjectId,
        deepAnalysis,
      });

      if (res.audioUrl) {
        setActiveTrackUrl(res.audioUrl);
        setActiveTitle(res.title || `${genre} - ${mood}`);
        if (audioRef.current) {
          audioRef.current.src = res.audioUrl;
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
            repairHistory: res.repairHistory || [],
            qaInspection: res.qaInspection || null,
          });
          if (res.qaApproved) {
            toast.success(
              res.repairAttempts > 0
                ? `Music passed AI-assisted QA after ${res.repairAttempts} replacement(s)!`
                : "Music passed AI-assisted QA!"
            );
          } else {
            toast.warning("Music Deep Analysis flagged issues; output marked unapproved.");
          }
        } else {
          setLastAudioQa(null);
          toast.success("Lyria generated music track successfully!");
        }
        const targetProjectId = rawProjectId || res.project?._id || "";
        if (!rawProjectId && res.project?._id) {
          handleProjectChange(res.project._id);
          queryClient.invalidateQueries({ queryKey: ["projects"] });
        }
        refetchHistory();
        queryClient.invalidateQueries({ queryKey: ["project-assets", targetProjectId] });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to generate music");
    } finally {
      setIsGenerating(false);
    }
  };

  const playTrack = (trackUrl: string, title: string) => {
    setActiveTrackUrl(trackUrl);
    setActiveTitle(title);
    if (audioRef.current) {
      audioRef.current.src = trackUrl;
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const togglePlay = () => {
    if (!audioRef.current || !activeTrackUrl) return;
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

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteMusicAsset(id),
    onSuccess: () => {
      toast.success("Track deleted");
      refetchHistory();
      setTrackToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete track");
    },
  });

  const currentProjectName =
    backendProjects.find((p: any) => p._id === rawProjectId)?.name ||
    projects.find((p) => p.id === currentProjectId)?.name ||
    "Select Project";

  return (
    <DefaultLayout>
      <div className="flex flex-col lg:flex-row w-full h-full relative overflow-hidden bg-[#080b12] text-gray-200">
        {/* ================= LEFT PANEL: SETTINGS ================= */}
        <div className="w-full lg:w-[340px] border-r border-white/[0.06] flex flex-col h-full bg-[#080b12] shrink-0 select-none">
          <ProjectSyncBar
            selectedProjectId={rawProjectId}
            projects={backendProjects}
            onSelectProject={handleProjectChange}
            onNewProject={handleNewProject}
            onOpenAssetTree={() => navigate({ to: "/version_tree" })}
            accentClass="text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 border-pink-500/20"
            getSnapshotState={() => ({
              tracks,
              activeTrackUrl,
              activeTitle,
              prompt,
            })}
            onPulledState={(state) => {
              if (typeof state.activeTrackUrl === "string") setActiveTrackUrl(state.activeTrackUrl);
              if (typeof state.activeTitle === "string") setActiveTitle(state.activeTitle);
              if (typeof state.prompt === "string") setPrompt(state.prompt);
              refetchHistory();
            }}
          />

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
            {/* Prompt */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-400">
                  Music Description
                </label>
                <PromptEnhancer
                  prompt={prompt}
                  onEnhanced={(p) => setPrompt(p)}
                  modality="music"
                />
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="High energy synthwave anthem with punchy drum machine, driving baseline and neon chords..."
                rows={3}
                className="w-full p-3 bg-white/4 border border-white/8 rounded-xl text-white text-sm placeholder:text-gray-600 outline-none focus:border-pink-500/50 resize-none transition-colors leading-relaxed"
              />
            </div>

            {/* Model Selector */}
            <ModelSelector
              category="music"
              value={modelName}
              onChange={(id) => setModelName(id)}
            />

            {/* Genre */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Musical Genre
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-pink-500/50 cursor-pointer"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g} className="bg-[#0f1219]">
                    {g}
                  </option>
                ))}
              </select>
            </div>

            {/* Mood */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Mood & Emotion
              </label>
              <select
                value={mood}
                onChange={(e) => setMood(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-pink-500/50 cursor-pointer"
              >
                {MOODS.map((m) => (
                  <option key={m} value={m} className="bg-[#0f1219]">
                    {m}
                  </option>
                ))}
              </select>
            </div>

            {/* Vocal vs Instrumental */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Arrangement Type
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVocalOption("instrumental")}
                  className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    vocalOption === "instrumental"
                      ? "bg-pink-600/20 border-pink-500 text-white"
                      : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                  }`}
                >
                  Instrumental
                </button>
                <button
                  type="button"
                  onClick={() => setVocalOption("vocal")}
                  className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    vocalOption === "vocal"
                      ? "bg-pink-600/20 border-pink-500 text-white"
                      : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                  }`}
                >
                  With Vocals
                </button>
              </div>
            </div>

            {/* Lyrics input if vocal */}
            {vocalOption === "vocal" && (
              <div>
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                  Custom Lyrics (Optional)
                </label>
                <textarea
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                  placeholder="Enter verses or chorus lyrics..."
                  rows={2}
                  className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-pink-500/50 resize-none"
                />
              </div>
            )}

            {/* Instruments */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Featured Instruments
              </label>
              <input
                type="text"
                value={instruments}
                onChange={(e) => setInstruments(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-pink-500/50"
              />
            </div>

            {/* Duration */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Target Duration
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                {[15, 30, 45, 60].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDuration(sec)}
                    className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      duration === sec
                        ? "bg-pink-600/20 border-pink-500 text-white shadow-sm"
                        : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <DeepAnalysisToggle
              checked={deepAnalysis}
              onChange={setDeepAnalysis}
              accentColor="pink"
              disabled={isGenerating}
            />
          </div>

          <div className="p-4 border-t border-white/[0.06] bg-[#0c0f18]/80">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-pink-600/20 transition-all cursor-pointer disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <LuLoader className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Track...</span>
                </>
              ) : (
                <>
                  <LuSparkles className="w-4 h-4" />
                  <span>Generate Music</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ================= CENTER PANEL: PLAYER & WAVEFORM ================= */}
        <div className="flex-1 flex flex-col items-center justify-center relative p-4 lg:p-8 h-full overflow-hidden">
          {isGenerating && (
            <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center gap-4 text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-pink-500/10 border border-pink-500/30 flex items-center justify-center text-pink-400">
                <LuDisc className="w-8 h-8 animate-spin" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Synthesizing Lyria Arrangement</h3>
                <p className="text-xs text-gray-400 max-w-sm">
                  Orchestrating rhythm, harmony, and acoustic layers through Google Lyria neural audio model...
                </p>
              </div>
            </div>
          )}

          {activeTrackUrl ? (
            <div className="w-full max-w-xl p-8 rounded-3xl bg-[#0c0f18]/90 border border-white/10 shadow-2xl space-y-6 flex flex-col items-center">
              {/* Disc animation */}
              <div className="relative w-36 h-36 rounded-full bg-gradient-to-tr from-pink-600 to-purple-800 p-1 shadow-2xl flex items-center justify-center">
                <div
                  className={`w-full h-full rounded-full bg-[#080b12] border-4 border-white/10 flex items-center justify-center ${
                    isPlaying ? "animate-spin" : ""
                  }`}
                  style={{ animationDuration: "6s" }}
                >
                  <div className="w-10 h-10 rounded-full bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400">
                    <LuRadio className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Title & metadata */}
              <div className="text-center space-y-1">
                <h3 className="text-lg font-bold text-white">{activeTitle}</h3>
                <p className="text-xs text-gray-400">Generated with {modelName}</p>
                {lastAudioQa && (
                  <button
                    type="button"
                    onClick={() => setShowQaModal(true)}
                    className={`inline-block mt-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] border cursor-pointer transition-opacity hover:opacity-90 ${
                      lastAudioQa.qaApproved
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                        : "bg-red-500/15 text-red-300 border-red-500/30"
                    }`}
                    title="Click to view QA & repair report"
                  >
                    {lastAudioQa.qaApproved ? "QA Passed" : "Unapproved (QA Failed)"}
                    {lastAudioQa.repairAttempts ? ` · ${lastAudioQa.repairAttempts} repair(s)` : ""}
                    {" · View Report"}
                  </button>
                )}
              </div>

              {/* Animated waveform visual bars */}
              <div className="w-full flex items-center justify-center gap-1.5 h-14 px-4 bg-white/[0.02] rounded-2xl border border-white/5">
                {Array.from({ length: 28 }).map((_, i) => {
                  const barHeight = isPlaying
                    ? Math.sin(i * 0.4 + currentTime * 4) * 18 + 24
                    : 10 + (i % 5) * 3;
                  return (
                    <div
                      key={i}
                      className="w-1.5 rounded-full bg-gradient-to-t from-pink-500 to-purple-500 transition-all duration-75"
                      style={{ height: `${Math.max(6, barHeight)}px` }}
                    />
                  );
                })}
              </div>

              {/* Timeline Seek */}
              <div className="w-full space-y-1">
                <input
                  type="range"
                  min="0"
                  max={totalDuration || duration || 30}
                  step="0.1"
                  value={currentTime}
                  onChange={handleSeek}
                  className="w-full h-1.5 bg-white/15 rounded-lg appearance-none cursor-pointer accent-pink-500"
                />
                <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(totalDuration || duration)}</span>
                </div>
              </div>

              {/* Controls */}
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
                    className="w-16 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500"
                  />
                </div>

                {/* Big play button */}
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-4 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white shadow-xl shadow-pink-500/25 transition-all transform active:scale-95 cursor-pointer"
                >
                  {isPlaying ? <LuPause size={24} /> : <LuPlay size={24} className="ml-0.5" />}
                </button>

                {/* Download */}
                <a
                  href={activeTrackUrl}
                  download="generated-music.mp3"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  <LuDownload size={14} />
                  <span>Download</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 text-gray-500">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-gray-400 mb-3">
                <LuMusic size={32} />
              </div>
              <h3 className="text-sm font-semibold text-gray-300">No Music Generated</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                Select your genre, instruments, and prompt on the left to synthesize music.
              </p>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANEL: HISTORY ================= */}
        <div className="w-full lg:w-80 h-full border-l border-white/[0.08] bg-[#0c0f18]/90 flex flex-col shrink-0">
          <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <LuHistory className="text-pink-400" size={15} />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                History
              </h3>
              <span className="text-[10px] text-gray-500 font-mono">({tracks.length})</span>
            </div>

            {branches.length > 0 && (
              <select
                value={currentBranchId || branches[0]?._id || ""}
                onChange={(e) => setCurrentBranchId(e.target.value)}
                className="text-xs bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-gray-300 outline-none hover:border-white/20 transition-colors cursor-pointer"
              >
                {branches.map((b: any) => (
                  <option key={b._id} value={b._id} className="bg-[#0f131d]">
                    {b.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {tracks.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-xs">
                No saved music tracks yet.
              </div>
            ) : (
              tracks.map((tr: any) => (
                <div
                  key={tr._id}
                  onClick={() => playTrack(tr.mediaUrl, tr.title)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                    activeTrackUrl === tr.mediaUrl
                      ? "bg-pink-600/15 border-pink-500 text-white shadow-md"
                      : "bg-white/[0.02] border-white/5 hover:bg-white/[0.06] text-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-xs truncate max-w-[180px]">
                      {tr.title}
                    </span>
                    <LuDisc className={`w-4 h-4 text-pink-400 ${activeTrackUrl === tr.mediaUrl && isPlaying ? "animate-spin" : ""}`} />
                  </div>
                  <p className="text-[11px] text-gray-400 line-clamp-1">{tr.prompt}</p>
                  <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[10px] text-gray-500">
                    <span>{tr.model || "Lyria 3.5"}</span>
                    <div className="flex items-center gap-2">
                      <a
                        href={tr.mediaUrl}
                        download="track.mp3"
                        onClick={(e) => e.stopPropagation()}
                        className="hover:text-white"
                      >
                        <LuDownload className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTrackToDelete({ id: tr._id, title: tr.title });
                        }}
                        className="hover:text-red-400 cursor-pointer"
                      >
                        <LuTrash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Unified Project Asset Tree */}
        {/* Delete Confirmation */}
        {trackToDelete && (
          <AlertDialog open={!!trackToDelete} onOpenChange={() => setTrackToDelete(null)}>
            <AlertDialogContent className="bg-[#0e111a] border-white/10 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Track?</AlertDialogTitle>
                <AlertDialogDescription className="text-gray-400 text-xs">
                  Are you sure you want to remove &quot;{trackToDelete.title}&quot;?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-transparent hover:bg-white/5 text-gray-300 border-white/10">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate(trackToDelete.id)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
      <QaRepairReportModal
        open={showQaModal}
        onOpenChange={setShowQaModal}
        title="Music Quality & Repair Report"
        report={lastAudioQa}
      />
    </DefaultLayout>
  );
}
