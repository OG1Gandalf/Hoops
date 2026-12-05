"use client";

import { useEffect, useState } from "react";
import { useIdentity } from "@/components/identity/identity-provider";
import { getBrowserSupabase } from "@/lib/supabase/browser";

export type Viewer = { id: string; name: string; avatarUrl: string | null; typing: boolean };

type PresenceState = { id: string; name: string; avatarUrl: string | null; typing: boolean };

/**
 * Who else is looking at the same board / task right now (Supabase Realtime presence).
 * `setTyping` lets the comment box broadcast "…is typing".
 */
export function usePresence(topic: string | null) {
  const { me } = useIdentity();
  const [viewers, setViewers] = useState<Viewer[]>([]);
  const [setTyping, setSetTyping] = useState<(typing: boolean) => void>(() => () => {});

  const meId = me?.id ?? null;
  const meName = me?.full_name ?? "";
  const meAvatar = me?.avatar_url ?? null;

  useEffect(() => {
    if (!topic || !meId) return;
    const supabase = getBrowserSupabase();
    const channel = supabase.channel(`presence:${topic}`, { config: { presence: { key: meId } } });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<PresenceState>();
        const others: Viewer[] = [];
        for (const [key, entries] of Object.entries(state)) {
          if (key === meId) continue;
          const latest = entries[entries.length - 1];
          if (latest) others.push({ id: key, name: latest.name, avatarUrl: latest.avatarUrl, typing: latest.typing });
        }
        setViewers(others);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ id: meId, name: meName, avatarUrl: meAvatar, typing: false });
        }
      });

    setSetTyping(() => (typing: boolean) => {
      void channel.track({ id: meId, name: meName, avatarUrl: meAvatar, typing });
    });

    return () => {
      setViewers([]);
      setSetTyping(() => () => {});
      void supabase.removeChannel(channel);
    };
  }, [topic, meId, meName, meAvatar]);

  return { viewers, setTyping };
}
