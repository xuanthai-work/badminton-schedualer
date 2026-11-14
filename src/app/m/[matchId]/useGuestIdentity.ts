"use client";

import { useEffect, useState } from "react";

export type Identity = { id: string; name: string; secret?: string };

export const IDENTITY_KEY = "badminton_guest_identity";

export function newGuestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function useGuestIdentity() {
  const [identity, setIdentity] = useState<Identity | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(IDENTITY_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as Identity;
        if (stored?.id && stored?.name) {
          queueMicrotask(() => setIdentity(stored));
        }
      }
    } catch {
      /* ignore malformed identity */
    }
  }, []);

  const saveIdentity = (next: Identity) => {
    setIdentity(next);
    try {
      window.localStorage.setItem(IDENTITY_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — keep in-memory only */
    }
  };

  const clearIdentity = () => {
    try {
      window.localStorage.removeItem(IDENTITY_KEY);
    } catch {
      /* ignore */
    }
    setIdentity(null);
  };

  return { identity, saveIdentity, clearIdentity };
}
