import React, { useState } from "react";
import * as api from "@/lib/api";
import { toast } from "sonner";
import {
  LuScan,
  LuSparkles,
  LuCheck,
  LuLayers,
  LuLoader,
} from "react-icons/lu";

interface Segment {
  id: string;
  label: string;
  category: string;
  boundingBox: { x: number; y: number; width: number; height: number };
  description: string;
}

interface SegmentEditorPanelProps {
  currentImageSrc?: string | null;
  projectId?: string;
  onImageEdited: (result: { imageUrl: string } | string) => void;
}

export const SegmentEditorPanel: React.FC<SegmentEditorPanelProps> = ({
  currentImageSrc,
  projectId,
  onImageEdited,
}) => {
  const [segments, setSegments] = useState<Segment[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<Segment | null>(null);
  const [isSegmenting, setIsSegmenting] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editPrompt, setEditPrompt] = useState("");

  const handleScanSegments = async () => {
    if (!currentImageSrc) {
      toast.error("No active image to analyze");
      return;
    }

    try {
      setIsSegmenting(true);
      const res = await api.segmentImage({ imageUrl: currentImageSrc });
      setSegments(res.segments || []);
      if (res.segments?.length > 0) {
        setSelectedSegment(res.segments[0]);
        toast.success(`Identified ${res.segments.length} editable segments!`);
      } else {
        toast.info("No distinct objects found to segment");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to identify segments";
      toast.error(message);
    } finally {
      setIsSegmenting(false);
    }
  };

  const handleApplyEdit = async () => {
    if (!selectedSegment) {
      toast.error("Please select a segment first");
      return;
    }
    if (!editPrompt.trim()) {
      toast.error("Please describe what to change for this segment");
      return;
    }

    try {
      setIsEditing(true);
      const res = await api.editSegment({
        baseImageUrl: currentImageSrc!,
        segmentId: selectedSegment.id,
        segmentLabel: selectedSegment.label,
        editPrompt,
        projectId,
      });

      if (res.imageUrl) {
        onImageEdited(res);
        toast.success(`Successfully updated ${selectedSegment.label}!`);
        setEditPrompt("");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Segment edit failed";
      toast.error(message);
    } finally {
      setIsEditing(false);
    }
  };

  return (
    <div className="p-3 bg-[#0a0d14] border border-white/10 rounded-2xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400">
            <LuLayers className="w-4 h-4" />
          </div>
        <div className="flex flex-col items-center gap-2">
          <div>
            <h4 className="text-xs font-semibold text-white">Segment-Based Editing</h4>
            <p className="text-[10px] text-gray-400">Targeted localized inpainting</p>
          </div>
           <button
          type="button"
          onClick={handleScanSegments}
          disabled={isSegmenting || !currentImageSrc}
          className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition-all cursor-pointer disabled:opacity-50"
        >
          {isSegmenting ? (
            <>
              <LuLoader className="w-3.5 h-3.5 animate-spin" />
              <span>Scanning...</span>
            </>
          ) : (
            <>
              <LuScan className="w-3.5 h-3.5" />
              <span>Detect Objects</span>
            </>
          )}
        </button>
        </div>

       
      </div>

      {segments.length > 0 && (
        <div className="space-y-2">
          <label className="text-[10px] font-semibold tracking-wider text-gray-400 uppercase block">
            Select Detected Element ({segments.length})
          </label>
          <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1 custom-scrollbar">
            {segments.map((seg) => {
              const isSelected = selectedSegment?.id === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setSelectedSegment(seg)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left text-xs transition-all cursor-pointer border ${
                    isSelected
                      ? "bg-indigo-500/20 border-indigo-500 text-white shadow-sm"
                      : "bg-white/[0.03] border-white/5 text-gray-300 hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="truncate">
                    <span className="font-medium block truncate">{seg.label}</span>
                    <span className="text-[9px] text-gray-400 block truncate">
                      {seg.category}
                    </span>
                  </div>
                  {isSelected && <LuCheck className="w-3.5 h-3.5 text-indigo-400 shrink-0 ml-1" />}
                </button>
              );
            })}
          </div>

          {selectedSegment && (
            <div className="space-y-2 pt-2 border-t border-white/5">
              <div className="text-[11px] text-gray-300 flex items-center justify-between">
                <span>
                  Editing target: <strong className="text-white">{selectedSegment.label}</strong>
                </span>
                <span className="text-[10px] text-gray-400">
                  {selectedSegment.description}
                </span>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  placeholder={`e.g. Change ${selectedSegment.label.toLowerCase()} color to cyan...`}
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-gray-500 outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleApplyEdit}
                  disabled={isEditing || !editPrompt.trim()}
                  className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {isEditing ? (
                    <LuLoader className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <LuSparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Apply</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
