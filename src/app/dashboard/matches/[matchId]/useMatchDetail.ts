"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import type { PaymentStatus, MatchGuest, MatchBase, MatchExpense } from "@/lib/types";

type Match = MatchBase & { createdBy: string | null };

export default function useMatchDetail(matchId: string | undefined) {
  const router = useRouter();
  const { t } = useI18n();

  const [userId, setUserId] = useState<string | null>(null);
  const [match, setMatch] = useState<Match | null>(null);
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

      const { data: matchRow, error: matchError } = await supabase
        .from("matches")
        .select(
          "id, title, match_date, match_time, match_end_time, location, location_url, court_bill_url, status, rsvp_locked, created_by"
        )
        .eq("id", matchId)
        .maybeSingle();

      if (matchError) throw matchError;
      if (!matchRow) throw new Error(t("match.errNotFound"));

      setMatch({
        id: matchRow.id,
        title: matchRow.title ?? t("match.untitled"),
        date: matchRow.match_date,
        time: matchRow.match_time,
        endTime: matchRow.match_end_time ?? null,
        location: matchRow.location,
        locationUrl: matchRow.location_url ?? null,
        courtBillUrl: matchRow.court_bill_url ?? null,
        status: matchRow.status === "closed" ? "closed" : "open",
        rsvpLocked: Boolean(matchRow.rsvp_locked),
        createdBy: matchRow.created_by ?? null,
      });

      const { data: guestRows, error: guestError } = await supabase
        .from("match_guests")
        .select("guest_id, name, status, payment_status")
        .eq("match_id", matchId)
        .order("created_at", { ascending: true });
      if (guestError) throw guestError;
      setGuests(
        (guestRows ?? []).map((row) => ({
          guestId: row.guest_id as string,
          name: row.name as string,
          status: row.status === "no" ? "no" : "yes",
          paymentStatus: row.payment_status as PaymentStatus,
        }))
      );

      const { data: expenseRow, error: expenseError } = await supabase
        .from("expenses")
        .select("court_fee, shuttle_fee, total_amount, fee_per_person")
        .eq("match_id", matchId)
        .maybeSingle();
      if (expenseError) throw expenseError;

      if (expenseRow) {
        setExpense({
          courtFee: Number(expenseRow.court_fee),
          shuttleFee: Number(expenseRow.shuttle_fee),
          totalAmount: Number(expenseRow.total_amount),
          feePerPerson: Number(expenseRow.fee_per_person),
        });
        const toThousands = (n: unknown) => {
          const v = Number(n) || 0;
          return v ? String(v / 1000) : "";
        };
        setCourtFee(toThousands(expenseRow.court_fee));
        setShuttleFee(toThousands(expenseRow.shuttle_fee));
      } else {
        setExpense(null);
      }
    },
    [matchId, t]
  );

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session?.user) {
          router.replace("/");
          return;
        }
        setUserId(data.session.user.id);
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
    const channel = supabase
      .channel(`match-${matchId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_guests", filter: `match_id=eq.${matchId}` },
        () => void load()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches", filter: `id=eq.${matchId}` },
        () => void load()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "expenses", filter: `match_id=eq.${matchId}` },
        () => void load()
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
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
