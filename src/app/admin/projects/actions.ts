"use server";

import { db } from "@/lib/db";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { requireAdmin } from "@/lib/auth";

export async function getProjects() {
  return db.project.findMany({ orderBy: { createdAt: "desc" } });
}

export async function createProject(data: {
  title: string;
  description: string;
  status: string;
  tags: string[];
  startDate: string;
  featured: boolean;
  githubUrl?: string | null;
  liveUrl?: string | null;
}) {
  await requireAdmin();
  const project = await db.project.create({ data });
  updateTag(CACHE_TAGS.projects);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin/projects");
  return project;
}

export async function updateProject(
  id: string,
  data: {
    title: string;
    description: string;
    status: string;
    tags: string[];
    startDate: string;
    featured: boolean;
    githubUrl?: string | null;
    liveUrl?: string | null;
  }
) {
  await requireAdmin();
  const project = await db.project.update({ where: { id }, data });
  updateTag(CACHE_TAGS.projects);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  revalidatePath("/admin/projects");
  return project;
}

export async function deleteProject(id: string) {
  await requireAdmin();
  await db.project.delete({ where: { id } });
  updateTag(CACHE_TAGS.projects);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin/projects");
}
