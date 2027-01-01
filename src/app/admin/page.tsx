import { db } from "@/lib/db";
import AdminOverviewClient from "./overview-client";

export default async function AdminOverviewPage() {
  const [
    total,
    inProgress,
    planning,
    completed,
    featured,
    blockCount,
    photoCount,
    slideshowCount,
    skillGroupCount,
    experienceCount,
    recentProjects,
    recentBlocks,
  ] = await Promise.all([
    db.project.count(),
    db.project.count({ where: { status: "in-progress" } }),
    db.project.count({ where: { status: "planning" } }),
    db.project.count({ where: { status: "completed" } }),
    db.project.count({ where: { featured: true } }),
    db.block.count(),
    db.photo.count(),
    db.photo.count({ where: { inSlideshow: true } }),
    db.skillGroup.count(),
    db.experience.count(),
    db.project.findMany({
      orderBy: { updatedAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        status: true,
        startDate: true,
        featured: true,
        tags: true,
      },
    }),
    db.block.findMany({
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        tag: true,
        title: true,
        date: true,
      },
    }),
  ]);

  return (
    <AdminOverviewClient
      projectStats={{ total, inProgress, planning, completed, featured }}
      contentStats={{
        blocks: blockCount,
        photos: photoCount,
        slideshow: slideshowCount,
        skillGroups: skillGroupCount,
        experience: experienceCount,
      }}
      recentProjects={recentProjects}
      recentBlocks={recentBlocks}
    />
  );
}
