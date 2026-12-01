import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useProjectStore } from "@/lib/store/useProjectStore";
import { useImageStore } from "@/lib/store/useImageStore";
import { getBranches, pullLatest } from "@/lib/api";
import { useAuthStore } from "@/lib/store/authStore";
import { LuPencil, LuChevronDown, LuChevronRight } from "react-icons/lu";
import { FiClock } from "react-icons/fi";
import { LuScanLine } from "react-icons/lu";
import { SegmentEditorPanel } from "./SegmentEditorPanel";
import { DoubleQualityPanel } from "./DoubleQualityPanel";

export const HistorySideBar = () => {
  const {
    currentProjectId,
    projects,
    backendProjectId,
    currentBranchId,
    setCurrentBranchId,
    setLastKnownVersion,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    addImageToProject,
  } = useProjectStore();

  const {
    selectedNodeId,
    setSelectedNodeId,
    setLastGeneratedImage,
    editingImageId,
    setEditingImageId,
    clearEditing,
  } = useImageStore();

  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;

  const currentProject = projects.find((p) => p.id === currentProjectId);
  const images = currentProject?.images || [];
  const selectedImage = images.find((i) => i.id === selectedNodeId);
  const activeImageSrc =
    useImageStore.getState().lastGeneratedImage ||
    selectedImage?.src ||
    images[images.length - 1]?.src;

  const { data: branches = [] } = useQuery({
    queryKey: ["branches", backendProjectId],
    queryFn: () => getBranches(backendProjectId!),
    enabled: !!backendProjectId,
  });

  const [pendingBranchId, setPendingBranchId] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);

  // Foldable panel state
  const [isHistoryFolded, setIsHistoryFolded] = useState(false);
  const [isSegmentFolded, setIsSegmentFolded] = useState(false);

  const handleBranchChange = (nextBranchId: string) => {
    if (nextBranchId === currentBranchId) return;
    if (hasUnsavedChanges) {
      setPendingBranchId(nextBranchId);
      setShowUnsavedDialog(true);
      return;
    }
    switchBranch(nextBranchId);
  };

  const switchBranch = async (branchId: string) => {
    try {
      setCurrentBranchId(branchId);
    } catch (err) {
      console.error("ERROR in setCurrentBranchId", err);
      return;
    }

    try {
      const data = await pullLatest(branchId);
      useProjectStore.getState().updateProjectImages(data.state?.images || []);

      setLastGeneratedImage(
        data.state?.images?.[data.state.images.length - 1]?.src || null,
      );
      setSelectedNodeId(null);
      clearEditing();
      setLastKnownVersion(data.version);
      setHasUnsavedChanges(false);
    } catch (err) {
      console.error("Failed to switch branch:", err);
    }
  };

  const discardAndSwitch = async () => {
    if (pendingBranchId) {
      await switchBranch(pendingBranchId);
    }
    setShowUnsavedDialog(false);
  };

  const handleEditClick = (imageId: string) => {
    setEditingImageId(imageId);
    setSelectedNodeId(imageId);
    const img = images.find((i) => i.id === imageId);
    if (img?.src) {
      setLastGeneratedImage(img.src);
    }
    setIsSegmentFolded(false);
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  const handleSegmentEditResult = (data: unknown) => {
    const imageUrl =
      typeof data === "string"
        ? data
        : (data as { imageUrl?: string })?.imageUrl;

    if (!imageUrl) return;

    const parentId = selectedNodeId || images[images.length - 1]?.id || null;
    addImageToProject({
      id: `edit-${Date.now()}`,
      src: imageUrl,
      prompt: "Segment localized edit",
      subType: "segment-edit",
      parentId,
    });
    setLastGeneratedImage(imageUrl);
    setHasUnsavedChanges(true);
  };

  return (
    <div className="w-full lg:w-80 h-full border-l border-white/[0.08] bg-[#0c0f18]/90 backdrop-blur-xl flex flex-col shrink-0">
      {/* ============ TOP PANEL: HISTORY ============ */}
      <div
        className="flex flex-col shrink-0 transition-all duration-300"
        style={{
          flex: isHistoryFolded ? "0 0 auto" : isSegmentFolded ? "1 1 0%" : "1 1 50%",
          minHeight: isHistoryFolded ? 0 : 120,
          overflow: "hidden",
        }}
      >
        {/* History Header */}
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setIsHistoryFolded((v) => !v)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            {isHistoryFolded ? (
              <LuChevronRight className="text-gray-400 group-hover:text-white transition-colors" size={14} />
            ) : (
              <LuChevronDown className="text-gray-400 group-hover:text-white transition-colors" size={14} />
            )}
            <FiClock className="text-gray-400" size={14} />
            <span className="text-xs font-semibold text-white uppercase tracking-[0.08em]">
              History
            </span>
            <span className="text-[10px] text-gray-500 font-mono">
              ({images.length})
            </span>
          </button>

          {branches.length > 0 && !isHistoryFolded && (
            <select
              value={currentBranchId || ""}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="text-xs bg-white/[0.04] border border-white/[0.08] rounded-lg px-2 py-1 text-gray-300 outline-none hover:border-white/20 transition-colors cursor-pointer"
            >
              {branches.map((b: Record<string, string>) => (
                <option key={b._id} value={b._id} className="bg-[#0f131d]">
                  {b.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* History Content */}
        {!isHistoryFolded && (
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar">
            {images.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-center text-gray-500 p-4">
                <FiClock size={20} className="mb-2 opacity-40 text-gray-400" />
                <p className="text-xs font-medium text-gray-400">No Generations Yet</p>
                <p className="text-[11px] text-gray-600 mt-1">
                  Generated images will appear here.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {[...images].reverse().map((img, revIndex) => {
                  const index = images.length - 1 - revIndex;
                  const isSelected = selectedNodeId === img.id;
                  const isEditing = editingImageId === img.id;

                  return (
                    <li key={img.id || index}>
                      <div
                        onClick={() => {
                          setSelectedNodeId(img.id);
                          if (img.src) setLastGeneratedImage(img.src);
                        }}
                        className={`group relative rounded-xl border transition-all duration-200 cursor-pointer overflow-hidden ${
                          isEditing
                            ? "bg-amber-500/[0.08] border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/30"
                            : isSelected
                            ? "bg-blue-500/10 border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]"
                            : "bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12]"
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="relative aspect-video w-full overflow-hidden bg-black/40">
                          <img
                            src={img.src || ""}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            alt={img.prompt || "Generated"}
                          />

                          {/* Hover overlay with Edit button */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditClick(img.id);
                              }}
                              className="absolute bottom-2 right-2 px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-medium rounded-lg shadow-lg flex items-center gap-1 transition-all cursor-pointer"
                              title="Edit and refine this prompt"
                            >
                              <LuPencil size={11} />
                              <span>Edit</span>
                            </button>
                          </div>

                          {/* Version Badge */}
                          <span className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-[10px] text-gray-300 px-2 py-0.5 rounded-md font-mono">
                            v{index + 1}
                          </span>

                          {/* Active Indicator */}
                          {isSelected && (
                            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                          )}
                        </div>

                        {/* Metadata */}
                        <div className="p-3">
                          <p className="text-xs text-gray-300 line-clamp-2 leading-relaxed">
                            {img.prompt || "Untitled generation"}
                          </p>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/[0.04]">
                            <span className="text-[10px] text-gray-500 font-mono">
                              {(img as Record<string, unknown>).modelName ? String((img as Record<string, unknown>).modelName) : "Flash Image"}
                            </span>
                            <span className="text-[10px] text-gray-500">
                              {formatTime((img as Record<string, unknown>).generatedAt as string | undefined)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="h-px bg-white/[0.08] shrink-0" />

      {/* ============ BOTTOM PANEL: SEGMENT EDITOR ============ */}
      <div
        className="flex flex-col shrink-0 transition-all duration-300"
        style={{
          flex: isSegmentFolded ? "0 0 auto" : isHistoryFolded ? "1 1 0%" : "1 1 50%",
          minHeight: isSegmentFolded ? 0 : 120,
          overflow: "hidden",
        }}
      >
        {/* Segment Header */}
        <div className="px-5 py-3 border-b border-white/[0.06] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setIsSegmentFolded((v) => !v)}
            className="flex items-center gap-2 cursor-pointer group"
          >
            {isSegmentFolded ? (
              <LuChevronRight className="text-gray-400 group-hover:text-white transition-colors" size={14} />
            ) : (
              <LuChevronDown className="text-gray-400 group-hover:text-white transition-colors" size={14} />
            )}
            <LuScanLine className="text-blue-400" size={14} />
            <span className="text-xs font-semibold text-white uppercase tracking-[0.08em]">
              Segments
            </span>
          </button>
        </div>

        {/* Segment Content */}
        {!isSegmentFolded && (
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 custom-scrollbar">
            <SegmentEditorPanel
              currentImageSrc={activeImageSrc}
              projectId={currentProjectId?.replace("backend-", "")}
              onImageEdited={handleSegmentEditResult}
            />
            <DoubleQualityPanel
              currentImageSrc={activeImageSrc}
              activePrompt={selectedImage?.prompt || images[images.length - 1]?.prompt}
              projectId={currentProjectId?.replace("backend-", "")}
              onCorrectedImage={handleSegmentEditResult}
            />
          </div>
        )}
      </div>

      {/* Unsaved indicator */}
      {hasUnsavedChanges && isLoggedIn && (
        <div className="px-5 py-3 border-t border-white/[0.06] bg-amber-500/[0.03] shrink-0">
          <p className="text-[11px] text-amber-400 flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Unsaved changes
          </p>
        </div>
      )}

      {/* Switch branch unsaved dialog */}
      <Dialog open={showUnsavedDialog} onOpenChange={setShowUnsavedDialog}>
        <DialogContent className="bg-[#0f131d] border border-white/[0.08] text-white max-w-sm rounded-2xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold">Unsaved Changes</DialogTitle>
          </DialogHeader>

          <p className="text-xs text-gray-400 leading-relaxed">
            You have unsaved changes on this branch. Switching branches will discard your uncommitted generations.
          </p>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="ghost"
              onClick={() => setShowUnsavedDialog(false)}
              className="text-xs text-gray-400 hover:text-white"
            >
              Cancel
            </Button>

            <Button
              variant="outline"
              onClick={discardAndSwitch}
              className="text-xs border-white/[0.08] text-gray-300 hover:bg-red-500/10 hover:text-red-400"
            >
              Discard &amp; Switch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
