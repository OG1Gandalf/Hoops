import type { Platform, StatusCategory, TaskPriority, TaskType } from "@/lib/types";

export const TASK_TYPES: Record<TaskType, { label: string; emoji: string }> = {
  reel: { label: "Reel", emoji: "🎞️" },
  post: { label: "Post", emoji: "🖼️" },
  carousel: { label: "Carousel", emoji: "🗂️" },
  story: { label: "Story", emoji: "⏱️" },
  ad_campaign: { label: "Ad Campaign", emoji: "📣" },
  shoot: { label: "Shoot", emoji: "🎥" },
  edit: { label: "Edit", emoji: "✂️" },
  design: { label: "Design", emoji: "🎨" },
  copywriting: { label: "Copywriting", emoji: "✍️" },
  meeting: { label: "Meeting", emoji: "🗓️" },
  admin: { label: "Admin", emoji: "📎" },
  other: { label: "Other", emoji: "✨" },
};

export const PRIORITIES: Record<TaskPriority, { label: string; emoji: string }> = {
  urgent: { label: "Urgent", emoji: "🔴" },
  high: { label: "High", emoji: "🟠" },
  medium: { label: "Medium", emoji: "🟡" },
  low: { label: "Low", emoji: "🟢" },
};

/** Soft chip colours per workflow category (todo = sky, in progress = amber, review = pink, done = green). */
export const CATEGORY_CHIP: Record<StatusCategory, string> = {
  todo: "bg-todo/15 text-foreground ring-1 ring-todo/40",
  in_progress: "bg-progress/20 text-foreground ring-1 ring-progress/50",
  review: "bg-review/15 text-foreground ring-1 ring-review/40",
  done: "bg-done/15 text-foreground ring-1 ring-done/40",
};

export const PLATFORMS: Record<Platform, { label: string; emoji: string }> = {
  instagram: { label: "Instagram", emoji: "📸" },
  facebook: { label: "Facebook", emoji: "👍" },
  youtube: { label: "YouTube", emoji: "▶️" },
  linkedin: { label: "LinkedIn", emoji: "💼" },
  google_ads: { label: "Google Ads", emoji: "🔍" },
  meta_ads: { label: "Meta Ads", emoji: "📣" },
  other: { label: "Other", emoji: "🌐" },
};
