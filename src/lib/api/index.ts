import { useAuthStore } from "../store/authStore";
import { BASE_URL } from "../defaultValues";

const getAuthHeaders = () => {
    return useAuthStore.getState().getAuthHeaders();
};

const request = async (
    url: string,
    options: RequestInit = {}
) => {
    const res = await fetch(`${BASE_URL}${url}`, {
        headers: {
            ...(options.headers || {}),
            ...getAuthHeaders(),
        },
        ...options,
    });

    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
};

const requestJSON = async (
    url: string,
    method: string,
    body?: any
) => {
    return request(url, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
        },
        body: body ? JSON.stringify(body) : undefined,
    });
};

/* ✅ AUTH */
export const signup = (data: { username: string; email: string; password: string; }) => requestJSON("/auth/signup", "POST", data);
export const login = (data: { email: string; password: string; }) => requestJSON("/auth/login", "POST", data);
export const getMe = () => request("/auth/me");
export const updateUser = (data: any) => requestJSON("/auth/user", "PUT", data);
export const deleteUser = () => request("/auth/user", { method: "DELETE" });

/* ✅ PROJECT */
export const createProject = (data: { name: string; }) => requestJSON("/projects", "POST", data);
export const getProjects = () => request("/projects");
export const getProject = (projectId: string) => request(`/projects/${projectId}`);
export const getPublicProject = (search = "") => request(`/projects/public?search=${encodeURIComponent(search)}`);
export const forkProject = (projectId: string) => request(`/projects/fork/${projectId}`, { method: "POST", });
export const updateProject = (projectId: string, data: any) => requestJSON(`/projects/${projectId}`, "PUT", data);
export const deleteProject = (projectId: string) =>
    request(`/projects/${projectId}`, {
        method: "DELETE",
    });

/* ✅ BRANCH */
export const getBranches = (projectId: string) => request(`/branch/${projectId}`);
export const createBranch = (projectId: string, data: { name: string, fromBranchId?: string }) => requestJSON(`/branch/${projectId}`, "POST", data);
export const deleteBranch = (branchId: string) => request(`/branch/${branchId}`, { method: "DELETE" });
export const pullLatest = (branchId: string) => request(`/branch/${branchId}/pull`);

/* ✅ COMMIT */
export const createCommit = (
    branchId: string, data: { state: any; message?: string; lastKnownVersion?: number; }
) => requestJSON(`/commit/${branchId}`, "POST", data);
export const getCommits = (branchId: string) => request(`/commit/branches/${branchId}/commits`);
export const getCommit = (commitId: string) => request(`/commits/${commitId}`);
export const deleteCommit = (commitId: string) => request(`/commits/${commitId}`, { method: "DELETE", });
export const revertCommit = (commitId: string) => request(`/commits/${commitId}/revert`, { method: "POST", });

/* ✅ AI GENERATION */
export const generateImage = async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/generate`, {
        method: "POST",
        headers: {
            ...getAuthHeaders(),
        },
        body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Generation failed");
    }
    return data;
};

/* ✅ CENTRALIZED MODEL MANAGEMENT */
export const getModels = (category?: string) =>
    request(`/models${category ? `?category=${category}` : ""}`);
export const enhancePrompt = (data: { prompt: string; modality?: string; style?: string }) =>
    requestJSON("/models/enhance-prompt", "POST", data);

/* ✅ VIDEO GENERATION */
export const generateVideo = async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/video/generate`, {
        method: "POST",
        headers: {
            ...getAuthHeaders(),
        },
        body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Video generation failed");
    }
    return data;
};
export const getVideoHistory = (projectId?: string) =>
    request(`/video/history${projectId ? `?projectId=${projectId}` : ""}`);
export const deleteVideoAsset = (id: string) =>
    request(`/video/${id}`, { method: "DELETE" });

/* ✅ MUSIC GENERATION (LYRIA) */
export const generateMusic = (data: {
    prompt: string;
    modelName?: string;
    genre?: string;
    mood?: string;
    duration?: number;
    instruments?: string;
    vocalOption?: string;
    lyrics?: string;
    projectId?: string;
    deepAnalysis?: boolean;
}) => requestJSON("/music/generate", "POST", data);
export const getMusicHistory = (projectId?: string) =>
    request(`/music/history${projectId ? `?projectId=${projectId}` : ""}`);
