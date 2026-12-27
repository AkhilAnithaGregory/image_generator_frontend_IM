import React, { useState, useEffect } from "react";
import * as api from "@/lib/api";
import { toast } from "sonner";
import { LuPlus, LuDownload, LuUpload, LuLoader, LuTriangleAlert } from "react-icons/lu";
import { PiTreeStructure } from "react-icons/pi";

export interface SyncProjectOption {
  _id: string;
  name: string;
  type?: string;
  liveBranch?: string;
}

interface ProjectSyncBarProps {
  selectedProjectId: string;
  projects: SyncProjectOption[];
  onSelectProject: (projectId: string) => void;
  onNewProject: () => void;
  onOpenAssetTree: () => void;
  accentClass?: string;
  /** Current state snapshot to push when clicking Push */
  getSnapshotState?: () => Record<string, unknown>;
  /** Called when Pull fetches remote state */
  onPulledState?: (state: Record<string, unknown>) => void;
  /** Optional extra link (e.g. Branches & share) */
  extraAction?: React.ReactNode;
}

export const ProjectSyncBar: React.FC<ProjectSyncBarProps> = ({
  selectedProjectId,
  projects,
  onSelectProject,
  onNewProject,
  onOpenAssetTree,
  accentClass = "text-purple-400 bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/20",
  getSnapshotState,
  onPulledState,
  extraAction,
}) => {
  const [lastKnownVersion, setLastKnownVersion] = useState<number | undefined>(undefined);
  const [remoteVersion, setRemoteVersion] = useState<number | undefined>(undefined);
  const [isSyncing, setIsSyncing] = useState(false);

  const selectedProject = projects.find((p) => p._id === selectedProjectId);
  const branchId = selectedProject?.liveBranch;
  const hasConflict =
    remoteVersion != null && lastKnownVersion != null && remoteVersion > lastKnownVersion;

  useEffect(() => {
    setLastKnownVersion(undefined);
    setRemoteVersion(undefined);
    if (!branchId) return;
    let active = true;
    api
      .pullLatest(branchId)
      .then((data) => {
        if (!active) return;
        setLastKnownVersion(data.version);
        setRemoteVersion(data.version);
      })
      .catch(() => {
        // Ignore initial version check errors
      });
    return () => {
      active = false;
    };
  }, [branchId]);

  const handlePull = async () => {
    if (!branchId) {
      toast.error("Select a project with an active branch to pull");
      return;
    }
    try {
      setIsSyncing(true);
      const data = await api.pullLatest(branchId);
      setLastKnownVersion(data.version);
      setRemoteVersion(data.version);
      if (onPulledState && data.state) {
        onPulledState(data.state);
      }
      toast.success(`Pulled latest version (v${data.version})`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Pull failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePush = async () => {
    if (!branchId) {
      toast.error("Select a project first to push changes");
      return;
    }
    try {
      setIsSyncing(true);
      const snapshot = getSnapshotState ? getSnapshotState() : {};
      const res = await api.createCommit(branchId, {
        message: `Update ${selectedProject?.type || "project"} snapshot`,
        state: snapshot,
        lastKnownVersion,
      });
      const nextVersion = res?.commit?.version ?? (lastKnownVersion != null ? lastKnownVersion + 1 : 1);
      setLastKnownVersion(nextVersion);
      setRemoteVersion(nextVersion);
      toast.success(`Pushed v${nextVersion} to ${selectedProject?.name}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Push failed";
      if (msg.toLowerCase().includes("conflict") || msg.toLowerCase().includes("version") || msg.toLowerCase().includes("newer")) {
        toast.error("Conflict detected: remote branch has newer changes. Click Pull to sync first.");
        api
          .pullLatest(branchId)
          .then((d) => setRemoteVersion(d.version))
          .catch(() => {});
      } else {
        toast.error(msg);
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="px-5 pt-5 pb-3 border-b border-white/6 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-gray-500">
          Project
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onNewProject}
            title="Start a fresh project"
            className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-md transition-colors cursor-pointer"
          >
            <LuPlus className="w-3 h-3" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={onOpenAssetTree}
            className={`flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-medium border rounded-md transition-colors cursor-pointer ${accentClass}`}
          >
            <PiTreeStructure className="w-3 h-3" />
            <span>Asset Tree</span>
          </button>
          {extraAction}
        </div>
      </div>

      <select
        value={selectedProjectId || ""}
        onChange={(e) => onSelectProject(e.target.value)}
        className="w-full p-2.5 bg-white/4 border border-white/8 rounded-xl text-white text-sm outline-none focus:border-white/15 cursor-pointer"
      >
        <option value="" className="bg-[#0f1219]">
          Select a project
        </option>
        {projects.map((p) => (
          <option key={p._id} value={p._id} className="bg-[#0f1219]">
            {p.name}
          </option>
        ))}
      </select>

      {selectedProjectId && branchId && (
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
            <span>{lastKnownVersion != null ? `v${lastKnownVersion}` : "Synced"}</span>
            {hasConflict && (
              <span className="flex items-center gap-1 text-amber-400 font-medium">
                <LuTriangleAlert className="w-3 h-3" />
                Remote v{remoteVersion}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePull}
              disabled={isSyncing}
              title="Pull latest from branch"
              className={`flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer disabled:opacity-50 ${
                hasConflict
                  ? "bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30"
                  : "bg-white/4 border-white/8 text-gray-300 hover:bg-white/8"
              }`}
            >
              {isSyncing ? <LuLoader className="w-3 h-3 animate-spin" /> : <LuDownload className="w-3 h-3" />}
              <span>Pull</span>
            </button>
            <button
              type="button"
              onClick={handlePush}
              disabled={isSyncing}
              title="Push snapshot to branch"
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-300 hover:bg-blue-600/30 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isSyncing ? <LuLoader className="w-3 h-3 animate-spin" /> : <LuUpload className="w-3 h-3" />}
              <span>Push</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
