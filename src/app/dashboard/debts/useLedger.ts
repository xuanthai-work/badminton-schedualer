"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { LedgerMatch } from "@/lib/types";
import { getSessionUser } from "@/lib/api/auth";
import { fetchLedger } from "@/lib/api/ledger";
import { subscribeToTables } from "@/lib/api/realtime";
import { readCache, writeCache, clearCache } from "@/lib/cache";

export default function useLedger() {
  const router = useRouter();
  const { t } = useI18n();

  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<LedgerMatch[]>([]);

  const load = useCallback(async (uid: string) => {
    const list = await fetchLedger(uid);
    setMatches(list);
    writeCache(`ledger:${uid}`, list);
  }, []);

  useEffect(() => {
    const init = async () => {
      let hadCache = false;
      try {
        const user = await getSessionUser();
        if (!user) {
          clearCache();
          router.replace("/");
          return;
        }
        setUserId(user.id);
        const cached = readCache<LedgerMatch[]>(`ledger:${user.id}`);
        if (cached) {
          hadCache = true;
          setMatches(cached);
          setLoading(false);
        }
        await load(user.id);
      } catch (err) {
        if (!hadCache) {
          setError(err instanceof Error ? err.message : t("ledger.loadError"));
        }
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [router, load, t]);

  // Live ledger: sync whenever any guest's payment status changes elsewhere.
  useEffect(() => {
    if (!userId) return;
    return subscribeToTables(
      "ledger",
      [{ table: "match_guests" }],
      () => void load(userId)
    );
  }, [userId, load]);

  // Re-sync when the tab becomes visible again (mobile browsers sleep sockets).
  useEffect(() => {
    if (!userId) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void load(userId);
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [userId, load]);

  return { userId, loading, error, setError, matches, setMatches, load };
}
