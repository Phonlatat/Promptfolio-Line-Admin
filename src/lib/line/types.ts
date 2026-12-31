export type LineActionType =
  | "create_block"
  | "create_project"
  | "update_project"
  | "create_photo";

export interface BlockDraftPayload {
  tag: string;
  date: string;
  title: string;
  body: string;
}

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
}

export interface PhotoDraftPayload {
  src: string;
  storageFilename: string;
  alt: string;
  caption: string;
  inSlideshow: boolean;
}

export type PendingPayload =
  | BlockDraftPayload
  | ProjectDraftPayload
  | ProjectUpdatePayload
  | PhotoDraftPayload;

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
