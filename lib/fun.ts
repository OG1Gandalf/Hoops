import { toast } from "sonner";

export const XP_EVENT = "hoops:xp";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Confetti burst (skipped for people who prefer reduced motion). */
export async function confettiBurst() {
  if (prefersReducedMotion()) return;
  const { default: confetti } = await import("canvas-confetti");
  const colors = ["#7C3AED", "#EC4899", "#38BDF8", "#F59E0B", "#22C55E"];
  confetti({ particleCount: 90, spread: 70, origin: { y: 0.65 }, colors, disableForReducedMotion: true });
  window.setTimeout(() => {
    confetti({ particleCount: 40, angle: 60, spread: 55, origin: { x: 0, y: 0.7 }, colors, disableForReducedMotion: true });
    confetti({ particleCount: 40, angle: 120, spread: 55, origin: { x: 1, y: 0.7 }, colors, disableForReducedMotion: true });
  }, 180);
}

/** A task moved into a "done" column: confetti, a toast and a floating "+XP". */
export function celebrateTaskDone(taskKey: string, xp = 10) {
  void confettiBurst();
  toast.success(`Nice! ${taskKey} shipped 🚀`);
  window.dispatchEvent(new CustomEvent<number>(XP_EVENT, { detail: xp }));
}
