"use client";

import { useCallback, useEffect, useState } from "react";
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

// Chặn số request khi máy lưu quá nhiều trận.
const MAX_MATCHES = 30;

export default function useMyDebts() {
  const [debts, setDebts] = useState<MyDebt[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialError, setPartialError] = useState(false);

  const load = useCallback(async () => {
    const entries = Object.entries(readAllIdentities()).slice(-MAX_MATCHES);
    const results = await Promise.allSettled(
      entries.map(([matchId]) => fetchPublicMatch(matchId))
    );

    const next: MyDebt[] = [];
    let failed = 0;
    results.forEach((res, index) => {
      if (res.status === "rejected") {
        failed += 1;
        return;
      }
      const data = res.value;
      // Trận đã xóa, chưa chốt hoặc chưa có chi phí: không phải khoản nợ.
      if (!data || data.match.status !== "closed" || !data.expense) return;
      const [matchId, identity] = entries[index];
      const me = data.guests.find((g) => g.guestId === identity.id);
      if (!me || me.status !== "yes" || me.paymentStatus === "confirmed") return;
      if (!(data.expense.feePerPerson > 0)) return;
      next.push({
        matchId,
        date: data.match.date,
        time: data.match.time,
        location: data.match.location,
        amount: data.expense.feePerPerson,
        status: me.paymentStatus,
      });
    });

    next.sort((a, b) =>
      a.date === b.date ? a.time.localeCompare(b.time) : a.date.localeCompare(b.date)
    );
    setDebts(next);
    setPartialError(failed > 0);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      void load().finally(() => setLoading(false));
    });
  }, [load]);

  // Cập nhật lại khi quay lại tab (ví dụ vừa chuyển khoản xong rồi quay về).
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void load();
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);

  return { debts, loading, partialError, reload: load };
}
