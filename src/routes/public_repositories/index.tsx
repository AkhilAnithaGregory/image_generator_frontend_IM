import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getPublicProject, forkProject } from "@/lib/api";
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import * as Dialog from "@/components/ui/dialog";
import { FaCodeFork } from "react-icons/fa6";
import type { projectType } from "@/lib/types/projectTypes";
import { useAuthStore } from "@/lib/store/authStore";
import { toast } from "sonner";
import {
  LuGlobe,
  LuSearch,
  LuClock,
  LuImage,
  LuVideo,
  LuMusic,
  LuMic,
  LuShieldAlert,
} from "react-icons/lu";

const TYPE_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  image: {
    label: "Image",
    color: "text-blue-300 bg-blue-500/10 border-blue-500/25",
    icon: <LuImage size={12} />,
  },
  video: {
    label: "Video",
    color: "text-purple-300 bg-purple-500/10 border-purple-500/25",
    icon: <LuVideo size={12} />,
  },
  music: {
    label: "Audio",
    color: "text-pink-300 bg-pink-500/10 border-pink-500/25",
    icon: <LuMusic size={12} />,
  },
  "text-to-audio": {
    label: "Speech",
    color: "text-amber-300 bg-amber-500/10 border-amber-500/25",
    icon: <LuMic size={12} />,
  },
  "detect-error": {
    label: "Inspection",
    color: "text-emerald-300 bg-emerald-500/10 border-emerald-500/25",
    icon: <LuShieldAlert size={12} />,
  },
};

export const Route = createFileRoute("/public_repositories/")({
  component: RouteComponent,
});

function RouteComponent() {
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;
  const [selectedProject, setSelectedProject] = useState<projectType | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const { data: publicProjects = [] } = useQuery({
    queryKey: ["public-projects"],
    queryFn: () => getPublicProject(""),
  });

  const filtered = useMemo(() => {
    return publicProjects.filter((p: projectType) => {
      const matchesType = typeFilter === "all" || (p.type || "image") === typeFilter;
      const matchesSearch =
        !search.trim() ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.owner?.username || "").toLowerCase().includes(search.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [publicProjects, typeFilter, search]);

  const handleForkClick = (project: projectType) => {
    if (!isLoggedIn) {
      toast.info("You need to be logged in to fork a project.");
      navigate({ to: "/auth/login" });
    } else {
      setSelectedProject(project);
      setShowDialog(true);
    }
  };

  const confirmFork = async () => {
    if (!selectedProject) return;
    try {
      await forkProject(selectedProject._id);
      toast.success(`Forked "${selectedProject.name}" to your repositories`);
      setShowDialog(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to fork project");
    }
  };

  return (
    <DefaultLayout>
      <div className="h-full w-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <LuGlobe size={22} />
              </div>
              <div>
                <span className="text-[25px] font-bold tracking-tight text-white">
                  Public Repositories
                </span>
              </div>
            </div>
            <span className="text-xs text-gray-400 bg-white/[0.04] px-3 py-1 rounded-full border border-white/[0.08] w-fit font-mono">
              {filtered.length} / {publicProjects.length} repositories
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
                placeholder="Search public repositories or owners..."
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

          {/* GitHub-style Public Repository List */}
          <div className="rounded-2xl border border-white/[0.08] bg-[#0c0f18]/80 divide-y divide-white/[0.06] overflow-hidden shadow-xl">
            {filtered.length === 0 ? (
              <div className="py-16 text-center text-sm text-gray-500">
                No public repositories found.
              </div>
            ) : (
              filtered.map((p: projectType, index: number) => {
                const meta = TYPE_META[p.type || "image"] || TYPE_META.image;
                const created = new Date(p.createdAt);

                return (
                  <div
                    key={p._id || index}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-base font-semibold text-blue-400 truncate">
                          {p.owner?.username || "Anonymous"} / {p.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-gray-300 border border-white/[0.1] bg-white/[0.03] rounded-full px-2 py-0.5">
                          <LuGlobe size={10} className="text-emerald-400" />
                          Public
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-medium border rounded-full px-2 py-0.5 ${meta.color}`}
                        >
                          {meta.icon}
                          {meta.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-[11px] text-gray-500">
                        <span>
                          Owner: <strong className="text-gray-400">{p.owner?.username || "Anonymous"}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <LuClock size={11} />
                          Created {created.toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleForkClick(p)}
                        className="gap-1.5 text-xs bg-white/[0.05] border border-white/[0.1] hover:bg-blue-500/15 hover:border-blue-500/35 hover:text-blue-300 text-gray-200 rounded-xl cursor-pointer"
                      >
                        <FaCodeFork size={12} />
                        <span>Fork</span>
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <Dialog.Dialog open={showDialog} onOpenChange={setShowDialog}>
        <Dialog.DialogContent className="bg-[#0f131d] border border-white/[0.08] text-white max-w-sm rounded-2xl shadow-2xl p-6">
          <Dialog.DialogHeader>
            <Dialog.DialogTitle className="text-base font-semibold text-white">Fork Project</Dialog.DialogTitle>
          </Dialog.DialogHeader>
          <p className="text-xs text-gray-400 my-2">
            Are you sure you want to fork <strong className="text-white">{selectedProject?.name}</strong> to your workspace?
          </p>
          <div className="flex items-center gap-2 justify-end mt-4">
            <Button
              variant="outline"
              size="sm"
              className="text-xs bg-white/4 border-white/[0.08] text-gray-400 hover:text-white rounded-xl"
              onClick={() => setShowDialog(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="text-xs bg-blue-600 hover:bg-blue-500 text-white rounded-xl"
              onClick={confirmFork}
            >
              Yes, Fork
            </Button>
          </div>
        </Dialog.DialogContent>
      </Dialog.Dialog>
    </DefaultLayout>
  );
}
