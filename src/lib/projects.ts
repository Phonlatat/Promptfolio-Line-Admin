import type { Project } from "@prisma/client";

export type ProjectStatus = "planning" | "in-progress" | "completed";
export type { Project };

// Warm editorial minimal badges (shared cleanly across public + admin)
export const statusConfig: Record<ProjectStatus, { label: string; color: string; dot: string }> = {
  planning: {
    label: "วางแผน",
    color: "bg-[#efe9dd] text-stone-600 border border-[#dfd6c5]",
    dot: "bg-stone-400",
  },
  "in-progress": {
    label: "กำลังพัฒนา",
    color: "bg-amber-900/10 text-amber-900 border border-amber-800/20",
    dot: "bg-amber-700",
  },
  completed: {
    label: "เสร็จแล้ว",
    color: "bg-emerald-900/8 text-emerald-800 border border-emerald-800/20",
    dot: "bg-emerald-600",
  },
};

export const darkStatusConfig = statusConfig;
