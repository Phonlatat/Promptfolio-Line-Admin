"use server";

import { db } from "@/lib/db";
import { revalidatePath, updateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/queries";
import { requireAdmin } from "@/lib/auth";

export async function getBlocks() {
  return db.block.findMany({ orderBy: { createdAt: "desc" } });
}

export async function createBlock(data: {
  tag: string;
  date: string;
  title: string;
  body: string;
}) {
  await requireAdmin();
  const block = await db.block.create({ data });
  updateTag(CACHE_TAGS.blocks);
  revalidatePath("/blocks");
  revalidatePath("/admin/blocks");
  return block;
}

export async function updateBlock(
  id: string,
  data: { tag: string; date: string; title: string; body: string }
) {
  await requireAdmin();
  const block = await db.block.update({ where: { id }, data });
  updateTag(CACHE_TAGS.blocks);
  revalidatePath("/blocks");
  revalidatePath("/admin/blocks");
  return block;
}

export async function deleteBlock(id: string) {
  await requireAdmin();
  await db.block.delete({ where: { id } });
  updateTag(CACHE_TAGS.blocks);
  revalidatePath("/blocks");
  revalidatePath("/admin/blocks");
}
