import { supabase } from "@/lib/supabaseClient";

export async function guestRsvp(args: {
  matchId: string;
  guestId: string;
  name: string;
  status: "yes" | "no";
  secret: string | null;
}): Promise<unknown> {
  const { data, error: rpcError } = await supabase.rpc("guest_rsvp", {
    p_match_id: args.matchId,
    p_guest_id: args.guestId,
    p_name: args.name,
    p_status: args.status,
    p_secret: args.secret,
  });

  if (rpcError) throw new Error(rpcError.message);
  return data;
}

export async function hostAddGuest(
  matchId: string,
  name: string
): Promise<void> {
  const { error: rpcError } = await supabase.rpc("host_add_guest", {
    p_match_id: matchId,
    p_name: name,
  });

  if (rpcError) throw new Error(rpcError.message);
}

export async function hostRemoveGuest(
  matchId: string,
  guestId: string
): Promise<void> {
  const { error: rpcError } = await supabase.rpc("host_remove_guest", {
    p_match_id: matchId,
    p_guest_id: guestId,
  });

  if (rpcError) throw new Error(rpcError.message);
}

export async function confirmGuestPayment(
  matchId: string,
  guestId: string,
  confirmed: boolean
): Promise<void> {
  const { error: rpcError } = await supabase.rpc("confirm_guest_payment", {
    p_match_id: matchId,
    p_guest_id: guestId,
    p_confirmed: confirmed,
  });

  if (rpcError) throw new Error(rpcError.message);
}
