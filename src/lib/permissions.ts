import type { Role } from "./constants";

/** Shared by the API (enforcement) and the UI (hiding controls that would be rejected). */
export function canEditTask(
  user: { id: string; role: Role },
  task: { assigneeId: string | null; createdById: string | null },
) {
  return user.role === "admin" || task.assigneeId === user.id || task.createdById === user.id;
}
