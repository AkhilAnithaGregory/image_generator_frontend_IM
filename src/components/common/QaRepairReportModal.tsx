import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LuShieldCheck, LuShieldAlert, LuWrench } from "react-icons/lu";

export interface QaRepairHistoryItem {
  attempt?: number;
  strategy?: string;
  promptUsed?: string;
  status?: string;
  defectCount?: number;
  summary?: string;
}

export interface QaReportPayload {
  qaStatus?: string;
  qaApproved?: boolean;
  repairAttempts?: number;
  recheckOutcome?: string;
  summary?: string;
  similarity?: number;
  repairHistory?: QaRepairHistoryItem[];
  qaInspection?: {
    defects?: Array<{
      category?: string;
      description?: string;
      severity?: string;
    }>;
    recommendations?: string[];
  } | null;
}

interface QaRepairReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  report: QaReportPayload | null;
}

export const QaRepairReportModal: React.FC<QaRepairReportModalProps> = ({
  open,
  onOpenChange,
  title = "Quality & Repair Report",
  report,
}) => {
  if (!report) return null;

  const passed = Boolean(report.qaApproved);
  const repairs = report.repairHistory || [];
  const defects = report.qaInspection?.defects || [];
  const recommendations = report.qaInspection?.recommendations || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0f131d] border border-white/8 text-white max-w-lg max-h-[85vh] overflow-y-auto rounded-2xl shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            {passed ? (
              <LuShieldCheck className="text-emerald-400" size={18} />
            ) : (
              <LuShieldAlert className="text-amber-400" size={18} />
            )}
            <span className="text-base font-semibold">{title}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-white/3 border border-white/8 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">QA Outcome</span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  passed
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-amber-500/20 text-amber-400"
                }`}
              >
                {passed
                  ? "Approved (Passed)"
                  : `Unapproved (${report.qaStatus || "QA Failed"})`}
              </span>
            </div>

            {typeof report.repairAttempts === "number" && (
              <div className="flex items-center justify-between text-gray-300">
                <span className="text-gray-400">Auto-Repair Attempts</span>
                <span className="font-mono">{report.repairAttempts}</span>
              </div>
            )}

            {report.recheckOutcome && (
              <div className="flex items-center justify-between text-gray-300">
                <span className="text-gray-400">Recheck Outcome</span>
                <span className="font-mono">
                  {report.recheckOutcome.replace(/_/g, " ")}
                </span>
              </div>
            )}

            {typeof report.similarity === "number" && (
              <div className="flex items-center justify-between text-gray-300">
                <span className="text-gray-400">Transcript Match</span>
                <span className="font-mono">
                  {Math.round(report.similarity * 100)}%
                </span>
              </div>
            )}

            {report.summary && (
              <p className="text-gray-300 leading-relaxed pt-1 border-t border-white/5">
                {report.summary}
              </p>
            )}
          </div>

          {defects.length > 0 && (
            <div className="space-y-1.5">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Final Detected Issues ({defects.length})
              </h4>
              {defects.map((d, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl bg-amber-500/6 border border-amber-500/20 text-gray-200"
                >
                  <span className="font-semibold text-amber-300 capitalize">
                    {d.category || "Issue"} ({d.severity || "medium"}):{" "}
                  </span>
                  {d.description}
                </div>
              ))}
            </div>
          )}

          {repairs.length > 0 ? (
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                <LuWrench size={12} className="text-blue-400" />
                <span>Repair Attempt History ({repairs.length})</span>
              </h4>
              {repairs.map((r, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-white/3 border border-white/8 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      Attempt #{r.attempt ?? idx + 1}
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-gray-300">
                      {r.status || "checked"}
                    </span>
                  </div>
                  {r.summary && <p className="text-gray-300">{r.summary}</p>}
                  {r.promptUsed && (
                    <p className="text-[11px] text-gray-400 italic">
                      Adjustment: {r.promptUsed}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400">
              {passed
                ? "Initial generation passed QA with 0 repair attempts needed."
                : "No automatic repair attempts were recorded."}
            </p>
          )}

          {recommendations.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                Recommendations
              </h4>
              <ul className="list-disc pl-4 space-y-0.5 text-gray-300">
                {recommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
