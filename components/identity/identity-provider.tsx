"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { TeamMember } from "@/lib/queries/team";

const STORAGE_KEY = "crewboard.profile";
const CHANGE_EVENT = "crewboard:profile-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

const readStoredId = () => window.localStorage.getItem(STORAGE_KEY);
const readStoredIdOnServer = () => null;
const isClient = () => true;
const isServer = () => false;

type Identity = {
  team: TeamMember[];
  /** Who is using the app right now (stand-in for login). Null only if the team is empty. */
  me: TeamMember | null;
  /** False during server render / first paint, before we've read the saved choice. */
  ready: boolean;
  setMe: (profileId: string) => void;
};

const IdentityContext = createContext<Identity | null>(null);

export function IdentityProvider({ team, children }: { team: TeamMember[]; children: ReactNode }) {
  const storedId = useSyncExternalStore(subscribe, readStoredId, readStoredIdOnServer);
  const ready = useSyncExternalStore(subscribe, isClient, isServer);

  const setMe = useCallback((profileId: string) => {
    window.localStorage.setItem(STORAGE_KEY, profileId);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const value = useMemo<Identity>(
    () => ({ team, me: team.find((m) => m.id === storedId) ?? team[0] ?? null, ready, setMe }),
    [team, storedId, ready, setMe],
  );

  return <IdentityContext.Provider value={value}>{children}</IdentityContext.Provider>;
}

export function useIdentity(): Identity {
  const ctx = useContext(IdentityContext);
  if (!ctx) throw new Error("useIdentity must be used inside <IdentityProvider>");
  return ctx;
}
