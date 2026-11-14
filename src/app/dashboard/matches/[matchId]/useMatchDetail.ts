"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { HostMatch, MatchGuest, MatchExpense } from "@/lib/types";
import { getSessionUser } from "@/lib/api/auth";
import { fetchMatchDetail } from "@/lib/api/match";
import { subscribeToTables } from "@/lib/api/realtime";

export default function useMatchDetail(matchId: string | undefined) {
  const router = useRouter();
  const { t } = useI18n();

  const [userId, setUserId] = useState<string | null>(null);
  const [match, setMatch] = useState<HostMatch | null>(null);
  const [guests, setGuests] = useState<MatchGuest[]>([]);
  const [expense, setExpense] = useState<MatchExpense | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courtFee, setCourtFee] = useState("");
  const [shuttleFee, setShuttleFee] = useState("");

  const load = useCallback(
    async () => {
      if (!matchId) return;
      setError("");

      const result = await fetchMatchDetail(matchId, t("match.untitled"));
      if (!result) throw new Error(t("match.errNotFound"));

      setMatch(result.match);
      setGuests(result.guests);

      if (result.expense) {
        setExpense(result.expense);
        const toThousands = (n: unknown) => {
          const v = Number(n) || 0;
          return v ? String(v / 1000) : "";
        };
        setCourtFee(toThousands(result.expense.courtFee));
        setShuttleFee(toThousands(result.expense.shuttleFee));
      } else {
        setExpense(null);
      }
    },
    [matchId, t]
  );

  useEffect(() => {
    const init = async () => {
      try {
        const user = await getSessionUser();
        if (!user) {
          router.replace("/");
          return;
        }
        setUserId(user.id);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : t("match.errLoad"));
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [router, load, t]);

  // Live updates: refetch when this match's guests/status/expense change.
  useEffect(() => {
    if (!userId || !matchId) return;
    return subscribeToTables(
      `match-${matchId}`,
      [
        { table: "match_guests", filter: `match_id=eq.${matchId}` },
        { table: "matches", filter: `id=eq.${matchId}` },
        { table: "expenses", filter: `match_id=eq.${matchId}` },
      ],
      () => void load()
    );
  }, [userId, matchId, load]);

  // Re-sync when the tab becomes visible again (mobile browsers sleep sockets).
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

  return {
    userId,
    match,
    setMatch,
    guests,
    expense,
    loading,
    error,
    setError,
    courtFee,
    setCourtFee,
    shuttleFee,
    setShuttleFee,
    load,
  };
}
