import { useEffect, useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import type { ImageItem } from "@/lib/store/useProjectStore";
import * as api from "@/lib/api";
import { useAuthStore } from "@/lib/store/authStore";
import { LuFileText, LuShieldCheck, LuShieldAlert } from "react-icons/lu";

type SelectedImage = ImageItem & {
  previousImage?: string | null;
  drawingImage?: string | null;
  modelName?: string | null;
  aspectRatio?: string | null;
  uploadedImages?: string[];
  reportId?: string | null;
  assetId?: string | null;
  deepAnalysis?: boolean;
  qaStatus?: string | null;
  qaApproved?: boolean | null;
};

export interface LinkedInspectionReport {
  _id: string;
  title: string;
  mediaUrl: string;
  prompt?: string;
  model?: string;
  summary: string;
  inspectionStatus: string;
  defectCount: number;
  defects?: Array<{
    category: string;
    description: string;
    severity: string;
    confidence?: number;
    recommendation?: string;
  }>;
  recommendations?: string[];
  finalAssessment: string;
  deepAnalysis?: boolean;
  qaApproved?: boolean | null;
  imageId?: string | null;
  assetId?: string | null;
  commitId?: string | null;
  version?: number | null;
  repairAttempts?: number;
  recheckOutcome?: string | null;
  dinov2Comparison?: {
    available?: boolean;
    similarityScore?: number | null;
    regionMode?: string;
    reason?: string | null;
  } | null;
  hybridResult?: {
    status?: string;
    agreement?: string;
    reasons?: string[];
  } | null;
  createdAt: string;
}

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const buildSingleImageReportHtml = (
  report: LinkedInspectionReport,
  selectedImage: SelectedImage
) => {
  const findingsHtml =
    report.defects && report.defects.length > 0
      ? report.defects
          .map(
            (d, i) => `
          <div class="finding">
            <div class="finding-head">
              <strong>#${i + 1} ${escapeHtml(d.category.replace(/_/g, " "))}</strong>
              <span class="badge">${escapeHtml(d.severity)} · ${Math.round((d.confidence ?? 0.8) * 100)}%</span>
            </div>
            <p>${escapeHtml(d.description)}</p>
            ${d.recommendation ? `<p class="rec"><strong>Recommendation:</strong> ${escapeHtml(d.recommendation)}</p>` : ""}
          </div>`
          )
          .join("")
      : `<p class="muted">No visual defects reported.</p>`;

  const recsHtml =
    report.recommendations && report.recommendations.length > 0
      ? `<ul>${report.recommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}</ul>`
      : `<p class="muted">None</p>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Inspection Report - ${escapeHtml(report.imageId || selectedImage.id)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #111827; margin: 24px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; color: #374151; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; margin-top: 18px; }
    .meta { font-size: 12px; color: #4b5563; margin-bottom: 16px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; background: #f9fafb; padding: 12px; border: 1px solid #e5e7eb; border-radius: 8px; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; background: #e5e7eb; }
    .pass { background: #d1fae5; color: #065f46; }
    .fail { background: #fee2e2; color: #991b1b; }
    .finding { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; margin-bottom: 8px; font-size: 12px; }
    .finding-head { display: flex; justify-content: space-between; margin-bottom: 4px; }
    .rec { color: #065f46; margin-top: 4px; }
    .muted { color: #6b7280; font-size: 12px; }
    .preview { max-width: 320px; max-height: 220px; border: 1px solid #d1d5db; border-radius: 8px; margin-top: 8px; object-fit: contain; }
  </style>
</head>
<body>
  <h1>AI-Assisted Image Inspection Report</h1>
  <div class="meta">
    Report ID: ${escapeHtml(report._id)} · Inspected: ${escapeHtml(new Date(report.createdAt).toLocaleString())}
  </div>

  <div class="grid">
    <div><strong>Image / Version ID:</strong> ${escapeHtml(report.imageId || selectedImage.id)}</div>
    <div><strong>Asset ID:</strong> ${escapeHtml(report.assetId || selectedImage.assetId || "N/A")}</div>
    <div><strong>Commit / Version:</strong> ${escapeHtml(report.commitId || "N/A")} (v${escapeHtml(report.version ?? 1)})</div>
    <div><strong>Model:</strong> ${escapeHtml(report.model || selectedImage.modelName || "gemini-3.8-flash")}</div>
    <div><strong>Final Status:</strong> <span class="badge ${report.qaApproved ? "pass" : "fail"}">${escapeHtml(report.inspectionStatus)} (${report.qaApproved ? "QA Approved" : "Unapproved"})</span></div>
    <div><strong>Repair / Recheck:</strong> ${escapeHtml(report.repairAttempts ?? 0)} attempt(s) · ${escapeHtml(report.recheckOutcome || "not_needed")}</div>
    ${
      report.dinov2Comparison
        ? `<div><strong>DINOv2 Similarity:</strong> ${
            report.dinov2Comparison.available && typeof report.dinov2Comparison.similarityScore === "number"
              ? escapeHtml(report.dinov2Comparison.similarityScore.toFixed(4))
              : escapeHtml(report.dinov2Comparison.reason || "Unavailable")
          } (${escapeHtml(report.dinov2Comparison.regionMode || "full_image")})</div>`
        : ""
    }
    ${
      report.hybridResult
        ? `<div><strong>Hybrid Result:</strong> ${escapeHtml(report.hybridResult.status || "N/A")} (Agreement: ${escapeHtml(report.hybridResult.agreement || "N/A")})</div>`
        : ""
    }
  </div>

  <h2>Prompt</h2>
  <p style="font-size: 13px;">${escapeHtml(report.prompt || selectedImage.prompt || "N/A")}</p>

  ${report.mediaUrl || selectedImage.src ? `<h2>Inspected Image</h2><img class="preview" src="${escapeHtml(report.mediaUrl || selectedImage.src)}" alt="Inspected image" />` : ""}

  <h2>Summary &amp; Assessment</h2>
  <p style="font-size: 13px;"><strong>Summary:</strong> ${escapeHtml(report.summary)}</p>
  <p style="font-size: 13px;"><strong>Final Assessment:</strong> ${escapeHtml(report.finalAssessment)}</p>

  <h2>Findings (${report.defects?.length || 0})</h2>
  ${findingsHtml}

  <h2>Recommendations</h2>
  ${recsHtml}

  <p class="muted" style="margin-top: 20px;">
    Note: This report reflects AI-assisted QA and does not guarantee detection or repair of every defect.
  </p>
</body>
</html>`;
};

export const printSingleImageReportPdf = (
  report: LinkedInspectionReport,
  selectedImage: SelectedImage
) => {
  const html = buildSingleImageReportHtml(report, selectedImage);
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  }, 250);
};

