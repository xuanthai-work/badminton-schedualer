"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import type { MatchBase, MatchGuest, MatchExpense } from "@/lib/types";

export type PublicMatch = MatchBase;
export type PublicGuest = MatchGuest;
export type Expense = MatchExpense;

export type Payee = {
  name: string | null;
  bankId: string | null;
  bankAccount: string | null;
  bankAccountName: string | null;
};

export type PublicData = {
  match: PublicMatch;
  guests: PublicGuest[];
  expense: Expense | null;
  payee: Payee | null;
};

export default function usePublicMatch(matchId: string | undefined) {
  const { t } = useI18n();

  const [data, setData] = useState<PublicData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!matchId) return;
    const { data: result, error: rpcError } = await supabase.rpc(
      "get_public_match",
      { p_match_id: matchId }
    );
    if (rpcError) throw new Error(rpcError.message);
    if (!result) throw new Error(t("publicMatch.notFound"));
    const parsed = result as PublicData;
    setData(parsed);
  }, [matchId, t]);

  useEffect(() => {
    const init = async () => {
      try {
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : t("publicMatch.errLoad"));
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [load, t]);

  useEffect(() => {
    if (!matchId) return;
    const channel = supabase
      .channel(`public-match-${matchId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "match_guests",
          filter: `match_id=eq.${matchId}`,
        },
        () => {
          void load().catch(() => undefined);
        }
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [matchId, load]);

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

  return { data, loading, error, setError, load };
}
