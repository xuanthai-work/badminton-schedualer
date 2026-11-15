"use client";

import { useCallback, useEffect, useState } from "react";

export type Identity = { id: string; name: string; secret?: string };

// Danh tính theo từng trận: { [matchId]: Identity }.
const MAP_KEY = "badminton_guest_identities";
// Tên gần nhất, chỉ dùng để gợi ý điền sẵn trong hộp thoại, không tự đăng ký.
const LAST_NAME_KEY = "badminton_guest_last_name";
// Key cũ (một danh tính chung cho mọi trận). Chỉ đọc để chuyển đổi.
const LEGACY_KEY = "badminton_guest_identity";

export function newGuestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

const isIdentity = (value: unknown): value is Identity => {
  const o = value as Identity | null;
  return Boolean(
    o &&
      typeof o === "object" &&
      typeof o.id === "string" &&
      o.id &&
      typeof o.name === "string" &&
      o.name
  );
};

function readMap(): Record<string, Identity> {
  const out: Record<string, Identity> = {};
  try {
    const raw = window.localStorage.getItem(MAP_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      for (const [key, value] of Object.entries(parsed)) {
        if (isIdentity(value)) out[key] = value;
      }
    }
  } catch {
    /* ignore malformed storage */
  }
  return out;
}

// Toàn bộ danh tính đã lưu trên máy (matchId → Identity). Chỉ gọi trong effect/handler (cần window).
export function readAllIdentities(): Record<string, Identity> {
  return readMap();
}

function writeMap(map: Record<string, Identity>) {
  try {
    window.localStorage.setItem(MAP_KEY, JSON.stringify(map));
  } catch {
    /* storage unavailable — keep in-memory only */
  }
}

function readLegacy(): Identity | null {
  try {
    const raw = window.localStorage.getItem(LEGACY_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isIdentity(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readLastName(): string {
  try {
    const stored = window.localStorage.getItem(LAST_NAME_KEY);
    if (stored) return stored;
  } catch {
    /* ignore */
  }
  return readLegacy()?.name ?? "";
}

export default function useGuestIdentity(matchId: string | undefined) {
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [lastName, setLastName] = useState("");

  useEffect(() => {
    if (!matchId) return;
    const found = readMap()[matchId] ?? null;
    const last = readLastName();
    queueMicrotask(() => {
      setIdentity(found);
      setLastName(last);
    });
  }, [matchId]);

  const saveIdentity = useCallback(
    (next: Identity) => {
      setIdentity(next);
      setLastName(next.name);
      if (!matchId) return;
      const map = readMap();
      map[matchId] = next;
      writeMap(map);
      try {
        window.localStorage.setItem(LAST_NAME_KEY, next.name);
      } catch {
        /* ignore */
      }
    },
    [matchId]
  );

  // Xóa danh tính của trận này. Luôn xóa key cũ để không bị "nhận lại" bởi
  // adoptLegacy. forgetName=true: quên luôn tên gợi ý (dùng cho "Không phải tôi").
  const clearIdentity = useCallback(
    (options?: { forgetName?: boolean }) => {
      setIdentity(null);
      if (matchId) {
        const map = readMap();
        delete map[matchId];
        writeMap(map);
      }
      try {
        window.localStorage.removeItem(LEGACY_KEY);
        if (options?.forgetName) {
          window.localStorage.removeItem(LAST_NAME_KEY);
        }
      } catch {
        /* ignore */
      }
      if (options?.forgetName) setLastName("");
    },
    [matchId]
  );

  // Chuyển đổi từ key cũ: chỉ nhận danh tính cũ khi chính guest_id đó đang có
  // trong danh sách của trận này (server xác nhận), tránh gán nhầm sang trận khác.
  const adoptLegacy = useCallback(
    (guestIds: string[]) => {
      if (identity) return;
      const legacy = readLegacy();
      if (legacy && guestIds.includes(legacy.id)) saveIdentity(legacy);
    },
    [identity, saveIdentity]
  );

  return { identity, lastName, saveIdentity, clearIdentity, adoptLegacy };
}
