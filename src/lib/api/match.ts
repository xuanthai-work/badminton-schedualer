import { supabase } from "@/lib/supabaseClient";
import type {
  HostMatch,
  HostMatchListItem,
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
  const [matchRes, guestRes, expenseRes] = await Promise.all([
    supabase
      .from("matches")
      .select(
        "id, title, match_date, match_time, match_end_time, location, location_url, court_bill_url, status, rsvp_locked, created_by"
      )
      .eq("id", matchId)
      .maybeSingle(),
    supabase
      .from("match_guests")
      .select("guest_id, name, status, payment_status")
      .eq("match_id", matchId)
      .order("created_at", { ascending: true }),
    supabase
      .from("expenses")
      .select("court_fee, shuttle_fee, total_amount, fee_per_person")
      .eq("match_id", matchId)
      .maybeSingle(),
  ]);

  if (matchRes.error) throw matchRes.error;
  if (!matchRes.data) return null;
  if (guestRes.error) throw guestRes.error;
  if (expenseRes.error) throw expenseRes.error;

  const matchRow = matchRes.data;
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

  const guestRows = guestRes.data;
  const guests: MatchGuest[] = (guestRows ?? []).map((row) => ({
    guestId: row.guest_id as string,
    name: row.name as string,
    status: row.status === "no" ? "no" : "yes",
    paymentStatus: row.payment_status as PaymentStatus,
  }));

  const expenseRow = expenseRes.data;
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

export async function deleteMatch(matchId: string): Promise<void> {
  const { error: deleteError } = await supabase
    .from("matches")
    .delete()
    .eq("id", matchId);

  if (deleteError) throw new Error(deleteError.message);
}

export async function fetchHostMatches(
  userId: string,
  untitledTitle: string
): Promise<HostMatchListItem[]> {
  const { data, error: queryError } = await supabase
    .from("matches")
    .select(
      "id, title, match_date, match_time, match_end_time, location, status, rsvp_locked, match_guests ( status )"
    )
    .eq("created_by", userId)
    .order("match_date", { ascending: false })
    .order("match_time", { ascending: false });

  if (queryError) throw queryError;

  const rows = (data as Array<Record<string, unknown>> | null) ?? [];
  return rows.map((row) => {
    const guests = Array.isArray(row.match_guests)
      ? (row.match_guests as Array<{ status: string }>)
      : [];
    return {
      id: row.id as string,
      title: (row.title as string | null) || untitledTitle,
      date: row.match_date as string,
      time: row.match_time as string,
      endTime: (row.match_end_time as string | null) ?? null,
      location: (row.location as string) ?? "",
      status: row.status === "closed" ? "closed" : "open",
      rsvpLocked: Boolean(row.rsvp_locked),
      attendees: guests.filter((g) => g.status === "yes").length,
    };
  });
}

export async function createMatch(input: {
  title: string;
  date: string;
  time: string;
  endTime: string;
  location: string;
  locationUrl: string | null;
  createdBy: string;
}): Promise<string | null> {
  const { data, error: insertError } = await supabase
    .from("matches")
    .insert({
      title: input.title,
      match_date: input.date,
      match_time: input.time,
      match_end_time: input.endTime,
      location: input.location,
      location_url: input.locationUrl,
      created_by: input.createdBy,
    })
    .select("id")
    .single();

  if (insertError) throw new Error(insertError.message);
  return data?.id ?? null;
}

export async function updateMatchDetails(
  matchId: string,
  input: {
    title: string;
    date: string;
    time: string;
    endTime: string;
    location: string;
    locationUrl: string | null;
  }
): Promise<void> {
  const { error: updateError } = await supabase
    .from("matches")
    .update({
      title: input.title,
      match_date: input.date,
      match_time: input.time,
      match_end_time: input.endTime,
      location: input.location,
      location_url: input.locationUrl,
    })
    .eq("id", matchId);

  if (updateError) throw new Error(updateError.message);
}


