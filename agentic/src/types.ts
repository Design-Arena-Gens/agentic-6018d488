export type ScriptItemStatus = "pending" | "uploading" | "success" | "error";

export interface ScriptItem {
  id: string;
  script: string;
  title: string;
  hashtags: string[];
  createdAt: string;
  scheduledFor: string;
  status: ScriptItemStatus;
  lastError?: string;
  videoId?: string;
  videoUrl?: string;
}

export interface GenerateScriptPayload {
  niche: string;
  theme?: string;
  callToAction?: string;
  lengthSeconds?: number;
}

export interface UploadRequestPayload {
  script: string;
  title: string;
  hashtags: string[];
}

export interface ScheduleRequestPayload extends UploadRequestPayload {
  scheduledFor: string;
}
