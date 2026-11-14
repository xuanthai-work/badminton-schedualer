import { supabase } from "@/lib/supabaseClient";
import type { Venue, VenueOption } from "@/lib/types";

export async function fetchVenues(): Promise<Venue[]> {
  const { data, error: queryError } = await supabase
    .from("venues")
    .select("id, user_id, name, address, maps_url")
    .order("name", { ascending: true });

  if (queryError) throw queryError;

  return (data ?? []).map((row) => ({
    id: row.id as string,
    userId: row.user_id as string,
    name: row.name as string,
    address: (row.address as string | null) ?? null,
    mapsUrl: (row.maps_url as string | null) ?? null,
  }));
}

export async function fetchVenueOptions(): Promise<VenueOption[]> {
  // Note: Errors are deliberately ignored here to match existing panel behavior.
  const { data } = await supabase
    .from("venues")
    .select("id, name, address, maps_url")
    .order("name", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    address: (row.address as string | null) ?? null,
    mapsUrl: (row.maps_url as string | null) ?? null,
  }));
}

export async function saveVenue(
  editingId: string | null,
  input: {
    userId: string;
    name: string;
    address: string | null;
    mapsUrl: string | null;
  }
): Promise<void> {
  const payload = {
    user_id: input.userId,
    name: input.name,
    address: input.address,
    maps_url: input.mapsUrl,
    updated_at: new Date().toISOString(),
  };

  const { error: saveError } = editingId
    ? await supabase.from("venues").update(payload).eq("id", editingId)
    : await supabase.from("venues").insert(payload);

  if (saveError) throw new Error(saveError.message);
}

export async function deleteVenue(venueId: string): Promise<void> {
  const { error: deleteError } = await supabase
    .from("venues")
    .delete()
    .eq("id", venueId);

  if (deleteError) throw new Error(deleteError.message);
}
