"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import type { PaymentStatus } from "@/lib/types";

export type Payer = {
  key: string;
  id: string;
  name: string;
  amount: number;
  status: PaymentStatus;
};

export type LedgerMatch = {
  matchId: string;
  matchDate: string;
  matchTime: string;
  matchEndTime: string | null;
  location: string;
  courtFee: number;
  shuttleFee: number;
  totalAmount: number;
  feePerPerson: number;
  payers: Payer[];
};

export function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export default function useLedger() {
  const router = useRouter();
  const { t } = useI18n();

  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<LedgerMatch[]>([]);

  const load = useCallback(async (uid: string) => {
    const base = new Map<string, LedgerMatch>();

    // Matches I host that have been settled.
    const { data: matchRows, error: matchError } = await supabase
      .from("matches")
      .select(
        "id, match_date, match_time, match_end_time, location, expenses ( court_fee, shuttle_fee, total_amount, fee_per_person )"
      )
      .eq("created_by", uid)
      .eq("status", "closed");
    if (matchError) throw matchError;

    (matchRows ?? []).forEach((row) => {
      const expense = one(
        row.expenses as
          | {
              court_fee: number;
              shuttle_fee: number;
              total_amount: number;
              fee_per_person: number;
            }
          | {
              court_fee: number;
              shuttle_fee: number;
              total_amount: number;
              fee_per_person: number;
            }[]
          | null
      );
      if (!expense) return;
      base.set(row.id as string, {
        matchId: row.id as string,
        matchDate: row.match_date as string,
        matchTime: (row.match_time as string) ?? "",
        matchEndTime: (row.match_end_time as string | null) ?? null,
        location: (row.location as string) ?? "",
        courtFee: Number(expense.court_fee),
        shuttleFee: Number(expense.shuttle_fee),
        totalAmount: Number(expense.total_amount),
        feePerPerson: Number(expense.fee_per_person),
        payers: [],
      });
    });

    // Also include matches where I'm the payee.
    const { data: payeeRows } = await supabase
      .from("expenses")
      .select(
        "match_id, court_fee, shuttle_fee, total_amount, fee_per_person, matches ( id, match_date, match_time, match_end_time, location, status )"
      )
      .eq("payee_id", uid);

    (payeeRows ?? []).forEach((row) => {
      const match = one(
        row.matches as
          | {
              id: string;
              match_date: string;
              match_time: string | null;
              match_end_time: string | null;
              location: string | null;
              status: string;
            }
          | {
              id: string;
              match_date: string;
              match_time: string | null;
              match_end_time: string | null;
              location: string | null;
              status: string;
            }[]
          | null
      );
      if (!match || match.status !== "closed" || base.has(match.id)) return;
      base.set(match.id, {
        matchId: match.id,
        matchDate: match.match_date,
        matchTime: match.match_time ?? "",
        matchEndTime: match.match_end_time ?? null,
        location: match.location ?? "",
        courtFee: Number(row.court_fee),
        shuttleFee: Number(row.shuttle_fee),
        totalAmount: Number(row.total_amount),
        feePerPerson: Number(row.fee_per_person),
        payers: [],
      });
    });

    const matchIds = Array.from(base.keys());
    if (matchIds.length > 0) {
      const { data: guestRows } = await supabase
        .from("match_guests")
        .select("match_id, guest_id, name, status, payment_status")
        .in("match_id", matchIds);

      (guestRows ?? []).forEach((row) => {
        if (row.status !== "yes") return;
        const match = base.get(row.match_id as string);
        if (!match) return;
        // The host collects the money, so their own share is always paid.
        const isSelf = row.guest_id === uid;
        match.payers.push({
          key: `g:${row.guest_id}`,
          id: row.guest_id as string,
          name: (row.name as string) ?? "",
          amount: match.feePerPerson,
          status: isSelf ? "confirmed" : (row.payment_status as PaymentStatus),
        });
      });
    }

    setMatches(
      Array.from(base.values()).sort((a, b) =>
        `${b.matchDate}${b.matchTime}`.localeCompare(
          `${a.matchDate}${a.matchTime}`
        )
      )
    );
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session?.user) {
          router.replace("/");
          return;
        }
        setUserId(data.session.user.id);
        await load(data.session.user.id);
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
    const channel = supabase
      .channel(`ledger-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_guests" },
        () => void load(userId)
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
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
