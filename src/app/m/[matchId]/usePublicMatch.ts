"use client";

import { useCallback, useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import type { PublicMatchData } from "@/lib/types";
import { fetchPublicMatch } from "@/lib/api/match";
import { subscribeToTables } from "@/lib/api/realtime";

export default function usePublicMatch(matchId: string | undefined) {
  const { t } = useI18n();

  const [data, setData] = useState<PublicMatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!matchId) return;
    const result = await fetchPublicMatch(matchId);
    if (!result) throw new Error(t("publicMatch.notFound"));
    setData(result);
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
    return subscribeToTables(
      `public-match-${matchId}`,
      [
        {
          table: "match_guests",
          filter: `match_id=eq.${matchId}`,
        },
      ],
      () => {
        void load().catch(() => undefined);
      }
    );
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
