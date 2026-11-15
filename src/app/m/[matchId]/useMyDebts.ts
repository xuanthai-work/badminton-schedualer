"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPublicMatch } from "@/lib/api/match";
import type { PaymentStatus } from "@/lib/types";
import { readAllIdentities } from "./useGuestIdentity";

export type MyDebt = {
  matchId: string;
  date: string;
  time: string;
  location: string;
  amount: number;
  status: PaymentStatus;
};

type Options = {
  /** Số trận gần nhất tối đa được xét (mặc định 30). */
  maxMatches?: number;
  /** Bỏ qua trận này (trang đang mở đã có dữ liệu của nó). */
  excludeMatchId?: string;
  /** false: chưa chạy (ví dụ chờ dữ liệu trang chính). Mặc định true. */
  enabled?: boolean;
  /** Khoảng tối thiểu (ms) giữa hai lần tự tải lại khi quay lại tab. Mặc định 30000. */
  refreshMinMs?: number;
};

// Trận "xong hẳn": ghi nhớ để không gọi lại. Có hạn dùng để phòng host hoàn tác xác nhận.
const DONE_KEY = "bs.debts.done.v1";
const DONE_TTL_MS = 14 * 24 * 60 * 60 * 1000;

function readDone(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(DONE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object") return {};
    const now = Date.now();
    const out: Record<string, number> = {};
    for (const [id, ts] of Object.entries(parsed)) {
      if (typeof ts === "number" && now - ts < DONE_TTL_MS) out[id] = ts;
    }
    return out;
  } catch {
    return {};
  }
}

function writeDone(map: Record<string, number>) {
  try {
    window.localStorage.setItem(DONE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

export default function useMyDebts(options: Options = {}) {
  const {
    maxMatches = 30,
    excludeMatchId,
    enabled = true,
    refreshMinMs = 30_000,
  } = options;

  const [debts, setDebts] = useState<MyDebt[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialError, setPartialError] = useState(false);
  const lastLoadRef = useRef(0);

  const load = useCallback(async () => {
    lastLoadRef.current = Date.now();
    const done = readDone();
    const entries = Object.entries(readAllIdentities())
      .filter(([matchId]) => matchId !== excludeMatchId && !done[matchId])
      .slice(-maxMatches);

    const results = await Promise.allSettled(
      entries.map(([matchId]) => fetchPublicMatch(matchId))
    );

    const now = Date.now();
    const next: MyDebt[] = [];
    let failed = 0;
    results.forEach((res, index) => {
      const [matchId, identity] = entries[index];
      if (res.status === "rejected") {
        failed += 1;
        return;
      }
      const data = res.value;
      // Trận đã xóa: không bao giờ là khoản nợ.
      if (!data) {
        done[matchId] = now;
        return;
      }
      // Trận còn mở: có thể chốt sau này, kiểm lại ở lần sau.
      if (data.match.status !== "closed") return;

      const me = data.guests.find((g) => g.guestId === identity.id);
      const fee = data.expense?.feePerPerson ?? 0;
      // Đã chốt mà không còn nợ (không tham gia, đã trả, hoặc phí bằng 0): xong hẳn.
      if (!me || me.status !== "yes" || me.paymentStatus === "confirmed" || !(fee > 0)) {
        done[matchId] = now;
        return;
      }
      next.push({
        matchId,
        date: data.match.date,
        time: data.match.time,
        location: data.match.location,
        amount: fee,
        status: me.paymentStatus,
      });
    });

    writeDone(done);
    next.sort((a, b) =>
      a.date === b.date ? a.time.localeCompare(b.time) : a.date.localeCompare(b.date)
    );
    setDebts(next);
    setPartialError(failed > 0);
  }, [maxMatches, excludeMatchId]);

  useEffect(() => {
    if (!enabled) return;
    queueMicrotask(() => {
      void load().finally(() => setLoading(false));
    });
  }, [load, enabled]);

  // Quay lại tab: chỉ tải lại khi đã qua refreshMinMs kể từ lần tải trước.
  useEffect(() => {
    if (!enabled) return;
    const refresh = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastLoadRef.current >= refreshMinMs
      ) {
        void load();
      }
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [load, enabled, refreshMinMs]);

  return { debts, loading, partialError, reload: load };
}
