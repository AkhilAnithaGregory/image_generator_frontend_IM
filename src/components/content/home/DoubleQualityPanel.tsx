import React, { useState, useEffect, useCallback } from "react";
import * as api from "@/lib/api";
import { toast } from "sonner";
import {
  LuShieldCheck,
  LuLoader,
  LuWrench,
  LuCircleCheck,
  LuTriangleAlert,
} from "react-icons/lu";

interface QualityDefect {
  type: string;
  severity: "low" | "medium" | "high";
  area: string;
  description: string;
  suggestedFix?: string;
}

interface VerificationReport {
  score: number;
  passed: boolean;
  hasDefects: boolean;
  defects: QualityDefect[];
  autoCorrectionAdvised: boolean;
  recommendations: string[];
  summary: string;
}

interface DoubleQualityPanelProps {
  currentImageSrc?: string | null;
  activePrompt?: string;
  projectId?: string;
  initialReport?: Record<string, any> | null;
  onReportSaved?: (report: VerificationReport) => void;
  onCorrectedImage?: (result: { imageUrl: string } | string) => void | Promise<void>;
}

const mapDefectReportToVerification = (raw: Record<string, any> | null | undefined): VerificationReport | null => {
  if (!raw) return null;
  if (typeof raw.score === "number" && typeof raw.passed === "boolean" && Array.isArray(raw.defects)) {
    return {
      score: raw.score,
      passed: raw.passed,
      hasDefects: Boolean(raw.hasDefects ?? (raw.defects.length > 0 || !raw.passed)),
      defects: raw.defects,
      autoCorrectionAdvised: Boolean(raw.autoCorrectionAdvised ?? (!raw.passed || raw.defects.length > 0)),
      recommendations: Array.isArray(raw.recommendations) ? raw.recommendations : [],
      summary: raw.summary || "",
    };
  }
  const passed = raw.inspectionStatus === "PASS" && (!Array.isArray(raw.defects) || raw.defects.length === 0);
  const defects: QualityDefect[] = Array.isArray(raw.defects)
    ? raw.defects.map((d: any) => ({
        type: d.category || d.type || "other",
        severity: d.severity === "critical" || d.severity === "high" ? "high" : d.severity === "low" ? "low" : "medium",
        area: d.area || d.category || "image",
        description: d.description || "Detected visual issue",
        suggestedFix: d.recommendation || d.suggestedFix || "",
      }))
    : [];
  const score =
    typeof raw.score === "number"
      ? raw.score
      : passed
      ? 95
      : Math.max(40, 85 - defects.length * 15);
  return {
    score,
    passed,
    hasDefects: defects.length > 0 || !passed,
    defects,
    autoCorrectionAdvised: !passed || defects.length > 0,
    recommendations: Array.isArray(raw.recommendations) ? raw.recommendations : [],
    summary: raw.summary || (passed ? "Automatic quality inspection passed." : "Issues detected during automatic inspection."),
  };
};

