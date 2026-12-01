import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as api from "@/lib/api";
import { useProjectStore } from "@/lib/store/useProjectStore";
import {
  LuFolder,
  LuFolderOpen,
  LuChevronRight,
  LuChevronDown,
  LuImage,
  LuVideo,
  LuMusic,
  LuMic,
  LuShieldAlert,
  LuTrash2,
  LuPencil,
  LuExternalLink,
  LuRefreshCw,
  LuX,
} from "react-icons/lu";
import { PiTreeStructure } from "react-icons/pi";
import { toast } from "sonner";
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

interface TreeAssetItem {
  id: string;
  title: string;
  mediaUrl?: string;
  prompt?: string;
  type?: string;
}

interface ProjectAssetTreeProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProjectAssetTree: React.FC<ProjectAssetTreeProps> = ({
  isOpen,
  onClose,
}) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { currentProjectId, projects } = useProjectStore();

  const currentProject = projects.find((p) => p.id === currentProjectId);
  const rawId = currentProjectId?.replace("backend-", "") || currentProjectId;

  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    image: true,
    video: true,
    music: true,
    tts: true,
    inspection: true,
  });

  const [assetToDelete, setAssetToDelete] = useState<{ id: string; title: string } | null>(null);
  const [editingAsset, setEditingAsset] = useState<{ id: string; title: string } | null>(null);
  const [renameText, setRenameText] = useState("");

  const {
    data: treeData,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["project-assets", rawId],
    queryFn: async () => {
      if (!rawId) return null;
      try {
        return await api.getProjectAssets(rawId);
      } catch (e) {
        console.warn("Could not load backend project assets:", e);
        return null;
      }
    },
    enabled: isOpen && !!rawId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteProjectAsset(id),
    onSuccess: () => {
      toast.success("Asset deleted");
      queryClient.invalidateQueries({ queryKey: ["project-assets", rawId] });
      setAssetToDelete(null);
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : "Failed to delete asset";
      toast.error(message);
    },
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      api.updateProjectAsset(id, { title }),
    onSuccess: () => {
      toast.success("Asset renamed");
      queryClient.invalidateQueries({ queryKey: ["project-assets", rawId] });
      setEditingAsset(null);
    },
    onError: (err: unknown) => {
      const message = err instanceof Error ? err.message : "Failed to rename asset";
      toast.error(message);
    },
  });

  if (!isOpen) return null;

  const toggleFolder = (folderKey: string) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folderKey]: !prev[folderKey],
    }));
  };

  const handleAssetClick = (type: string) => {
    switch (type) {
      case "image":
        navigate({ to: "/generate/image" });
        break;
      case "video":
        navigate({ to: "/generate/video" });
        break;
      case "music":
        navigate({ to: "/generate/music" });
        break;
      case "text-to-audio":
        navigate({ to: "/generate/text-to-audio" });
        break;
      case "detect-error":
        navigate({ to: "/generate/detect-error" });
        break;
      default:
        break;
    }
    onClose();
  };

  const tree = treeData?.tree || {
    imageGeneration: {
      generatedImages: currentProject?.images?.map((img) => ({
        id: img.id,
        title: img.prompt ? img.prompt.slice(0, 30) : "Generated Image",
        mediaUrl: img.src,
        type: "image",
      })) || [],
      imageVersions: [],
      segmentEdits: [],
    },
    videoGeneration: { generatedVideos: [] },
    musicGeneration: { generatedMusic: [] },
    textToAudio: { generatedAudio: [] },
    detectError: {
      inspectionReports: [],
      uploadedImages: [],
      uploadedVideos: [],
    },
  };

  const renderFolder = (
    key: string,
    title: string,
    icon: React.ReactNode,
    items: TreeAssetItem[],
    type: string
  ) => {
    const isExpanded = !!expandedFolders[key];

    return (
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => toggleFolder(key)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <LuChevronDown className="w-3.5 h-3.5 text-gray-500" />
            ) : (
              <LuChevronRight className="w-3.5 h-3.5 text-gray-500" />
            )}
            {isExpanded ? (
              <LuFolderOpen className="w-4 h-4 text-blue-400" />
            ) : (
              <LuFolder className="w-4 h-4 text-blue-400" />
            )}
            <span className="flex items-center gap-1.5 font-semibold text-gray-200">
              {icon}
              {title}
            </span>
          </div>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-gray-400">
            {items.length}
          </span>
        </button>

        {isExpanded && (
          <div className="pl-6 space-y-1 border-l border-white/5 ml-3.5">
            {items.length === 0 ? (
              <p className="text-[11px] text-gray-600 italic py-1 px-2">
                No assets in this category
              </p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="group flex items-center justify-between p-1.5 rounded-md hover:bg-white/[0.06] text-xs text-gray-300 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => handleAssetClick(type)}
                    className="flex-1 flex items-center gap-2 text-left truncate cursor-pointer hover:text-blue-400"
                  >
                    {item.mediaUrl && (
                      <img
                        src={item.mediaUrl}
                        alt=""
                        className="w-6 h-6 rounded object-cover border border-white/10 shrink-0"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    )}
                    <span className="truncate" title={item.title || item.prompt}>
                      {item.title || item.prompt || "Untitled Asset"}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAsset({ id: item.id, title: item.title });
                        setRenameText(item.title);
                      }}
                      className="p-1 hover:text-white text-gray-400 cursor-pointer"
                      title="Rename"
                    >
                      <LuPencil className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAssetToDelete({ id: item.id, title: item.title })
                      }
                      className="p-1 hover:text-red-400 text-gray-400 cursor-pointer"
                      title="Delete"
                    >
                      <LuTrash2 className="w-3 h-3" />
                    </button>
                    {item.mediaUrl && (
                      <a
                        href={item.mediaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 hover:text-blue-400 text-gray-400"
                        title="Open Media"
                      >
                        <LuExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  };
  const imageAssets = [
    ...tree.imageGeneration.generatedImages,
    ...tree.imageGeneration.imageVersions,
    ...tree.imageGeneration.segmentEdits,
  ];
  const uniqueImageAssets = [
    ...new Map(imageAssets.map((item) => [item.mediaUrl || item.id, item])).values(),
  ];

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
        <div className="relative w-full max-w-xl max-h-[85vh] bg-[#0c0f17] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10 bg-[#080b12]">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <PiTreeStructure className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                  Unified Project Asset Tree
                  <span className="text-xs font-normal text-gray-400">
                    ({currentProject?.name || "Workspace"})
                  </span>
                </h3>
                <p className="text-[11px] text-gray-400">
                  Shared multi-modal assets across all generation features
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refetch()}
                className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                title="Refresh Asset Tree"
              >
                <LuRefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tree Explorer Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
            {renderFolder(
              "image",
              "Image Generation",
              <LuImage className="w-3.5 h-3.5 text-indigo-400" />,
              uniqueImageAssets,
              "image"
            )}

            {renderFolder(
              "video",
              "Video Generation",
              <LuVideo className="w-3.5 h-3.5 text-purple-400" />,
              tree.videoGeneration.generatedVideos,
              "video"
            )}

            {renderFolder(
              "music",
              "Music Generation",
              <LuMusic className="w-3.5 h-3.5 text-pink-400" />,
              tree.musicGeneration.generatedMusic,
              "music"
            )}

            {renderFolder(
              "tts",
              "Text to Audio",
              <LuMic className="w-3.5 h-3.5 text-amber-400" />,
              tree.textToAudio.generatedAudio,
              "text-to-audio"
            )}

            {renderFolder(
              "inspection",
              "Detect Error",
              <LuShieldAlert className="w-3.5 h-3.5 text-emerald-400" />,
              [
                ...tree.detectError.inspectionReports,
                ...tree.detectError.uploadedImages,
                ...tree.detectError.uploadedVideos,
              ],
              "detect-error"
            )}
          </div>

          {/* Footer */}
          <div className="p-3 bg-[#080b12] border-t border-white/5 flex items-center justify-between text-xs text-gray-500">
            <span>Click any asset to jump directly to its generation workspace</span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation */}
      {assetToDelete && (
        <AlertDialog open={!!assetToDelete} onOpenChange={() => setAssetToDelete(null)}>
          <AlertDialogContent className="bg-[#0e111a] border-white/10 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Asset?</AlertDialogTitle>
              <AlertDialogDescription className="text-gray-400 text-xs">
                Are you sure you want to delete &quot;{assetToDelete.title}&quot;? This
                action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-transparent hover:bg-white/5 text-gray-300 border-white/10">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate(assetToDelete.id)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Rename Dialog */}
      {editingAsset && (
        <AlertDialog open={!!editingAsset} onOpenChange={() => setEditingAsset(null)}>
          <AlertDialogContent className="bg-[#0e111a] border-white/10 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle>Rename Asset</AlertDialogTitle>
              <div className="mt-2">
                <input
                  type="text"
                  value={renameText}
                  onChange={(e) => setRenameText(e.target.value)}
                  className="w-full p-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-blue-500"
                  placeholder="Asset title..."
                />
              </div>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-transparent hover:bg-white/5 text-gray-300 border-white/10">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  renameMutation.mutate({
                    id: editingAsset.id,
                    title: renameText,
                  })
                }
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Save
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
};
