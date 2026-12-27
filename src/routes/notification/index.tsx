import { useState } from "react";
import DefaultLayout from "@/lib/layouts/defaultLayout";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import * as api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  LuBell,
  LuCheck,
  LuCheckCheck,
  LuX,
  LuGitPullRequest,
  LuUserPlus,
  LuClock,
} from "react-icons/lu";
import { toast } from "sonner";

export const Route = createFileRoute("/notification/")({
  component: NotificationsPage,
});

function NotificationsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: api.getNotifications,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const markAllMutation = useMutation({
    mutationFn: api.markAllRead,
    onSuccess: () => {
      toast.success("All notifications marked as read");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const acceptMutation = useMutation({
    mutationFn: (inviteId: string) => api.acceptInvite(inviteId),
    onSuccess: () => {
      toast.success("Invitation accepted");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err: any) => toast.error(err.message || "Failed to accept invite"),
  });

  const rejectMutation = useMutation({
    mutationFn: (inviteId: string) => api.rejectInvite(inviteId),
    onSuccess: () => {
      toast.info("Invitation declined");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (err: any) => toast.error(err.message || "Failed to decline invite"),
  });

  const unreadCount = notifications.filter((n: any) => !n.isRead).length;
  const visible =
    filter === "unread"
      ? notifications.filter((n: any) => !n.isRead)
      : notifications;

  if (isLoading) {
    return (
      <DefaultLayout>
        <div className="flex items-center justify-center h-full text-gray-400">
          <Spinner className="size-5" />
          <span className="ml-2 text-sm">Loading notifications…</span>
        </div>
      </DefaultLayout>
    );
  }

  return (
    <DefaultLayout>
      <div className="h-full w-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/8">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <LuBell size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[25px] font-bold tracking-tight text-white">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center bg-white/3 border border-white/8 rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => setFilter("all")}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filter === "all" ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFilter("unread")}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    filter === "unread" ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
                  }`}
                >
                  Unread
                </button>
              </div>

              {unreadCount > 0 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => markAllMutation.mutate()}
                  disabled={markAllMutation.isPending}
                  className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-xs gap-1.5 cursor-pointer"
                >
                  <LuCheckCheck size={14} />
                  <span>{markAllMutation.isPending ? "Updating..." : "Mark all read"}</span>
                </Button>
              )}
            </div>
          </div>

          {/* Notification Feed */}
          <div className="rounded-2xl border border-white/8 bg-[#0c0f18]/80 divide-y divide-white/6 overflow-hidden shadow-xl">
            {visible.length === 0 ? (
              <div className="py-16 text-center space-y-2">
                <LuBell size={28} className="mx-auto text-gray-600" />
                <p className="text-sm text-gray-400 font-medium">
                  {filter === "unread" ? "You're all caught up!" : "No notifications yet"}
                </p>
                <p className="text-xs text-gray-600">
                  Invites and pull request activity will appear here.
                </p>
              </div>
            ) : (
              visible.map((n: any) => {
                const isUnread = !n.isRead;
                const isInvite = n.type === "PROJECT_INVITE";
                const isPR = String(n.type || "").includes("PULL_REQUEST");

                return (
                  <div
                    key={n._id}
                    className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                      isUnread
                        ? "bg-blue-500/5 border-l-2 border-l-blue-500"
                        : "hover:bg-white/2"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div
                        className={`p-2 rounded-xl border shrink-0 mt-0.5 ${
                          isInvite
                            ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                            : isPR
                            ? "bg-purple-500/10 border-purple-500/20 text-purple-400"
                            : "bg-blue-500/10 border-blue-500/20 text-blue-400"
                        }`}
                      >
                        {isInvite ? (
                          <LuUserPlus size={16} />
                        ) : isPR ? (
                          <LuGitPullRequest size={16} />
                        ) : (
                          <LuBell size={16} />
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {isUnread && (
                            <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                          )}
                          <p className="text-sm text-gray-100 leading-snug">
                            {n.message}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-gray-500">
                          <span className="font-mono px-2 py-0.5 rounded-full bg-white/3 border border-white/8 text-gray-400 text-[10px]">
                            {n.type}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <LuClock size={11} />
                            {new Date(n.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {isInvite && n.data?.inviteId && (
                        <>
                          <Button
                            size="sm"
                            onClick={() => acceptMutation.mutate(n.data.inviteId)}
                            disabled={acceptMutation.isPending}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs gap-1 cursor-pointer"
                          >
                            <LuCheck size={13} />
                            <span>Accept</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => rejectMutation.mutate(n.data.inviteId)}
                            disabled={rejectMutation.isPending}
                            className="text-xs gap-1 cursor-pointer"
                          >
                            <LuX size={13} />
                            <span>Decline</span>
                          </Button>
                        </>
                      )}

                      {isUnread && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={markReadMutation.isPending}
                          onClick={() => markReadMutation.mutate(n._id)}
                          className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-xs cursor-pointer"
                        >
                          Mark read
                        </Button>
                      )}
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
