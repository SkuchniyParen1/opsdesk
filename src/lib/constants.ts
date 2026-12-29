export const ROLES = ["admin", "member"] as const;
export const CUSTOMER_STATUSES = ["lead", "active", "inactive"] as const;
export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_PRIORITIES = ["low", "medium", "high"] as const;

export type Role = (typeof ROLES)[number];
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];
export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const LABELS: Record<Role | CustomerStatus | TaskStatus | TaskPriority, string> = {
  admin: "Admin",
  member: "Member",
  lead: "Lead",
  active: "Active",
  inactive: "Inactive",
  todo: "To do",
  in_progress: "In progress",
  done: "Done",
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const PAGE_SIZE = 10;
