import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import { useQuery } from "@tanstack/react-query";
import { getProjects } from "@/lib/api";
import { DeleteProjectButton } from "@/components/content/project/DeleteProjectButton";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { openBackendProject } from "@/lib/helper/openBackendProject";
import {
  LuFolderGit2,
  LuSearch,
  LuLock,
  LuGlobe,
  LuExternalLink,
  LuClock,
  LuImage,
  LuVideo,
  LuMusic,
  LuMic,
  LuShieldAlert,
} from "react-icons/lu";

type Project = {
  _id: string;
  name: string;
  type?: "image" | "video" | "music" | "text-to-audio" | "detect-error";
  visibility: "public" | "private";
  liveBranch?: string;
  updatedAt: string;
  owner: {
    username: string;
    email: string;
  };
};

const TYPE_META: Record<
  string,
  { label: string; color: string; icon: React.ReactNode; route: string }
> = {
  image: {
    label: "Image",
    color: "text-blue-300 bg-blue-500/10 border-blue-500/25",
    icon: <LuImage size={12} />,
    route: "/generate/image",
  },
  video: {
    label: "Video",
    color: "text-purple-300 bg-purple-500/10 border-purple-500/25",
    icon: <LuVideo size={12} />,
    route: "/generate/video",
  },
  music: {
    label: "Audio",
    color: "text-pink-300 bg-pink-500/10 border-pink-500/25",
    icon: <LuMusic size={12} />,
    route: "/generate/music",
  },
  "text-to-audio": {
    label: "Speech",
    color: "text-amber-300 bg-amber-500/10 border-amber-500/25",
    icon: <LuMic size={12} />,
    route: "/generate/text-to-audio",
  },
  "detect-error": {
    label: "Inspection",
    color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/25",
    icon: <LuShieldAlert size={12} />,
    route: "/generate/detect-error",
  },
};

function OpenStudioButton({ project }: { project: Project }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleOpen = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      setLoading(true);
      const t = project.type || "image";
      if (t === "image") {
        await openBackendProject(project);
      } else if (t === "video") {
        localStorage.setItem("video_selected_project_id", project._id);
      } else if (t === "music") {
        localStorage.setItem("music_selected_project_id", project._id);
      } else if (t === "text-to-audio") {
        localStorage.setItem("tts_selected_project_id", project._id);
      } else if (t === "detect-error") {
        localStorage.setItem("detect_error_selected_project_id", project._id);
      }
      navigate({ to: TYPE_META[t]?.route || "/generate/image" });
    } catch (err) {
      console.error("Failed to open project:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleOpen}
      disabled={loading}
      className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-gray-200 text-xs gap-1.5 cursor-pointer"
    >
      {loading ? <Spinner className="size-3" /> : <LuExternalLink size={13} />}
      <span>Open Studio</span>
    </Button>
  );
}

export const Route = createFileRoute("/project/")({
  component: RouteComponent,
});

function RouteComponent() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const {
    data: projects = [],
    isLoading,
    error,
  } = useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: getProjects,
  });

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchesType = typeFilter === "all" || (p.type || "image") === typeFilter;
      const matchesSearch =
        !search.trim() || p.name.toLowerCase().includes(search.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [projects, typeFilter, search]);

  if (isLoading) {
    return (
      <DefaultLayout>
        <div className="flex items-center justify-center h-full text-gray-400">
          <Spinner className="size-5" />
          <span className="ml-2 text-sm">Loading repositories…</span>
        </div>
      </DefaultLayout>
    );
  }

  if (error) {
    return (
      <DefaultLayout>
        <div className="p-6 text-red-400 text-sm">
          Failed to load projects. Please refresh.
        </div>
      </DefaultLayout>
    );
  }

  return (
    <DefaultLayout>
      <div className="h-full w-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <LuFolderGit2 size={22} />
              </div>
              <div>
                <span className="text-[25px] font-bold tracking-tight text-white">
                  Repositories &amp; Projects
                </span>
              </div>
            </div>
            <span className="text-xs text-gray-400 bg-white/[0.04] px-3 py-1 rounded-full border border-white/[0.08] w-fit font-mono">
              {filtered.length} / {projects.length} repositories
            </span>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Find a repository..."
                className="w-full pl-9 pr-3 py-2 bg-[#0d111a] border border-white/[0.1] rounded-xl text-xs text-white placeholder-gray-500 outline-none focus:border-blue-500/50"
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { key: "all", label: "All" },
                { key: "image", label: "Image" },
                { key: "video", label: "Video" },
                { key: "music", label: "Audio" },
                { key: "text-to-audio", label: "Speech" },
                { key: "detect-error", label: "Inspection" },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => setTypeFilter(pill.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    typeFilter === pill.key
                      ? "bg-blue-600/20 border-blue-500/40 text-blue-300"
                      : "bg-white/[0.02] border-white/[0.06] text-gray-400 hover:text-white hover:bg-white/[0.05]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* GitHub-style Repository List */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 divide-y divide-white/[0.06] overflow-hidden shadow-xl">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500">
                No matching projects found.
              </div>
            ) : (
              filtered.map((project) => {
                const meta = TYPE_META[project.type || "image"] || TYPE_META.image;
                const updated = new Date(project.updatedAt);

                return (
                  <div
                    key={project._id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <Link
                          to="/project/$projectId"
                          params={{ projectId: project._id }}
                          className="text-base font-semibold text-blue-400 hover:underline truncate"
                        >
                          {project.name}
                        </Link>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-300 border border-white/[0.1] bg-white/[0.03] rounded-full px-2 py-0.5">
                          {project.visibility === "public" ? (
                            <LuGlobe size={10} className="text-emerald-400" />
                          ) : (
                            <LuLock size={10} className="text-gray-400" />
                          )}
                          {project.visibility === "public" ? "Public" : "Private"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-medium border rounded-full px-2 py-0.5 ${meta.color}`}
                        >
                          {meta.icon}
                          {meta.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-[11px] text-gray-500">
                        {project.owner?.username && (
                          <span>Owner: <strong className="text-gray-400">{project.owner.username}</strong></span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <LuClock size={11} />
                          Updated {updated.toLocaleDateString()} at{" "}
                          {updated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <OpenStudioButton project={project} />
                      <DeleteProjectButton projectId={project._id} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </DefaultLayout>
  );
}
