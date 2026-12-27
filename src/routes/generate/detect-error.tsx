import React, { useState, useRef, useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import useInitAuth from "@/lib/context/useInitAuth";
import { useAuthStore } from "@/lib/store/authStore";
import { useProjectStore } from "@/lib/store/useProjectStore";
import * as api from "@/lib/api";
import { PromptEnhancer } from "@/components/common/PromptEnhancer";
import { ProjectSyncBar } from "@/components/common/ProjectSyncBar";
import { openBackendProject } from "@/lib/helper/openBackendProject";
import { toast } from "sonner";
import {
  LuShieldAlert,
  LuShieldCheck,
  LuCamera,
  LuVideo,
  LuUpload,
  LuTrash2,
  LuCircleCheck,
  LuTriangleAlert,
  LuOctagonAlert,
  LuLoader,
  LuPrinter,
  LuEye,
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

export const Route = createFileRoute("/generate/detect-error")({
  component: DetectErrorPage,
});

type BackendProjectOption = { _id: string; name: string; type?: string; liveBranch?: string };

interface DefectItem {
  category: string;
  description: string;
  severity: "low" | "medium" | "high" | "critical";
  confidence: number;
  boundingBox?: { x: number; y: number; width: number; height: number } | null;
  timestamp?: number | null;
  recommendation?: string;
}

interface DefectReportData {
  _id: string;
  title: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  prompt?: string;
  summary: string;
  inspectionStatus: "PASS" | "WARNING" | "DEFECT_DETECTED" | "FAIL";
  defectCount: number;
  defectCategories: string[];
  defects: DefectItem[];
  recommendations: string[];
  finalAssessment: string;
  source?: "manual" | "deep_analysis";
  deepAnalysis?: boolean;
  qaApproved?: boolean | null;
  imageId?: string | null;
  assetId?: string | null;
  version?: number | null;
  repairAttempts?: number;
  recheckOutcome?: string | null;
  promptCompliance?: { compliant?: boolean; score?: number; notes?: string } | null;
  referenceImageUrls?: string[];
  inspectionMethod?: "gemini_baseline" | "hybrid";
  geminiBaseline?: {
    passed?: boolean;
    inspectionStatus?: string;
    defectCount?: number;
    summary?: string;
  } | null;
  dinov2Comparison?: {
    available?: boolean;
    modelId?: string;
    regionMode?: string;
    similarityScore?: number | null;
    reason?: string | null;
    limitations?: string[];
  } | null;
  hybridResult?: {
    passed?: boolean;
    hasDefect?: boolean;
    status?: string;
    requiresReview?: boolean;
    agreement?: string;
    dinov2Similarity?: number | null;
    reasons?: string[];
  } | null;
  metadata?: { boundingBoxFormat?: string };
  createdAt: string;
}

function DefectCrop({
  mediaUrl,
  mediaType,
  boundingBox,
  timestamp,
  coordinateFormat,
}: {
  mediaUrl: string;
  mediaType: "image" | "video";
  boundingBox: DefectItem["boundingBox"];
  timestamp?: number | null;
  coordinateFormat?: string;
}) {
  if (!boundingBox) {
    return (
      <p className="text-[11px] text-gray-500">
        No location data was returned for this finding.
      </p>
    );
  }

  const isPercent =
    coordinateFormat === "percent" ||
    (boundingBox.x <= 100 && boundingBox.width <= 100);

  const leftPct = isPercent ? boundingBox.x : 0;
  const topPct = isPercent ? boundingBox.y : 0;
  const widthPct = isPercent ? Math.max(1, boundingBox.width) : 100;
  const heightPct = isPercent ? Math.max(1, boundingBox.height) : 100;

  return (
    <figure className="space-y-1.5 print:break-inside-avoid">
      <figcaption className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center justify-between">
        <span>Defect Visual Crop · {isPercent ? `(${Math.round(leftPct)}%, ${Math.round(topPct)}%)` : "Location"}</span>
        {mediaType === "video" && (
          <span className="font-mono text-gray-500">Frame: {timestamp || 0}s</span>
        )}
      </figcaption>

      <div className="relative inline-block rounded-xl overflow-hidden border-2 border-red-500/60 bg-black/60 shadow-lg">
        {mediaType === "video" ? (
          <video
            src={mediaUrl}
            muted
            playsInline
            className="block max-w-[240px] max-h-[180px] w-auto h-auto object-contain"
          />
        ) : (
          <div className="relative inline-block">
            <img
              src={mediaUrl}
              alt="Defect area"
              className="block max-w-[240px] max-h-[200px] w-auto h-auto"
            />
            {isPercent && (
              <div
                className="absolute border-2 border-dashed border-red-500 bg-red-500/20 pointer-events-none rounded"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                }}
              />
            )}
          </div>
        )}
      </div>
    </figure>
  );
}