export const DoubleQualityPanel: React.FC<DoubleQualityPanelProps> = ({
  currentImageSrc,
  activePrompt = "",
  projectId,
  initialReport = null,
  onReportSaved,
  onCorrectedImage,
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [report, setReport] = useState<VerificationReport | null>(() =>
    mapDefectReportToVerification(initialReport)
  );
  const [isCorrecting, setIsCorrecting] = useState(false);
  const [correctionCount, setCorrectionCount] = useState(0);

  const MAX_RETRIES = 2;

  const handleVerify = useCallback(async () => {
    if (!currentImageSrc) {
      toast.error("No image to verify");
      return;
    }

    try {
      setIsVerifying(true);
      const res = await api.verifyImageQuality({
        imageUrl: currentImageSrc,
        prompt: activePrompt,
      });

      if (res.verification) {
        setReport(res.verification);
        if (onReportSaved) {
          onReportSaved(res.verification);
        }
        if (res.verification.passed) {
          toast.success("Quality verification passed!");
        } else {
          toast.warning("Issues or inconsistencies detected");
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Quality verification failed";
      toast.error(message);
    } finally {
      setIsVerifying(false);
    }
  }, [currentImageSrc, activePrompt, onReportSaved]);

  useEffect(() => {
    const mapped = mapDefectReportToVerification(initialReport);
    setReport(mapped);
    if (!mapped && currentImageSrc) {
      void handleVerify();
    }
  }, [initialReport, currentImageSrc]);

  const handleAutoCorrect = async () => {
    if (!report || !report.defects?.length) return;
    if (correctionCount >= MAX_RETRIES) {
      toast.info("Maximum automatic correction attempts reached");
      return;
    }

    const defectToFix = report.defects[0];
    const fixPrompt =
      defectToFix.suggestedFix ||
      `Fix and seamlessly correct the ${defectToFix.area}: ${defectToFix.description}`;

    try {
      setIsCorrecting(true);
      const res = await api.editSegment({
        baseImageUrl: currentImageSrc!,
        segmentId: defectToFix.area,
        segmentLabel: defectToFix.area,
        editPrompt: fixPrompt,
        projectId,
      });

      if (res.imageUrl) {
        setCorrectionCount((prev) => prev + 1);
        toast.success("Correction applied!");
        if (onCorrectedImage) await onCorrectedImage(res);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Auto-correction failed";
      toast.error(message);
    } finally {
      setIsCorrecting(false);
    }
  };

  return (
    <div className="p-3 bg-[#0a0d14] border border-white/10 rounded-2xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <LuShieldCheck className="w-4 h-4" />
          </div>
        <div className="flex flex-col items-center gap-2">
          <div>
            <h4 className="text-xs font-semibold text-white">Stage-2 Quality Inspection</h4>
            <p className="text-[10px] text-gray-400">Independent vision verification</p>
          </div>
          {!report && (
            <button
              type="button"
              onClick={handleVerify}
              disabled={isVerifying || !currentImageSrc}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <LuLoader className="w-3.5 h-3.5 animate-spin" />
                  <span>Inspecting...</span>
                </>
              ) : (
                <>
                  <LuShieldCheck className="w-3.5 h-3.5" />
                  <span>Verify Quality</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {report && (
        <div className="space-y-2.5 pt-1">
          {/* Score & Status */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-white/3 border border-white/5">
            <div className="flex items-center gap-2">
              {report.passed ? (
                <LuCircleCheck className="w-4 h-4 text-emerald-400" />
              ) : (
                <LuTriangleAlert className="w-4 h-4 text-amber-400" />
              )}
              <span className="text-xs font-medium text-white">
                {report.passed ? "Verified Stable" : "Anomalies Identified"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-400">Score:</span>
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  report.score >= 85
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    : report.score >= 70
                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : "bg-red-500/20 text-red-400 border border-red-500/30"
                }`}
              >
                {report.score}/100
              </span>
            </div>
          </div>

          <p className="text-[11px] text-gray-300 leading-relaxed px-1">
            {report.summary}
          </p>

          {/* Defects list if any */}
          {report.defects && report.defects.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Detected Observations ({report.defects.length})
              </div>
              <div className="space-y-1 max-h-28 overflow-y-auto pr-1 custom-scrollbar">
                {report.defects.map((def, idx) => (
                  <div
                    key={idx}
                    className="p-2 rounded-lg bg-white/2 border border-white/5 text-[11px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-200 capitalize">
                        {def.area} ({def.type})
                      </span>
                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-mono ${
                          def.severity === "high"
                            ? "bg-red-500/20 text-red-400"
                            : def.severity === "medium"
                            ? "bg-amber-500/20 text-amber-400"
                            : "bg-blue-500/20 text-blue-400"
                        }`}
                      >
                        {def.severity}
                      </span>
                    </div>
                    <p className="text-gray-400">{def.description}</p>
                  </div>
                ))}
              </div>

              {/* Auto correction trigger — shown whenever any anomaly is detected */}
              {(report.defects.length > 0 || report.hasDefects || !report.passed) &&
                correctionCount < MAX_RETRIES && (
                <button
                  type="button"
                  onClick={handleAutoCorrect}
                  disabled={isCorrecting}
                  className="w-full mt-2 py-2 px-3 rounded-xl bg-linear-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg disabled:opacity-50"
                >
                  {isCorrecting ? (
                    <>
                      <LuLoader className="w-3.5 h-3.5 animate-spin" />
                      <span>Repairing Artifacts...</span>
                    </>
                  ) : (
                    <>
                      <LuWrench className="w-3.5 h-3.5" />
                      <span>Auto-Correct Detected Anomalies</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