export const deleteMusicAsset = (id: string) =>
    request(`/music/${id}`, { method: "DELETE" });

/* ✅ TEXT TO AUDIO (TTS) */
export const generateTTS = (data: {
    text: string;
    modelName?: string;
    voice?: string;
    language?: string;
    speechStyle?: string;
    speed?: number;
    projectId?: string;
    deepAnalysis?: boolean;
}) => requestJSON("/tts/generate", "POST", data);

/* ✅ DETECT ERROR / DEFECT INSPECTION */
export const analyzeDefects = async (formData: FormData) => {
    const res = await fetch(`${BASE_URL}/inspect/analyze`, {
        method: "POST",
        headers: {
            ...getAuthHeaders(),
        },
        body: formData,
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Defect analysis failed");
    }
    return data;
};
export const getInspectionReports = (projectId?: string) =>
    request(`/inspect/reports${projectId ? `?projectId=${projectId}` : ""}`);
export const getInspectionReportByImage = (imageId: string) =>
    request(`/inspect/reports/by-image/${encodeURIComponent(imageId)}`);
export const getInspectionReport = (id: string) =>
    request(`/inspect/reports/${id}`);
export const deleteInspectionReport = (id: string) =>
    request(`/inspect/reports/${id}`, { method: "DELETE" });

/* ✅ IMAGE SEGMENTATION & QUALITY VERIFICATION */
export const segmentImage = (data: { imageUrl?: string }) =>
    requestJSON("/generate/segment", "POST", data);
export const verifyImageQuality = (data: { imageUrl: string; prompt?: string }) =>
    requestJSON("/generate/verify-quality", "POST", data);
export const editSegment = (data: {
    baseImageUrl: string;
    segmentId: string;
    segmentLabel?: string;
    editPrompt: string;
    projectId?: string;
    modelName?: string;
}) => requestJSON("/generate/edit-segment", "POST", data);

/* ✅ UNIFIED PROJECT ASSETS */
export const getProjectAssets = (projectId: string) =>
    request(`/assets/project/${projectId}`);
export const updateProjectAsset = (id: string, data: { title: string }) =>
    requestJSON(`/assets/${id}`, "PUT", data);
export const deleteProjectAsset = (id: string) =>
    request(`/assets/${id}`, { method: "DELETE" });

/* ✅ INVITES */
export const sendInvite = (projectId: string, data: { email: string }) => requestJSON(`/invite/${projectId}`, "POST", data);
export const acceptInvite = (inviteId: string) => request(`/invite/accept/${inviteId}`, { method: "POST", });
export const rejectInvite = (inviteId: string) => request(`/invite/reject/${inviteId}`, { method: "POST", });
export const cancelInvite = (inviteId: string) => request(`/invites/${inviteId}`, { method: "DELETE", });
export const getInvites = () => request(`/invites`);
export const removeCollaborator = (projectId: string, userId: string) =>
    request(`/invite/remove_collaborator/${projectId}/id/${userId}`, { method: "DELETE", });
export const getCollaborators = (projectId: string) => request(`/invite/project_collaborators/${projectId}`);

/* ✅ NOTIFICATIONS */
export const getNotifications = () => request(`/notification`);
export const getUnreadCount = () => request(`/notifications/unread/count`);
export const markAsRead = (id: string) => request(`/notification/${id}/read`, { method: "PUT", });
export const markAllRead = () => request(`/notification/read/all`, { method: "PUT", });
export const deleteNotification = (id: string) => request(`/notifications/${id}`, { method: "DELETE", });
export const deleteAllNotifications = () => request(`/notifications`, { method: "DELETE", });

/* ✅ PULL REQUESTS */
export const createPR = (data: {
    projectId: string;
    fromBranchId: string;
    toBranchId: string;
    title: string;
}) => requestJSON("/pull_request", "POST", data);
export const getPRs = (projectId: string) => request(`/pull_request/${projectId}/all`);
export const acceptPR = (id: string) => request(`/pull_request/accept/${id}`, { method: "POST", });
export const rejectPR = (id: string) => request(`/pull_request/reject/${id}`, { method: "POST", });