function DetectErrorPage() {
  useInitAuth();
  const queryClient = useQueryClient();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;

  const { projects, currentProjectId, backendProjectId, setCurrentProject } =
    useProjectStore();

  const [prompt, setPrompt] = useState(
    "Detect scratches, cracks, damages, missing components, duplicate artifacts, or visual inconsistencies."
  );
  const [modelName, setModelName] = useState("gemini-3.8-flash");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [referenceFile, setReferenceFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
  const referenceInputRef = useRef<HTMLInputElement>(null);

  // Camera capture states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isRecordingVideo, setIsRecordingVideo] = useState(false);
  const videoStreamRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const [activeReport, setActiveReport] = useState<DefectReportData | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [reportToDelete, setReportToDelete] = useState<{ id: string; title: string } | null>(null);
  const navigate = useNavigate();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedInspectProjectId, setSelectedInspectProjectId] = useState<string>(() => {
    return localStorage.getItem("detect_error_selected_project_id") || "";
  });
  const [isFreshStart, setIsFreshStart] = useState(false);

  const rawProjectId = selectedInspectProjectId;

  const { data: allBackendProjects = [] } = useQuery<BackendProjectOption[]>({
    queryKey: ["projects"],
    queryFn: api.getProjects,
    enabled: isLoggedIn,
  });
  const backendProjects = allBackendProjects.filter((p) => p.type === "detect-error");

  useEffect(() => {
    if (!isLoggedIn || isFreshStart || backendProjects.length === 0) return;
    const isValid = backendProjects.some((p) => p._id === selectedInspectProjectId);
    if (!selectedInspectProjectId || !isValid) {
      const firstId = backendProjects[0]._id;
      setSelectedInspectProjectId(firstId);
      localStorage.setItem("detect_error_selected_project_id", firstId);
    }
  }, [isLoggedIn, isFreshStart, backendProjects, selectedInspectProjectId]);

  const { data: reportsData, refetch: refetchReports } = useQuery({
    queryKey: ["inspection-reports", rawProjectId],
    queryFn: () => api.getInspectionReports(rawProjectId),
    enabled: !!rawProjectId,
  });

  const reports: DefectReportData[] = rawProjectId ? reportsData?.reports || [] : [];

  const handleProjectChange = (projectId: string) => {
    setIsFreshStart(false);
    setSelectedInspectProjectId(projectId);
    if (projectId) {
      localStorage.setItem("detect_error_selected_project_id", projectId);
    } else {
      localStorage.removeItem("detect_error_selected_project_id");
    }
  };

  const handleNewProject = () => {
    setIsFreshStart(true);
    setSelectedInspectProjectId("");
    localStorage.removeItem("detect_error_selected_project_id");
    setActiveReport(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    setReferenceFile(null);
    setReferencePreviewUrl(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      stopCamera();
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setMediaType(file.type.startsWith("video/") ? "video" : "image");
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: false,
      });
      setIsCameraActive(true);
      if (videoStreamRef.current) {
        videoStreamRef.current.srcObject = stream;
        videoStreamRef.current.play();
      }
    } catch (err: any) {
      toast.error("Could not access camera: " + err.message);
    }
  };

  const stopCamera = () => {
    if (videoStreamRef.current?.srcObject) {
      const stream = videoStreamRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoStreamRef.current.srcObject = null;
    }
    setIsCameraActive(false);
    setIsRecordingVideo(false);
  };

  const capturePhoto = () => {
    if (!videoStreamRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoStreamRef.current.videoWidth || 640;
    canvas.height = videoStreamRef.current.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(videoStreamRef.current, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], `camera-capture-${Date.now()}.png`, {
            type: "image/png",
          });
          setSelectedFile(file);
          setPreviewUrl(URL.createObjectURL(file));
          setMediaType("image");
          stopCamera();
          toast.success("Snapshot captured!");
        }
      }, "image/png");
    }
  };

  const toggleVideoRecording = () => {
    if (!isRecordingVideo) {
      if (!videoStreamRef.current?.srcObject) return;
      recordedChunksRef.current = [];
      const stream = videoStreamRef.current.srcObject as MediaStream;
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const file = new File([blob], `camera-recording-${Date.now()}.webm`, {
          type: "video/webm",
        });
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setMediaType("video");
        stopCamera();
        toast.success("Video clip recorded!");
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecordingVideo(true);
      toast.info("Recording video clip... Click again to stop.");
    } else {
      mediaRecorderRef.current?.stop();
      setIsRecordingVideo(false);
    }
  };

  const handleInspect = async () => {
    if (!selectedFile) {
      toast.error("Please upload media or capture a snapshot to inspect");
      return;
    }

    try {
      setIsInspecting(true);
      toast.info("Analyzing with Gemini 3.8 Flash multimodal vision...");
      const formData = new FormData();
      formData.append("media", selectedFile);
      if (referenceFile && mediaType === "image") {
        formData.append("referenceMedia", referenceFile);
      }
      formData.append("prompt", prompt);
      formData.append("modelName", modelName);
      if (rawProjectId) formData.append("projectId", rawProjectId);

      const res = await api.analyzeDefects(formData);

      if (res.report) {
        setActiveReport(res.report);
        if (res.report.inspectionStatus === "PASS") {
          toast.success("Inspection passed: no defects detected.");
        } else if (res.report.inspectionStatus === "WARNING") {
          toast.warning("Inspection finished: potential warning(s) found.");
        } else {
          toast.warning(
            `Inspection finished: ${res.report.defectCount || 0} defect(s) detected.`
          );
        }
        const targetProjectId = rawProjectId || res.project?._id || "";
        if (!rawProjectId && res.project?._id) {
          handleProjectChange(res.project._id);
          queryClient.invalidateQueries({ queryKey: ["projects"] });
        }
        refetchReports();
        queryClient.invalidateQueries({ queryKey: ["project-assets", targetProjectId] });
      }
    } catch (err: any) {
      toast.error(err.message || "Defect analysis failed");
    } finally {
      setIsInspecting(false);
    }
  };

  const handleDownloadReport = () => {
    window.print();
  };

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteInspectionReport(id),
    onSuccess: () => {
      toast.success("Inspection report deleted");
      if (activeReport?._id === reportToDelete?.id) setActiveReport(null);
      refetchReports();
      setReportToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete report");
    },
  });

  const currentProjectName =
    backendProjects.find((p: any) => p._id === rawProjectId)?.name ||
    projects.find((p) => p.id === currentProjectId)?.name ||
    "Select Project";

  return (
    <DefaultLayout>
      <style>{`
        @page { margin: 14mm; }
        @media print {
          html, body, #root, #root > div {
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            background: #fff !important;
          }
          body * { visibility: hidden !important; }
          .print-hide { display: none !important; }
          .inspection-print, .inspection-print * { visibility: visible !important; }
          .inspection-print {
            position: static !important;
            width: 100% !important;
            height: auto !important;
            overflow: visible !important;
            padding: 0 !important;
            background: #fff !important;
            color: #111 !important;
          }
          .inspection-print .report-card {
            break-inside: auto;
            margin: 0 0 12px !important;
            padding: 16px !important;
            color: #111 !important;
            background: #fff !important;
            border: 1px solid #bbb !important;
            box-shadow: none !important;
          }
          .inspection-print .report-card * {
            color: #111 !important;
            background-color: transparent !important;
            box-shadow: none !important;
          }
          .inspection-print img, .inspection-print video {
            max-height: 360px !important;
            object-fit: contain !important;
          }
        }
      `}</style>
      <div className="flex flex-col lg:flex-row w-full h-full relative overflow-hidden bg-[#080b12] text-gray-200">
        {/* ================= LEFT PANEL: INSPECTION INPUT ================= */}
        <div className="print-hide w-full lg:w-[360px] border-r border-white/[0.06] flex flex-col h-full bg-[#080b12] shrink-0 select-none">
          <ProjectSyncBar
            selectedProjectId={rawProjectId}
            projects={backendProjects}
            onSelectProject={handleProjectChange}
            onNewProject={handleNewProject}
            onOpenAssetTree={() => navigate({ to: "/version_tree" })}
            accentClass="text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/20"
            getSnapshotState={() => ({
              reports,
              activeReport,
              prompt,
            })}
            onPulledState={(state) => {
              if (state.activeReport) setActiveReport(state.activeReport as DefectReportData);
              refetchReports();
            }}
            extraAction={
              rawProjectId ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate({
                      to: "/project/$projectId",
                      params: { projectId: rawProjectId },
                    })
                  }
                  className="text-[10px] text-gray-400 hover:text-white cursor-pointer"
                >
                  Branches
                </button>
              ) : null
            }
          />

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 custom-scrollbar">
            {/* Media Source Buttons */}
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-2 block">
                Capture or Upload Media
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  <LuUpload className="w-4 h-4 text-emerald-400" />
                  <span>Upload Media</span>
                </button>

                {!isCameraActive ? (
                  <button
                    type="button"
                    onClick={startCamera}
                    className="p-3 bg-emerald-600/15 hover:bg-emerald-600/25 border border-emerald-500/30 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-emerald-300 transition-colors cursor-pointer"
                  >
                    <LuCamera className="w-4 h-4" />
                    <span>Live Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="p-3 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 rounded-xl flex items-center justify-center gap-2 text-xs font-medium text-red-300 transition-colors cursor-pointer"
                  >
                    <span>Close Cam</span>
                  </button>
                )}
              </div>
            </div>

            {/* Live Camera Stream View */}
            {isCameraActive && (
              <div className="relative aspect-video rounded-xl overflow-hidden border border-emerald-500/40 bg-black">
                <video ref={videoStreamRef} className="w-full h-full object-cover" autoPlay playsInline muted />
                <div className="absolute bottom-2 inset-x-2 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={capturePhoto}
                    className="px-3 py-1.5 bg-emerald-500 text-black text-xs font-semibold rounded-lg shadow-lg hover:bg-emerald-400 cursor-pointer flex items-center gap-1"
                  >
                    <LuCamera size={13} />
                    <span>Snap Photo</span>
                  </button>
                  <button
                    type="button"
                    onClick={toggleVideoRecording}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg shadow-lg cursor-pointer flex items-center gap-1 ${
                      isRecordingVideo ? "bg-red-600 text-white animate-pulse" : "bg-white/20 text-white hover:bg-white/30"
                    }`}
                  >
                    <LuVideo size={13} />
                    <span>{isRecordingVideo ? "Stop Recording" : "Record Clip"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Media Preview */}
            {previewUrl && !isCameraActive && (
              <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/60">
                {mediaType === "video" ? (
                  <video src={previewUrl} controls className="w-full h-full object-contain" />
                ) : (
                  <img src={previewUrl} alt="To inspect" className="w-full h-full object-contain" />
                )}
                <div className="absolute top-2 right-2 bg-black/70 px-2 py-0.5 rounded text-[10px] text-gray-300 font-mono">
                  {selectedFile?.name || "Uploaded Media"}
                </div>
              </div>
            )}

            {/* Optional Original Reference Product Image for DINOv2 Hybrid Comparison */}
            <div className="pt-1">
              <input
                ref={referenceInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setReferenceFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => referenceInputRef.current?.click()}
                  className="flex-1 py-2 px-3 bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-xl text-[11px] text-gray-300 transition-colors cursor-pointer truncate text-left"
                >
                  {referenceFile
                    ? `Ref: ${referenceFile.name}`
                    : "+ Original Reference Image (Optional, DINOv2)"}
                </button>
                {referenceFile && (
                  <button
                    type="button"
                    onClick={() => setReferenceFile(null)}
                    className="text-[11px] text-gray-400 hover:text-red-400 px-2 py-1 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Custom Inspection Prompt */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-400">
                  Inspection Focus
                </label>
                <PromptEnhancer
                  prompt={prompt}
                  onEnhanced={(p) => setPrompt(p)}
                  modality="image"
                />
              </div>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                rows={3}
                className="w-full p-3 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-emerald-500/50 resize-none transition-colors leading-relaxed"
                placeholder="Specify target defect types or areas of scrutiny..."
              />
            </div>

            {/* Vision Model */}
            <div>
              <label className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500 mb-1.5 block">
                Multimodal Inspection Engine
              </label>
              <select
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-xs outline-none focus:border-emerald-500/50 cursor-pointer"
              >
                <option value="gemini-3.8-flash" className="bg-[#0f1219]">
                  Gemini 3.8 Flash (Comprehensive Inspection)
                </option>
                <option value="gemini-2.5-pro" className="bg-[#0f1219]">
                  Gemini 2.5 Pro (Deep Defect Reasoning)
                </option>
                <option value="gemini-2.5-flash" className="bg-[#0f1219]">
                  Gemini 2.5 Flash (Standard QA)
                </option>
              </select>
            </div>
          </div>

          <div className="p-4 border-t border-white/[0.06] bg-[#0c0f18]/80">
            <button
              type="button"
              onClick={handleInspect}
              disabled={isInspecting || !selectedFile}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-medium text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all cursor-pointer disabled:opacity-40"
            >
              {isInspecting ? (
                <>
                  <LuLoader className="w-4 h-4 animate-spin" />
                  <span>Inspecting Artifacts...</span>
                </>
              ) : (
                <>
                  <LuShieldAlert className="w-4 h-4" />
                  <span>Run Defect Detection</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ================= CENTER PANEL: REPORT VIEWER ================= */}
        <div className="inspection-print flex-1 flex flex-col items-center justify-start relative p-4 lg:p-8 h-full overflow-y-auto custom-scrollbar">
          {isInspecting && (
            <div className="print-hide absolute inset-0 z-40 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center gap-4 text-center p-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <LuShieldAlert className="w-8 h-8 animate-pulse" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">Conducting AI Inspection</h3>
                <p className="text-xs text-gray-400 max-w-sm">
                  Detecting scratches, micro-fractures, missing components, and structural anomalies...
                </p>
              </div>
            </div>
          )}

          {activeReport ? (
            <div className="w-full max-w-3xl space-y-6">
              {/* Report Header Card */}
              <div className="report-card p-6 rounded-3xl bg-[#0c0f18]/90 border border-white/10 shadow-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-3 rounded-2xl ${
                        activeReport.inspectionStatus === "PASS"
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : activeReport.inspectionStatus === "WARNING"
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                          : "bg-red-500/15 text-red-400 border border-red-500/30"
                      }`}
                    >
                      {activeReport.inspectionStatus === "PASS" ? (
                        <LuCircleCheck size={24} />
                      ) : activeReport.inspectionStatus === "WARNING" ? (
                        <LuTriangleAlert size={24} />
                      ) : (
                        <LuOctagonAlert size={24} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-bold text-white">Visual Defect Report</h2>
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                            activeReport.inspectionStatus === "PASS"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : activeReport.inspectionStatus === "WARNING"
                              ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                              : "bg-red-500/20 text-red-400 border border-red-500/30"
                          }`}
                        >
                          {activeReport.inspectionStatus}
                        </span>
                        {activeReport.deepAnalysis && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                            Deep Analysis
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {activeReport.defectCount} defect(s) flagged | Engine: Gemini 3.8 Flash
                        {activeReport.deepAnalysis && (
                          <>
                            {" · "}
                            {activeReport.qaApproved ? "QA Approved" : "Unapproved (QA Failed)"}
                            {" · "}
                            Repairs: {activeReport.repairAttempts ?? 0}
                            {activeReport.recheckOutcome ? ` (${activeReport.recheckOutcome})` : ""}
                            {activeReport.imageId ? ` · ID: ${activeReport.imageId}` : ""}
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadReport}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors cursor-pointer"
                    >
                      <LuPrinter size={14} />
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/5 text-xs text-gray-300 leading-relaxed">
                  <strong className="text-white block mb-1">Executive Summary:</strong>
                  {activeReport.summary}
                </div>

                {/* Method A (Gemini Baseline) vs Method B (DINOv2 + Hybrid) Comparison */}
                {(activeReport.dinov2Comparison || activeReport.hybridResult) && (
                  <div className="p-3.5 rounded-xl bg-white/[0.02] border border-white/10 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <strong className="text-white">Hybrid Research Breakdown</strong>
                      <span className="text-[10px] font-mono text-gray-400">
                        Agreement: {activeReport.hybridResult?.agreement || "N/A"}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Method A (Gemini Baseline)</span>
                        <span className="font-semibold text-white">
                          {activeReport.geminiBaseline?.inspectionStatus || activeReport.inspectionStatus}
                        </span>
                      </div>
                      <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                        <span className="text-[10px] text-gray-400 block">
                          DINOv2 Similarity ({activeReport.dinov2Comparison?.regionMode || "full_image"})
                        </span>
                        <span className="font-semibold text-white font-mono">
                          {activeReport.dinov2Comparison?.available &&
                          typeof activeReport.dinov2Comparison.similarityScore === "number"
                            ? activeReport.dinov2Comparison.similarityScore.toFixed(4)
                            : "Unavailable"}
                        </span>
                        {!activeReport.dinov2Comparison?.available && activeReport.dinov2Comparison?.reason && (
                          <span className="text-[10px] text-amber-400 block mt-0.5 line-clamp-2">
                            {activeReport.dinov2Comparison.reason}
                          </span>
                        )}
                      </div>
                      <div className="p-2.5 rounded-lg bg-black/30 border border-white/5">
                        <span className="text-[10px] text-gray-400 block">Method B (Hybrid Verdict)</span>
                        <span className="font-semibold text-white">
                          {activeReport.hybridResult?.status || "N/A"}
                        </span>
                      </div>
                    </div>
                    {activeReport.hybridResult?.reasons && activeReport.hybridResult.reasons.length > 0 && (
                      <p className="text-[11px] text-gray-400 leading-relaxed">
                        {activeReport.hybridResult.reasons.join(" ")}
                      </p>
                    )}
                  </div>
                )}

                {/* Inspected media preview with tight image-aligned defect location overlay */}
                <div className="flex items-center justify-center rounded-2xl overflow-hidden bg-black/60 border border-white/10 p-2">
                  <div className="relative inline-block max-w-full">
                    {activeReport.mediaType === "video" ? (
                      <video src={activeReport.mediaUrl} controls className="block max-w-full max-h-[420px] w-auto h-auto rounded-lg" />
                    ) : (
                      <img src={activeReport.mediaUrl} alt="Inspection" className="block max-w-full max-h-[420px] w-auto h-auto rounded-lg" />
                    )}

                    {/* Visual Bounding Box Highlights Over Inspected Defect Locations */}
                    {activeReport.defects && activeReport.defects.length > 0 && (
                      <div className="absolute inset-0 pointer-events-none">
                        {activeReport.defects.map((def, idx) => {
                          if (!def.boundingBox) return null;
                          const isPercent =
                            activeReport.metadata?.boundingBoxFormat === "percent" ||
                            (def.boundingBox.x <= 100 && def.boundingBox.width <= 100);
                          const left = isPercent ? `${def.boundingBox.x}%` : `${def.boundingBox.x}px`;
                          const top = isPercent ? `${def.boundingBox.y}%` : `${def.boundingBox.y}px`;
                          const width = isPercent ? `${def.boundingBox.width}%` : `${def.boundingBox.width}px`;
                          const height = isPercent ? `${def.boundingBox.height}%` : `${def.boundingBox.height}px`;

                          const color =
                            def.severity === "critical"
                              ? "#ef4444"
                              : def.severity === "high"
                              ? "#f97316"
                              : def.severity === "medium"
                              ? "#f59e0b"
                              : "#3b82f6";

                          return (
                            <div
                              key={idx}
                              className="absolute transition-all"
                              style={{
                                left,
                                top,
                                width,
                                height,
                                border: `2px solid ${color}`,
                                backgroundColor: `${color}25`,
                                borderRadius: 4,
                              }}
                            >
                              <span
                                className="absolute -top-5 left-0 px-1.5 py-0.5 text-[9px] font-bold text-white uppercase rounded shadow-md whitespace-nowrap"
                                style={{ backgroundColor: color }}
                              >
                                #{idx + 1} {def.category.replace(/_/g, " ")}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Defect List Section */}
              <div className="report-card p-6 rounded-3xl bg-[#0c0f18]/90 border border-white/10 shadow-2xl space-y-4">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center justify-between">
                  <span>Detailed Defect Inventory</span>
                  <span className="text-xs font-normal text-gray-400">
                    {activeReport.defects?.length || 0} findings
                  </span>
                </h3>

                {activeReport.defects && activeReport.defects.length > 0 ? (
                  <div className="space-y-3">
                    {activeReport.defects.map((def, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-white capitalize">
                              #{i + 1} — {def.category.replace(/_/g, " ")}
                            </span>
                            <span
                              className={`text-[9px] uppercase px-2 py-0.5 rounded font-mono font-bold ${
                                def.severity === "critical"
                                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                                  : def.severity === "high"
                                  ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                                  : def.severity === "medium"
                                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                                  : "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                              }`}
                            >
                              {def.severity} Severity
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-400 font-mono">
                            Confidence: {Math.round(def.confidence * 100)}%
                          </span>
                        </div>

                        <p className="text-xs text-gray-300 leading-relaxed">
                          {def.description}
                        </p>
                        <DefectCrop
                          key={`${activeReport._id}-${i}`}
                          mediaUrl={activeReport.mediaUrl}
                          mediaType={activeReport.mediaType}
                          boundingBox={def.boundingBox}
                          timestamp={def.timestamp}
                          coordinateFormat={activeReport.metadata?.boundingBoxFormat}
                        />

                        {def.recommendation && (
                          <div className="text-[11px] text-emerald-400/90 pt-1 border-t border-white/5">
                            <strong>Action:</strong> {def.recommendation}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-center text-xs text-emerald-300">
                    No defects or anomalies were identified in the inspected media.
                  </div>
                )}

                {/* Final Assessment */}
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                  <h4 className="text-xs font-bold text-white">Final Engineering Assessment:</h4>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {activeReport.finalAssessment}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 text-gray-500 h-full">
              <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-center text-gray-400 mb-3">
                <LuShieldCheck size={32} />
              </div>
              <h3 className="text-sm font-semibold text-gray-300">No Active Inspection Report</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                Upload a photo or record video on the left, then click Run Defect Detection.
              </p>
            </div>
          )}
        </div>

        {/* ================= RIGHT PANEL: SAVED REPORTS HISTORY ================= */}
        <div className="print-hide w-full lg:w-80 h-full border-l border-white/[0.08] bg-[#0c0f18]/90 flex flex-col shrink-0">
          <div className="px-5 py-4 border-b border-white/[0.06] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LuHistory className="text-emerald-400" size={15} />
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Saved Reports
              </h3>
            </div>
            <span className="text-[10px] text-gray-500 font-mono">({reports.length})</span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {reports.length === 0 ? (
              <div className="text-center py-12 text-gray-500 text-xs">
                No saved inspection reports yet.
              </div>
            ) : (
              reports.map((rep) => (
                <div
                  key={rep._id}
                  onClick={() => setActiveReport(rep)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer space-y-2 ${
                    activeReport?._id === rep._id
                      ? "bg-emerald-600/15 border-emerald-500 text-white shadow-md"
                      : "bg-white/[0.02] border-white/5 hover:bg-white/[0.06] text-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                          rep.inspectionStatus === "PASS"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : rep.inspectionStatus === "WARNING"
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {rep.inspectionStatus}
                      </span>
                      {rep.deepAnalysis && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/25">
                          Deep QA
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-500">
                      {new Date(rep.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-xs font-semibold line-clamp-1">{rep.title}</p>
                  <p className="text-[11px] text-gray-400 line-clamp-2">{rep.summary}</p>

                  <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[10px] text-gray-500">
                    <span>{rep.defectCount} defect(s)</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveReport(rep);
                        }}
                        className="hover:text-emerald-400 p-0.5 cursor-pointer"
                        title="View Report"
                      >
                        <LuEye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setReportToDelete({ id: rep._id, title: rep.title });
                        }}
                        className="hover:text-red-400 p-0.5 cursor-pointer"
                        title="Delete Report"
                      >
                        <LuTrash2 className="w-3.5 h-3.5" />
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
        {reportToDelete && (
          <AlertDialog open={!!reportToDelete} onOpenChange={() => setReportToDelete(null)}>
            <AlertDialogContent className="bg-[#0e111a] border-white/10 text-white">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Inspection Report?</AlertDialogTitle>
                <AlertDialogDescription className="text-gray-400 text-xs">
                  Are you sure you want to permanently remove &quot;{reportToDelete.title}&quot;?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="bg-transparent hover:bg-white/5 text-gray-300 border-white/10">
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate(reportToDelete.id)}
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </DefaultLayout>
  );
}
