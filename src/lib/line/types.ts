export type LineActionType =
  | "create_block"
  | "update_block"
  | "delete_block"
  | "create_project"
  | "update_project"
  | "delete_project"
  | "update_profile"
  | "update_skills"
  | "create_experience"
  | "update_experience"
  | "delete_experience"
  | "create_photo"
  | "update_photo"
  | "delete_photo"
  | "edit_focus";

export type FocusEntityType =
  | "project"
  | "block"
  | "profile"
  | "skill_group"
  | "experience"
  | "photo";

export interface DiffEntry {
  label: string;
  before: string;
  after: string;
}

/* ── Block payloads ─────────────────────────────────────────────────── */

export interface BlockDraftPayload {
  tag: string;
  date: string;
  title: string;
  body: string;
}

export interface BlockUpdatePayload {
  blockId: string;
  blockTitle: string;
  tag?: string | null;
  date?: string | null;
  title?: string | null;
  body?: string | null;
  diffs?: DiffEntry[];
}

export interface BlockDeletePayload {
  blockId: string;
  title: string;
  tag: string;
  date: string;
  bodyPreview: string;
}

/* ── Project payloads ───────────────────────────────────────────────── */

export interface ProjectDraftPayload {
  title: string;
  description: string;
  longDescription?: string | null;
  status: "planning" | "in-progress" | "completed";
  tags: string[];
  startDate: string;
  endDate?: string | null;
  featured: boolean;
  githubUrl?: string | null;
  liveUrl?: string | null;
  demoUrl?: string | null;
}

export interface ProjectUpdatePayload {
  projectId: string;
  projectTitle: string;
  title?: string | null;
  description?: string | null;
  longDescription?: string | null;
  status?: "planning" | "in-progress" | "completed" | null;
  tags?: string[] | null;
  startDate?: string | null;
  endDate?: string | null;
  featured?: boolean | null;
  githubUrl?: string | null;
  liveUrl?: string | null;
  demoUrl?: string | null;
  clearGithubUrl?: boolean;
  clearLiveUrl?: boolean;
  clearDemoUrl?: boolean;
  clearEndDate?: boolean;
  diffs?: DiffEntry[];
}

export interface ProjectDeletePayload {
  projectId: string;
  title: string;
  status: string;
  tags: string[];
  descriptionPreview: string;
}

/* ── Profile / Skills / Experience payloads ─────────────────────────── */

export interface ProfileUpdatePayload {
  name?: string | null;
  title?: string | null;
  description?: string | null;
  university?: string | null;
  degree?: string | null;
  location?: string | null;
  photoCaption?: string | null;
  diffs?: DiffEntry[];
}

export type SkillUpdateMode =
  | "add_items"
  | "remove_items"
  | "replace_items"
  | "create_category"
  | "delete_category";

export interface SkillUpdatePayload {
  mode: SkillUpdateMode;
  skillGroupId?: string | null;
  category: string;
  items: string[];
  beforeItems?: string[];
  diffs?: DiffEntry[];
}

export interface ExperienceDraftPayload {
  year: string;
  role: string;
  company: string;
  desc: string;
}

export interface ExperienceUpdatePayload {
  experienceId: string;
  experienceLabel: string;
  year?: string | null;
  role?: string | null;
  company?: string | null;
  desc?: string | null;
  diffs?: DiffEntry[];
}

export interface ExperienceDeletePayload {
  experienceId: string;
  year: string;
  role: string;
  company: string;
}

/* ── Photo payloads ─────────────────────────────────────────────────── */

export interface PhotoDraftPayload {
  src: string;
  storageFilename: string;
  alt: string;
  caption: string;
  inSlideshow: boolean;
}

export interface PhotoUpdatePayload {
  photoId: string;
  src: string;
  currentCaption: string;
  alt?: string | null;
  caption?: string | null;
  inSlideshow?: boolean | null;
  diffs?: DiffEntry[];
}

export interface PhotoDeletePayload {
  photoId: string;
  src: string;
  caption: string;
  alt: string;
  inSlideshow: boolean;
}

/* ── Focus context payload (when user taps "Edit" on a Carousel card) ─ */

export interface EditFocusPayload {
  entity: FocusEntityType;
  entityId: string;
  label: string;
}

export type PendingPayload =
  | BlockDraftPayload
  | BlockUpdatePayload
  | BlockDeletePayload
  | ProjectDraftPayload
  | ProjectUpdatePayload
  | ProjectDeletePayload
  | ProfileUpdatePayload
  | SkillUpdatePayload
  | ExperienceDraftPayload
  | ExperienceUpdatePayload
  | ExperienceDeletePayload
  | PhotoDraftPayload
  | PhotoUpdatePayload
  | PhotoDeletePayload
  | EditFocusPayload;

/* ── LINE Webhook & Message types ───────────────────────────────────── */

export interface LineWebhookEvent {
  type: string;
  replyToken?: string;
  source?: {
    type?: string;
    userId?: string;
    groupId?: string;
    roomId?: string;
  };
  message?: {
    id: string;
    type: string;
    text?: string;
  };
  postback?: {
    data: string;
  };
}

export interface LineWebhookBody {
  destination?: string;
  events?: LineWebhookEvent[];
}

export type LineMessage =
  | { type: "text"; text: string }
  | { type: "flex"; altText: string; contents: Record<string, unknown> };
