import DefaultLayout from "@/lib/layouts/defaultLayout";
import { createFileRoute, useParams, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import * as api from "@/lib/api";
import { CreateBranchDialog } from "@/components/content/project/CreateBranchDialog";
import { useState } from "react";
import useInitAuth from "@/lib/context/useInitAuth";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PullRequestsTab } from "@/components/content/project/PullRequests";
import ProjectSettings from "@/components/content/project/ProjectSettings";
import { CommitHistory } from "@/components/content/project/CommitHistory";
import { openBackendProject } from "@/lib/helper/openBackendProject";
import {
  LuFolderGit2,
  LuGitBranch,
  LuGitPullRequest,
  LuHistory,
  LuSettings,
  LuLock,
  LuGlobe,
  LuPlus,
  LuExternalLink,
} from "react-icons/lu";

type Branch = {
  _id: string;
  name: string;
  isMain?: boolean;
  version?: number;
  updatedAt: string;
};

export const Route = createFileRoute("/project/$projectId")({
  component: RouteComponent,
});

function RouteComponent() {
  const { projectId } = useParams({ from: "/project/$projectId" });
  const navigate = useNavigate();
  useInitAuth();
  const queryClient = useQueryClient();

  const [open, setOpen] = useState(false);
  const [openPR, setOpenPR] = useState(false);

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => api.getProject(projectId),
    enabled: !!projectId,
  });

  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["branches", projectId],
    queryFn: () => api.getBranches(projectId),
    enabled: !!projectId,
  });

  const proj = project?.project;

  const handleOpenInStudio = async () => {
    if (!proj) return;
    const t = proj.type || "image";
    if (t === "image") {
      await openBackendProject(proj);
      navigate({ to: "/generate/image" });
    } else if (t === "video") {
      localStorage.setItem("video_selected_project_id", proj._id);
      navigate({ to: "/generate/video" });
    } else if (t === "music") {
      localStorage.setItem("music_selected_project_id", proj._id);
      navigate({ to: "/generate/music" });
    } else if (t === "text-to-audio") {
      localStorage.setItem("tts_selected_project_id", proj._id);
      navigate({ to: "/generate/text-to-audio" });
    } else {
      localStorage.setItem("detect_error_selected_project_id", proj._id);
      navigate({ to: "/generate/detect-error" });
    }
  };

  return (
    <DefaultLayout>
      <div className="h-full overflow-y-auto bg-[#080b12]">
        {/* GitHub-style Repository Header */}
        <div className="border-b border-white/[0.08] bg-[#0c0f18]/90 px-4 sm:px-8 pt-5 pb-0">
          <div className="max-w-6xl mx-auto space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 flex-wrap">
                <LuFolderGit2 className="text-gray-400 shrink-0" size={20} />
                <Link
                  to="/project"
                  className="text-sm text-blue-400 hover:underline font-medium"
                >
                  {proj?.owner?.username || "workspace"}
                </Link>
                <span className="text-gray-600">/</span>
                <h1 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {proj?.name || "Loading..."}
                </h1>
                {proj && (
                  <>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-300 border border-white/[0.12] bg-white/[0.03] rounded-full px-2.5 py-0.5">
                      {proj.visibility === "public" ? (
                        <LuGlobe size={11} className="text-emerald-400" />
                      ) : (
                        <LuLock size={11} className="text-gray-400" />
                      )}
                      {proj.visibility === "public" ? "Public" : "Private"}
                    </span>
                    <span className="text-[11px] font-mono text-blue-300 bg-blue-500/10 border border-blue-500/20 rounded-full px-2.5 py-0.5">
                      {proj.type || "image"}
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleOpenInStudio}
                  disabled={!proj}
                  className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-gray-200 text-xs gap-1.5 cursor-pointer"
                >
                  <LuExternalLink size={13} />
                  <span>Open Studio</span>
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setOpen(true)}
                  className="bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 text-xs gap-1.5 cursor-pointer"
                >
                  <LuPlus size={13} />
                  <span>New Branch</span>
                </Button>
              </div>
            </div>

            {/* GitHub-style Navigation Tabs */}
            <Tabs defaultValue="branches" className="w-full">
              <TabsList
                variant="line"
                className="overflow-x-auto max-w-full border-b-0 gap-2 bg-transparent p-0"
              >
                <TabsTrigger value="branches" className="gap-1.5 px-3 py-2.5 text-xs">
                  <LuGitBranch size={14} />
                  <span>Branches</span>
                  <span className="ml-1 px-1.5 py-0.2 rounded-full bg-white/10 text-[10px] font-mono">
                    {branches.length}
                  </span>
                </TabsTrigger>
                <TabsTrigger value="pullRequests" className="gap-1.5 px-3 py-2.5 text-xs">
                  <LuGitPullRequest size={14} />
                  <span>Pull Requests</span>
                </TabsTrigger>
                <TabsTrigger value="history" className="gap-1.5 px-3 py-2.5 text-xs">
                  <LuHistory size={14} />
                  <span>Commits</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="gap-1.5 px-3 py-2.5 text-xs">
                  <LuSettings size={14} />
                  <span>Settings</span>
                </TabsTrigger>
              </TabsList>

              <div className="py-6">
                <TabsContent value="branches" className="mt-0 space-y-4">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 divide-y divide-white/[0.06] overflow-hidden shadow-xl">
                    <div className="px-5 py-3 bg-white/[0.02] flex items-center justify-between">
                      <span className="text-xs font-semibold text-gray-300">
                        Active Branches ({branches.length})
                      </span>
                      <Button
                        size="sm"
                        variant="create_new"
                        onClick={() => setOpen(true)}
                        className="text-xs h-8"
                      >
                        + New Branch
                      </Button>
                    </div>
                    {branches.length === 0 ? (
                      <div className="py-10 text-center text-xs text-gray-500">
                        No branches found.
                      </div>
                    ) : (
                      branches.map((b) => (
                        <div
                          key={b._id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <LuGitBranch size={15} className="text-blue-400 shrink-0" />
                            <span className="text-sm font-semibold text-white truncate">
                              {b.name}
                            </span>
                            {(b.isMain || proj?.liveBranch === b._id) && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                default
                              </span>
                            )}
                            {typeof b.version === "number" && (
                              <span className="text-[10px] font-mono text-gray-400">
                                v{b.version}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 shrink-0">
                            <span className="text-xs text-gray-500 hidden sm:inline">
                              Updated {new Date(b.updatedAt).toLocaleDateString()}
                            </span>
                            {!b.isMain && (
                              <Button
                                size="sm"
                                variant="destructive"
                                aria-label={`Delete branch ${b.name}`}
                                onClick={async () => {
                                  await api.deleteBranch(b._id);
                                  queryClient.invalidateQueries({
                                    queryKey: ["branches", projectId],
                                  });
                                }}
                              >
                                <Trash2 size={14} />
                              </Button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="pullRequests" className="mt-0 space-y-4">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 p-5 shadow-xl space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-white">Pull Requests</h3>
                      <Button
                        size="sm"
                        variant="create_new"
                        onClick={() => setOpenPR(true)}
                      >
                        New Pull Request
                      </Button>
                    </div>
                    <PullRequestsTab
                      open={openPR}
                      setOpen={setOpenPR}
                      projectId={projectId}
                    />
                  </div>
                </TabsContent>

                <TabsContent value="history" className="mt-0">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 p-5 shadow-xl">
                    <CommitHistory projectId={projectId} branches={branches} />
                  </div>
                </TabsContent>

                <TabsContent value="settings" className="mt-0">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 p-6 shadow-xl">
                    <ProjectSettings projectId={projectId} />
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>

        <CreateBranchDialog
          open={open}
          onClose={() => setOpen(false)}
          projectId={projectId}
          branches={branches}
          onCreated={() =>
            queryClient.invalidateQueries({
              queryKey: ["branches", projectId],
            })
          }
        />
      </div>
    </DefaultLayout>
  );
}
