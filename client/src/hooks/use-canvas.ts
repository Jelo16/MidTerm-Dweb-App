import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useCanvasSettings() {
  return useQuery({
    queryKey: [api.canvas.getSettings.path],
    queryFn: async () => {
      const res = await fetch(api.canvas.getSettings.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch canvas settings");
      return res.json();
    },
  });
}

export function useSaveCanvasSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { canvasDomain: string; canvasApiToken: string }) => {
      const res = await fetch(api.canvas.saveSettings.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to save settings");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.canvas.getSettings.path] });
    },
  });
}

export function useTestCanvasConnection() {
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.canvas.testConnection.path, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to test connection");
      return res.json();
    },
  });
}

export function useSyncCanvasCourses() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.canvas.syncCourses.path, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to sync courses");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.subjects.list.path] });
    },
  });
}

export function useSyncCanvasAssignments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (canvasCourseId: number) => {
      const url = buildUrl(api.canvas.syncAssignments.path, { courseId: canvasCourseId });
      const res = await fetch(url, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to sync assignments");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.assignments.list.path] });
    },
  });
}

export function useSubmitToCanvas() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ assignmentId, content, submissionType }: { assignmentId: number; content: string; submissionType: 'text' | 'url' }) => {
      const url = buildUrl(api.canvas.submitToCanvas.path, { assignmentId });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, submissionType }),
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed to submit to Canvas");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.assignments.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.get.path] });
    },
  });
}
