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
  LuSparkles,
  LuUpload,
  LuPlay,
  LuPause,
  LuDownload,
  LuTrash2,
  LuMaximize,
  LuVolume2,
  LuVolumeX,
  LuLoader,
  LuFilm,
  LuHistory,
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

export const Route = createFileRoute("/generate/video")({
  component: VideoGenerationPage,
});

type BackendProjectOption = { _id: string; name: string; type?: string; liveBranch?: string };

function VideoGenerationPage() {
  useInitAuth();
  const queryClient = useQueryClient();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;

  const { projects, currentProjectId, backendProjectId, setCurrentProject } =
    useProjectStore();

  const [prompt, setPrompt] = useState("");
  const [modelName, setModelName] = useState("gemini-omni-1.1-flash");
  const [mode, setMode] = useState<"text-to-video" | "image-to-video">("text-to-video");
  const [duration, setDuration] = useState<number>(4);
  const [aspectRatio, setAspectRatio] = useState<string>("16:9");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [referencePreview, setReferencePreview] = useState<string | null>(null);

  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [deepAnalysis, setDeepAnalysis] = useState(false);
  const [lastQaInfo, setLastQaInfo] = useState<QaReportPayload | null>(null);
  const [showQaModal, setShowQaModal] = useState(false);
  const [videoToDelete, setVideoToDelete] = useState<{ id: string; title: string } | null>(null);

  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedVideoProjectId, setSelectedVideoProjectId] = useState<string>(() => {
    return localStorage.getItem("video_selected_project_id") || "";
  });
  const [isFreshStart, setIsFreshStart] = useState(false);

  const rawProjectId = selectedVideoProjectId;

  // Fetch project list
  const { data: allBackendProjects = [] } = useQuery<BackendProjectOption[]>({
    queryKey: ["projects"],
    queryFn: api.getProjects,
    enabled: isLoggedIn,
  });
  const backendProjects = allBackendProjects.filter((p) => p.type === "video");

  useEffect(() => {
    if (!isLoggedIn || isFreshStart || backendProjects.length === 0) return;
    const isValid = backendProjects.some((p) => p._id === selectedVideoProjectId);
    if (!selectedVideoProjectId || !isValid) {
      const firstId = backendProjects[0]._id;
      setSelectedVideoProjectId(firstId);
      localStorage.setItem("video_selected_project_id", firstId);
    }
  }, [isLoggedIn, isFreshStart, backendProjects, selectedVideoProjectId]);

  // Query branches for this project to show in History sidebar
  const { data: branches = [] } = useQuery({
    queryKey: ["branches", rawProjectId],
    queryFn: () => api.getBranches(rawProjectId),
    enabled: !!rawProjectId,
  });

  const [currentBranchId, setCurrentBranchId] = useState<string>("");

  // Fetch video history
  const { data: historyData, refetch: refetchHistory } = useQuery({
    queryKey: ["video-history", rawProjectId],
    queryFn: () => api.getVideoHistory(rawProjectId),
    enabled: !!rawProjectId,
  });

  const videos = rawProjectId ? historyData?.videos || [] : [];

  const handleProjectChange = (projectId: string) => {
    setIsFreshStart(false);
    setSelectedVideoProjectId(projectId);
    if (projectId) {
      localStorage.setItem("video_selected_project_id", projectId);
    } else {
      localStorage.removeItem("video_selected_project_id");
    }
  };

  const handleNewProject = () => {
    setIsFreshStart(true);
    setSelectedVideoProjectId("");
    localStorage.removeItem("video_selected_project_id");
    setActiveVideoUrl(null);
    setLastQaInfo(null);
    setPrompt("");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setReferenceFile(file);
      setReferencePreview(URL.createObjectURL(file));
      setMode("image-to-video");
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please enter a video prompt");
      return;
    }

    try {
      setIsGenerating(true);
      const formData = new FormData();
      formData.append("prompt", prompt);
      formData.append("modelName", modelName);
      formData.append("mode", mode);
      formData.append("duration", duration.toString());
      formData.append("aspectRatio", aspectRatio);
      formData.append("deepAnalysis", String(deepAnalysis));
      if (negativePrompt) formData.append("negativePrompt", negativePrompt);
      if (rawProjectId) formData.append("projectId", rawProjectId);
      if (referenceFile && mode === "image-to-video") {
        formData.append("referenceImage", referenceFile);
      }

      toast.info("Generating video with Gemini Omni Interactions API. This may take 30-60 seconds...");
      const res = await api.generateVideo(formData);

      if (res.videoUrl) {
        setActiveVideoUrl(res.videoUrl);
        if (res.deepAnalysis) {
          setLastQaInfo({
            qaStatus: res.qaStatus,
            qaApproved: res.qaApproved,
            repairAttempts: res.repairAttempts,
            recheckOutcome: res.recheckOutcome,
            summary: res.qaSummary,
            repairHistory: res.repairHistory || [],
            qaInspection: res.qaInspection || null,
          });
          if (res.qaApproved) {
            toast.success(
              res.repairAttempts > 0
                ? `Video generated & passed AI-assisted QA after ${res.repairAttempts} replacement(s)!`
                : "Video generated & passed AI-assisted QA!"
            );
          } else {
            toast.warning("Video Deep Analysis did not pass QA; output marked unapproved.");
          }
        } else {
          setLastQaInfo(null);
          toast.success("Video generated successfully!");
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
      toast.error(err.message || "Failed to generate video");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const curr = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 1;
    setProgress((curr / dur) * 100);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const seekTo = (parseFloat(e.target.value) / 100) * (videoRef.current.duration || 1);
    videoRef.current.currentTime = seekTo;
    setProgress(parseFloat(e.target.value));
  };

  const toggleFullscreen = () => {
    if (!videoRef.current) return;
    if (videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteVideoAsset(id),
    onSuccess: () => {
      toast.success("Video deleted");
      refetchHistory();
      setVideoToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete video");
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
          {/* Header */}
          <ProjectSyncBar
            selectedProjectId={rawProjectId}
            projects={backendProjects}
            onSelectProject={handleProjectChange}
            onNewProject={handleNewProject}
            onOpenAssetTree={() => navigate({ to: "/version_tree" })}
            accentClass="text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20"
            getSnapshotState={() => ({
              videos,
              activeVideoUrl,
              prompt,
            })}
            onPulledState={(state) => {
              if (typeof state.activeVideoUrl === "string") setActiveVideoUrl(state.activeVideoUrl);
              if (typeof state.prompt === "string") setPrompt(state.prompt);
              refetchHistory();
            }}
          />

          {/* Settings Form */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
            {/* Prompt input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-400">
                  Video Prompt
                </label>
                <PromptEnhancer
                  prompt={prompt}
                  onEnhanced={(p) => setPrompt(p)}
                  modality="video"
                />
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="A cinematic drone shot through misty redwood forest at sunrise..."
                rows={3}
                className="w-full p-3 bg-white/4 border border-white/8 rounded-xl text-white text-sm placeholder:text-gray-600 outline-none focus:border-purple-500/50 resize-none transition-colors leading-relaxed"
              />
            </div>

            {/* Model Selector */}
            <ModelSelector
              category="video"
              value={modelName}
              onChange={(id) => setModelName(id)}
            />

            {/* Mode: Text vs Image to Video */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Generation Mode
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode("text-to-video")}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    mode === "text-to-video"
                      ? "bg-purple-600/20 border-purple-500 text-white"
                      : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                  }`}
                >
                  Text to Video
                </button>
                <button
                  type="button"
                  onClick={() => setMode("image-to-video")}
                  className={`py-2 px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    mode === "image-to-video"
                      ? "bg-purple-600/20 border-purple-500 text-white"
                      : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                  }`}
                >
                  Image to Video
                </button>
              </div>
            </div>

            {/* Reference image upload if image-to-video */}
            {mode === "image-to-video" && (
              <div className="space-y-2">
                <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 block">
                  Reference Starting Image
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full p-3 border border-dashed border-white/15 hover:border-purple-500/50 rounded-xl flex items-center justify-center gap-2 text-xs text-gray-400 hover:text-white transition-colors cursor-pointer bg-white/[0.02]"
                >
                  <LuUpload className="w-4 h-4 text-purple-400" />
                  <span>{referenceFile ? referenceFile.name : "Upload Starting Frame"}</span>
                </button>
                {referencePreview && (
                  <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10">
                    <img src={referencePreview} alt="Reference" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            )}

            {/* Duration */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Duration
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[4, 6, 8].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDuration(sec)}
                    className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      duration === sec
                        ? "bg-purple-600/20 border-purple-500 text-white shadow-sm"
                        : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                    }`}
                  >
                    {sec} Seconds
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Aspect Ratio
              </span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "16:9", val: "16:9" },
                  { label: "9:16", val: "9:16" },
                  { label: "1:1", val: "1:1" },
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setAspectRatio(item.val)}
                    className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      aspectRatio === item.val
                        ? "bg-purple-600/20 border-purple-500 text-white shadow-sm"
                        : "bg-white/4 border-white/5 text-gray-400 hover:bg-white/8"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Negative prompt */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Negative Prompt (Optional)
              </label>
              <input
                type="text"
                value={negativePrompt}
                onChange={(e) => setNegativePrompt(e.target.value)}
                placeholder="blurry, jitter, low resolution, watermark..."
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-purple-500/50"
              />
            </div>

            <DeepAnalysisToggle
              checked={deepAnalysis}
              onChange={setDeepAnalysis}
              accentColor="purple"
              disabled={isGenerating}
            />
          </div>

          {/* Generate Button Footer */}
          <div className="p-4 border-t border-white/[0.06] bg-[#0c0f18]/80">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-purple-600/20 transition-all cursor-pointer disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <LuLoader className="w-4 h-4 animate-spin" />
                  <span>Synthesizing Video...</span>
                </>
              ) : (
                <>
                  <LuSparkles className="w-4 h-4" />
                  <span>Generate Video</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ================= CENTER PANEL: VIDEO PLAYER ================= */}
        <div className="flex-1 flex flex-col items-center justify-center relative p-4 lg:p-8 h-full overflow-hidden">
          {isGenerating && (
            <div className="absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center gap-4 text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <LuFilm className="w-8 h-8 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Rendering Omni Video</h3>
                <p className="text-xs text-gray-400 max-w-sm">
                  Gemini Omni is computing temporal frames and motion vectors via the Interactions API...
                </p>
              </div>
            </div>
          )}

          {activeVideoUrl ? (
            <div className="w-full max-w-3xl flex flex-col items-center gap-4">
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-black/60 border border-white/10 shadow-2xl group">
                <video
                  ref={videoRef}
                  src={activeVideoUrl}
                  onTimeUpdate={handleTimeUpdate}
                  onEnded={() => setIsPlaying(false)}
                  className="w-full h-full object-contain"
                  playsInline
                />

                {/* Video controls overlay */}
                <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {/* Progress slider */}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={progress}
                    onChange={handleSeek}
                    className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-purple-500"
                  />

                  <div className="flex items-center justify-between text-xs text-white">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={togglePlay}
                        className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
                      >
                        {isPlaying ? <LuPause className="w-4 h-4" /> : <LuPlay className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
                      >
                        {isMuted ? <LuVolumeX className="w-4 h-4" /> : <LuVolume2 className="w-4 h-4" />}
                      </button>
                      <span className="text-[11px] font-mono text-gray-300">
                        {Math.floor((videoRef.current?.currentTime || 0) * 10) / 10}s / {duration}s
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={activeVideoUrl}
                        download="generated-video.mp4"
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs transition-colors cursor-pointer"
                      >
                        <LuDownload className="w-3.5 h-3.5" />
                        <span>Download MP4</span>
                      </a>
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="p-1.5 rounded-lg hover:bg-white/20 cursor-pointer"
                      >
                        <LuMaximize className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full flex items-center justify-between px-2 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400">
                    Model: <strong className="text-gray-200">{modelName}</strong> ({aspectRatio})
                  </span>
                  {lastQaInfo && (
                    <button
                      type="button"
                      onClick={() => setShowQaModal(true)}
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono border cursor-pointer transition-opacity hover:opacity-90 ${
                        lastQaInfo.qaApproved
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          : "bg-red-500/15 text-red-300 border-red-500/30"
                      }`}
                      title="Click to view QA & repair report"
                    >
                      {lastQaInfo.qaApproved ? "QA Passed" : "Unapproved (QA Failed)"}
                      {lastQaInfo.repairAttempts ? ` · ${lastQaInfo.repairAttempts} repair(s)` : ""}
                      {" · View Report"}
                    </button>
                  )}
                </div>
                <a
                  href={activeVideoUrl}
                  download="generated-video.mp4"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-medium transition-colors"
                >
                  <LuDownload className="w-3.5 h-3.5" />
                  <span>Download Original Quality</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 text-gray-500">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-gray-400 mb-3">
                <LuFilm size={32} />
              </div>
              <h3 className="text-sm font-semibold text-gray-300">No Video Generated</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                Enter your scene prompt on the left and tap Generate Video.
              </p>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANEL: VIDEO HISTORY ================= */}
        <div className="w-full lg:w-80 h-full border-l border-white/[0.08] bg-[#0c0f18]/90 flex flex-col shrink-0">
          <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <LuHistory className="text-purple-400" size={15} />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                History
              </h3>
              <span className="text-[10px] text-gray-500 font-mono">({videos.length})</span>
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
            {videos.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-xs">
                No previous video generations yet.
              </div>
            ) : (
              videos.map((vid: any) => (
                <div
                  key={vid._id}
                  onClick={() => setActiveVideoUrl(vid.mediaUrl)}
                  className={`p-2.5 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    activeVideoUrl === vid.mediaUrl
                      ? "bg-purple-600/15 border-purple-500 text-white shadow-md"
                      : "bg-white/[0.02] border-white/5 hover:bg-white/[0.06] text-gray-300"
                  }`}
                >
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-black/50">
                    <video src={vid.mediaUrl} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40">
                      <LuPlay className="w-6 h-6 text-white drop-shadow" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-medium line-clamp-2">{vid.title || vid.prompt}</p>
                    <div className="flex items-center justify-between mt-1 pt-1 border-t border-white/5 text-[10px] text-gray-500">
                      <span>{vid.model || "Gemini Omni"}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setVideoToDelete({ id: vid._id, title: vid.title });
                          }}
                          className="hover:text-red-400 p-0.5 cursor-pointer"
                        >
                          <LuTrash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Unified Project Asset Tree */}
        {/* Delete Confirmation */}
        {videoToDelete && (
          <AlertDialog open={!!videoToDelete} onOpenChange={() => setVideoToDelete(null)}>
            <AlertDialogContent className="bg-[#0e111a] border-white/10 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Video?</AlertDialogTitle>
                <AlertDialogDescription className="text-gray-400 text-xs">
                  Are you sure you want to remove &quot;{videoToDelete.title}&quot;?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-transparent hover:bg-white/5 text-gray-300 border-white/10">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate(videoToDelete.id)}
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
        title="Video Quality & Repair Report"
        report={lastQaInfo}
      />
    </DefaultLayout>
  );
}
