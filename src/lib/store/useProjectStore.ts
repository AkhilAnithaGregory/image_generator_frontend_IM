import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ProjectModality = "image" | "video" | "music" | "text-to-audio" | "detect-error";

export type ProjectMediaAsset = {
  id: string;
  type: ProjectModality;
  title?: string;
  mediaUrl: string;
  prompt?: string;
  model?: string;
  createdAt?: string | number;
  metadata?: Record<string, unknown>;
};

export type ImageItem = {
  id: string;
  src: string | null;
  prompt?: string;
  parentId?: string | null;
  drawingImage?: string | null;
  previousImage?: string | null;
  modelName?: string | null;
  aspectRatio?: string | null;
  uploadedImages?: string[];
  reportId?: string | null;
  report?: Record<string, unknown> | null;
  qaStatus?: string | null;
  qaApproved?: boolean | null;
  [key: string]: unknown;
};

type Project = {
  id: string;
  name: string;
  type?: ProjectModality;
  images: ImageItem[];
  assets?: ProjectMediaAsset[];
};

interface ProjectStoreState {
  projects: Project[];
  currentProjectId: string | null;
  backendProjectId?: string;
  currentBranchId?: string;
  lastKnownVersion?: number;
  hasUnsavedChanges: boolean;
  isFreshStart: boolean;

  createProject: (prompt: string, firstImage: ImageItem | null, type?: ProjectModality) => void;
  upsertProjectMeta: (project: { id: string; name: string; type?: ProjectModality; asset?: ProjectMediaAsset }) => void;
  updateProjectImages: (images: ImageItem[]) => void;
  renameProject: (projectId: string, newName: string) => void;
  addImageToProject: (image: ImageItem) => void;
  replaceImageInProject: (imageId: string, updatedImage: ImageItem) => void;
  deleteProject: (projectId: string) => void;
  setCurrentProject: (id: string | null) => void;
  resetProject: () => void;
  removeImageFromProject: (imageId: string) => void;
  createDraftProjectWithId: (id: string, name: string, images?: ImageItem[]) => void;
  setBackendProject: (projectId: string, branchId: string, version: number) => void;
  setCurrentBranchId: (branchId: string) => void;
  setLastKnownVersion: (v: number) => void;
  setHasUnsavedChanges: (v: boolean) => void;
  setIsFreshStart: (v: boolean) => void;
  resetLiveContext: () => void;
}

export const useProjectStore = create<ProjectStoreState>()(
  persist(
    (set) => ({
      projects: [],
      currentProjectId: null,
      backendProjectId: undefined,
      currentBranchId: undefined,
      lastKnownVersion: undefined,
      hasUnsavedChanges: false,
      isFreshStart: false,

      setIsFreshStart: (v) => set({ isFreshStart: v }),

      createProject: (prompt, firstImage, type = "image") =>
        set((state) => {
          const newProject: Project = {
            id: `project-${Date.now()}`,
            name: prompt.slice(0, 20),
            type,
            images: firstImage ? [firstImage] : [],
            assets: [],
          };

          return {
            projects: [...state.projects, newProject],
            currentProjectId: newProject.id,
          };
        }),

      upsertProjectMeta: ({ id, name, type = "image", asset }) =>
        set((state) => {
          const existing = state.projects.find((p) => p.id === id);
          if (existing) {
            return {
              projects: state.projects.map((p) =>
                p.id === id
                  ? {
                      ...p,
                      name: name || p.name,
                      type: type || p.type,
                      assets: asset
                        ? [...(p.assets || []).filter((a) => a.id !== asset.id), asset]
                        : p.assets,
                    }
                  : p
              ),
            };
          }
          return {
            projects: [
              ...state.projects,
              {
                id,
                name,
                type,
                images: [],
                assets: asset ? [asset] : [],
              },
            ],
          };
        }),

      updateProjectImages: (images) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === state.currentProjectId ? { ...p, images } : p
          ),
        })),

      renameProject: (projectId, newName) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === projectId ? { ...p, name: newName } : p
          ),
        })),

      addImageToProject: (image) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === state.currentProjectId
              ? { ...p, images: [...p.images, image] }
              : p
          ),
          hasUnsavedChanges: true,
        })),

      replaceImageInProject: (imageId: string, updatedImage: ImageItem) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === state.currentProjectId
              ? {
                  ...p,
                  images: p.images.map((img) =>
                    img.id === imageId ? { ...updatedImage, id: imageId } : img
                  ),
                }
              : p
          ),
          hasUnsavedChanges: true,
        })),

      removeImageFromProject: (imageId) =>
        set((state) => ({
          projects: state.projects.map((p) =>
            p.id === state.currentProjectId
              ? {
                ...p,
                images: p.images.filter((img) => img.id !== imageId),
              }
              : p
          ),
        })),

      createDraftProjectWithId: (
        id: string,
        name: string,
        images: ImageItem[] = []
      ) =>
        set((state) => ({
          projects: [
            ...state.projects,
            {
              id,
              name,
              images,
            },
          ],
          currentProjectId: id,
        })),

      resetLiveContext: () =>
        set({
          backendProjectId: undefined,
          currentBranchId: undefined,
          lastKnownVersion: undefined,
          hasUnsavedChanges: false,
        }),
      deleteProject: (projectId) =>
        set((state) => ({
          projects: state.projects.filter((p) => p.id !== projectId),
          currentProjectId:
            state.currentProjectId === projectId
              ? null
              : state.currentProjectId,
        })),

      setCurrentProject: (id) => set({ currentProjectId: id }),

      resetProject: () =>
        set({
          currentProjectId: null,
          backendProjectId: undefined,
          currentBranchId: undefined,
          lastKnownVersion: undefined,
          hasUnsavedChanges: false,
        }),

      setBackendProject: (projectId, branchId, version) =>
        set({
          backendProjectId: projectId,
          currentBranchId: branchId,
          lastKnownVersion: version,
          hasUnsavedChanges: false,
        }),

      setCurrentBranchId: (branchId) =>
        set({
          currentBranchId: branchId,
        }),

      setLastKnownVersion: (v) =>
        set({
          lastKnownVersion: v,
        }),

      setHasUnsavedChanges: (v) =>
        set({
          hasUnsavedChanges: v,
        }),
    }),
    {
      name: "project-storage",
    }
  )
);