interface ImageDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedImage?: SelectedImage | null;
}

function ImageDialog({ open, setOpen, selectedImage }: ImageDialogProps) {
  const { token, user } = useAuthStore();
  const isLoggedIn = Boolean(token && user);
  const [linkedReport, setLinkedReport] = useState<LinkedInspectionReport | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!open || !selectedImage?.id || !isLoggedIn) {
      setLinkedReport(null);
      return;
    }

    const fetchLinkedReport = async () => {
      setLoadingReport(true);
      try {
        const res = await api.getInspectionReportByImage(selectedImage.id);
        if (!cancelled) {
          setLinkedReport(res?.report || null);
        }
      } catch {
        if (!cancelled && selectedImage.reportId) {
          try {
            const fallbackRes = await api.getInspectionReport(selectedImage.reportId);
            if (!cancelled) {
              setLinkedReport(fallbackRes?.report || null);
            }
          } catch {
            if (!cancelled) setLinkedReport(null);
          }
        } else if (!cancelled) {
          setLinkedReport(null);
        }
      } finally {
        if (!cancelled) setLoadingReport(false);
      }
    };

    void fetchLinkedReport();
    return () => {
      cancelled = true;
    };
  }, [open, selectedImage?.id, selectedImage?.reportId, isLoggedIn]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="min-w-lvh bg-white">
        <div className="flex items-center justify-between gap-3 pr-6">
          <span className="text-black text-xl font-semibold">Image Details</span>

          {linkedReport && selectedImage && (
            <button
              type="button"
              onClick={() => printSingleImageReportPdf(linkedReport, selectedImage)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <LuFileText size={14} />
              <span>Download inspection report (PDF)</span>
            </button>
          )}
        </div>

        {linkedReport && (
          <div
            className={`mt-2 px-3 py-2 rounded-lg border text-xs flex items-center justify-between ${
              linkedReport.qaApproved
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            <div className="flex items-center gap-2">
              {linkedReport.qaApproved ? (
                <LuShieldCheck size={15} className="text-emerald-600" />
              ) : (
                <LuShieldAlert size={15} className="text-red-600" />
              )}
              <span>
                <strong>Deep Analysis:</strong> {linkedReport.inspectionStatus} ·{" "}
                {linkedReport.qaApproved ? "QA Approved" : "Unapproved (QA Failed)"} ·{" "}
                {linkedReport.repairAttempts ?? 0} repair attempt(s)
              </span>
            </div>
            <span className="font-mono text-[11px] opacity-75">
              {linkedReport.recheckOutcome || "not_needed"}
            </span>
          </div>
        )}

        {loadingReport && (
          <p className="text-xs text-gray-500 mt-1">Checking linked Deep Analysis report…</p>
        )}

        {selectedImage && (
          <div className={`${selectedImage.previousImage ? "grid grid-cols-2 gap-6" : "mx-auto w-full"}`}>
            {selectedImage.previousImage && (
              <div>
                <h3 className="mb-2 font-semibold">Before Edit</h3>

                {selectedImage.previousImage ? (
                  <div className="relative border rounded overflow-hidden">
                    <img
                      src={selectedImage.previousImage}
                      alt="previous"
                      className="w-full"
                    />

                    {selectedImage.drawingImage && (
                      <img
                        src={selectedImage.drawingImage}
                        alt="drawing"
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      />
                    )}
                  </div>
                ) : (
                  <div className="border rounded p-4 text-center">
                    No previous image
                  </div>
                )}
              </div>
            )}
            <div className={`${selectedImage.previousImage ? "" : "mx-auto w-full flex items-center flex-col"}`}>
              <h3 className="mb-2 font-semibold">Generated Result</h3>

              <img
                src={selectedImage.src || ""}
                alt="generated"
                className={`${selectedImage.previousImage ? "w-full border rounded" : "w-1/2 flex flex-col justify-center"}`}
              />
            </div>
          </div>
        )}

        {selectedImage?.prompt && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Prompt:</p>

            <p>{selectedImage.prompt}</p>
          </div>
        )}
        {selectedImage?.modelName && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">AI Model</p>

            <p>{selectedImage.modelName}</p>
          </div>
        )}
        {selectedImage?.aspectRatio && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Aspect Ratio</p>

            <p>{selectedImage.aspectRatio}</p>
          </div>
        )}
        {(selectedImage?.uploadedImages?.length ?? 0) > 0 && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">Uploaded Images</p>
            <span className="flex items-start flex-wrap">
              {selectedImage?.uploadedImages?.map(
                (prevImage: string, index: number) => (
                  <img
                    key={`${prevImage}-${index}`}
                    className="w-20 object-cover"
                    src={prevImage}
                    alt={"prevImage" + index}
                  />
                ),
              )}
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ImageDialog;
