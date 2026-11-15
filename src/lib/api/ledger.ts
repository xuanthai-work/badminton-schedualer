import { supabase } from "@/lib/supabaseClient";
import type { LedgerMatch, PaymentStatus } from "@/lib/types";

function one<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function fetchLedger(userId: string): Promise<LedgerMatch[]> {
  const base = new Map<string, LedgerMatch>();

  // Matches I host (closed) and expenses where I am the payee run in parallel.
  const [matchRes, payeeRes] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, match_date, match_time, match_end_time, location, expenses ( court_fee, shuttle_fee, total_amount, fee_per_person )"
      )
      .eq("created_by", userId)
      .eq("status", "closed"),
    supabase
      .from("expenses")
      .select(
        "match_id, court_fee, shuttle_fee, total_amount, fee_per_person, matches ( id, match_date, match_time, match_end_time, location, status )"
      )
      .eq("payee_id", userId),
  ]);

  const { data: matchRows, error: matchError } = matchRes;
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
  // Note: Errors are deliberately ignored here to match existing behavior.
  const { data: payeeRows } = payeeRes;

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
    // Note: Errors are deliberately ignored here to match existing behavior.
    const { data: guestRows } = await supabase
      .from("match_guests")
      .select("match_id, guest_id, name, status, payment_status")
      .in("match_id", matchIds);

    (guestRows ?? []).forEach((row) => {
      if (row.status !== "yes") return;
      const match = base.get(row.match_id as string);
      if (!match) return;
      // The host collects the money, so their own share is always paid.
      const isSelf = row.guest_id === userId;
      match.payers.push({
        key: `g:${row.guest_id}`,
        id: row.guest_id as string,
        name: (row.name as string) ?? "",
        amount: match.feePerPerson,
        status: isSelf ? "confirmed" : (row.payment_status as PaymentStatus),
      });
    });
  }

  return Array.from(base.values()).sort((a, b) =>
    `${b.matchDate}${b.matchTime}`.localeCompare(
      `${a.matchDate}${a.matchTime}`
    )
  );
}
