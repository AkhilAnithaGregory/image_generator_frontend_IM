import { useEffect, useRef } from "react";
import { useImageStore } from "@/lib/store/useImageStore";
import { useProjectStore } from "@/lib/store/useProjectStore";
import { createFileRoute } from "@tanstack/react-router";
import { UiBeforeCompile } from "@/components/content/home/uiBeforeCompile";
import { UiAfterCompile } from "@/components/content/home/uiAfterCompile";
import useInitAuth from "@/lib/context/useInitAuth";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import { useAuthStore } from "@/lib/store/authStore";
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";

import { openBackendProject } from "@/lib/helper/openBackendProject";

export const Route = createFileRoute("/generate/image")({
  component: ImageGenerationPage,
});

function ImageGenerationPage() {
  useInitAuth();

  const { revertCurrentImage } = useImageStore();
  const {
    currentProjectId,
    projects,
    isFreshStart,
    setCurrentProject,
    createDraftProjectWithId,
    updateProjectImages,
    setBackendProject,
  } = useProjectStore();

  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;
  const hasAutoLoadedRef = useRef(false);

  const { data: allBackendProjects = [] } = useQuery({
    queryKey: ["projects"],
    queryFn: api.getProjects,
    enabled: isLoggedIn,
  });

  const backendProjects = allBackendProjects.filter(
    (p: { type?: string }) => !p.type || p.type === "image"
  );

  useEffect(() => {
    if (hasAutoLoadedRef.current || isFreshStart) return;

    if (isLoggedIn && backendProjects.length >= 1 && !currentProjectId) {
      hasAutoLoadedRef.current = true;
      openBackendProject(backendProjects[0]);
      return;
    }

    if (!isLoggedIn && projects.length >= 1 && !currentProjectId) {
      hasAutoLoadedRef.current = true;
      setCurrentProject(projects[0].id);
      return;
    }

    if (currentProjectId) {
      hasAutoLoadedRef.current = true;
    }
  }, [
    isLoggedIn,
    isFreshStart,
    backendProjects,
    projects,
    currentProjectId,
    createDraftProjectWithId,
    setCurrentProject,
    updateProjectImages,
    setBackendProject,
  ]);

  if (!currentProjectId && !isFreshStart) {
    return <UiBeforeCompile />;
  }

  return (
    <DefaultLayout>
      <UiAfterCompile revertCurrentImage={revertCurrentImage} />
    </DefaultLayout>
  );
}

