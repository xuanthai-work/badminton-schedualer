import { supabase } from "@/lib/supabaseClient";

export async function settleMatch(
  matchId: string,
  court: number,
  shuttle: number
): Promise<{ attendees?: number; feePerPerson?: number } | null> {
  const { data, error: rpcError } = await supabase.rpc("settle_match", {
    target_match_id: matchId,
    court,
    shuttle,
  });

  if (rpcError) throw new Error(rpcError.message);
  if (!data) return null;

  const raw = data as { attendees?: number; fee_per_person?: number };
  return {
    attendees: raw.attendees,
    feePerPerson: raw.fee_per_person,
  };
}
