import { supabase } from "@/lib/supabaseClient";
import type {
  HostMatch,
  MatchGuest,
  MatchExpense,
  PaymentStatus,
  PublicMatchData,
} from "@/lib/types";

export async function fetchMatchDetail(
  matchId: string,
  untitledTitle: string
): Promise<{
  match: HostMatch;
  guests: MatchGuest[];
  expense: MatchExpense | null;
} | null> {
  const { data: matchRow, error: matchError } = await supabase
    .from("matches")
    .select(
      "id, title, match_date, match_time, match_end_time, location, location_url, court_bill_url, status, rsvp_locked, created_by"
    )
    .eq("id", matchId)
    .maybeSingle();

  if (matchError) throw matchError;
  if (!matchRow) return null;

  const match: HostMatch = {
    id: matchRow.id,
    title: matchRow.title ?? untitledTitle,
    date: matchRow.match_date,
    time: matchRow.match_time,
    endTime: matchRow.match_end_time ?? null,
    location: matchRow.location,
    locationUrl: matchRow.location_url ?? null,
    courtBillUrl: matchRow.court_bill_url ?? null,
    status: matchRow.status === "closed" ? "closed" : "open",
    rsvpLocked: Boolean(matchRow.rsvp_locked),
    createdBy: matchRow.created_by ?? null,
  };

  const { data: guestRows, error: guestError } = await supabase
    .from("match_guests")
    .select("guest_id, name, status, payment_status")
    .eq("match_id", matchId)
    .order("created_at", { ascending: true });

  if (guestError) throw guestError;

  const guests: MatchGuest[] = (guestRows ?? []).map((row) => ({
    guestId: row.guest_id as string,
    name: row.name as string,
    status: row.status === "no" ? "no" : "yes",
    paymentStatus: row.payment_status as PaymentStatus,
  }));

  const { data: expenseRow, error: expenseError } = await supabase
    .from("expenses")
    .select("court_fee, shuttle_fee, total_amount, fee_per_person")
    .eq("match_id", matchId)
    .maybeSingle();

  if (expenseError) throw expenseError;

  const expense: MatchExpense | null = expenseRow
    ? {
        courtFee: Number(expenseRow.court_fee),
        shuttleFee: Number(expenseRow.shuttle_fee),
        totalAmount: Number(expenseRow.total_amount),
        feePerPerson: Number(expenseRow.fee_per_person),
      }
    : null;

  return { match, guests, expense };
}

export async function fetchPublicMatch(
  matchId: string
): Promise<PublicMatchData | null> {
  const { data: result, error: rpcError } = await supabase.rpc(
    "get_public_match",
    { p_match_id: matchId }
  );

  if (rpcError) throw new Error(rpcError.message);
  if (!result) return null;

  return result as PublicMatchData;
}

export async function setRsvpLocked(
  matchId: string,
  locked: boolean
): Promise<void> {
  const { error: updateError } = await supabase
    .from("matches")
    .update({ rsvp_locked: locked })
    .eq("id", matchId);

  if (updateError) throw new Error(updateError.message);
}

export async function setCourtBillUrl(
  matchId: string,
  url: string
): Promise<void> {
  const { error: updateError } = await supabase
    .from("matches")
    .update({ court_bill_url: url })
    .eq("id", matchId);

  if (updateError) throw new Error(updateError.message);
}
