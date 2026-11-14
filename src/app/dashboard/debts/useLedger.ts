"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { LedgerMatch } from "@/lib/types";
import { getSessionUser } from "@/lib/api/auth";
import { fetchLedger } from "@/lib/api/ledger";
import { subscribeToTables } from "@/lib/api/realtime";

export default function useLedger() {
  const router = useRouter();
  const { t } = useI18n();

  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<LedgerMatch[]>([]);

  const load = useCallback(async (uid: string) => {
    setMatches(await fetchLedger(uid));
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await getSessionUser();
        if (!user) {
          router.replace("/");
          return;
        }
        setUserId(user.id);
        await load(user.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("ledger.loadError"));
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
