import * as api from "@/lib/api";
import { useProjectStore } from "@/lib/store/useProjectStore";
import { useImageStore } from "@/lib/store/useImageStore";

export const openBackendProject = async (backendProject: any) => {
  if (!backendProject || !backendProject._id) return;

  const projectStore = useProjectStore.getState();
  const imageStore = useImageStore.getState();

  const draftProjectId = `backend-${backendProject._id}`;

  let pulledImages: any[] = [];
  let version = 1;

  if (backendProject.liveBranch) {
    try {
      const data = await api.pullLatest(backendProject.liveBranch);
      pulledImages = data.state?.images || [];
      version = data.version || 1;
    } catch (err) {
      console.warn("Could not pull latest branch images:", err);
    }
  }

  const exists = projectStore.projects.some(
    (p) => p.id === draftProjectId
  );

  if (!exists) {
    projectStore.createDraftProjectWithId(
      draftProjectId,
      backendProject.name,
      pulledImages
    );
  } else {
    projectStore.setCurrentProject(draftProjectId);
    projectStore.updateProjectImages(pulledImages);
  }

  projectStore.setBackendProject(
    backendProject._id,
    backendProject.liveBranch,
    version
  );

  const last = pulledImages.at(-1);
  if (last) {
    imageStore.setSelectedNodeId(last.id);
    imageStore.setLastGeneratedImage(last.src);
  } else {
    imageStore.resetImageSelection();
  }
};
