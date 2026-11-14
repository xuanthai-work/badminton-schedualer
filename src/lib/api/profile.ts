import { supabase } from "@/lib/supabaseClient";

export async function fetchUserSummary(
  userId: string
): Promise<{ name: string | null; avatarUrl: string | null } | null> {
  // Note: Errors are deliberately ignored here to match existing behavior.
  const { data } = await supabase
    .from("users")
    .select("name, avatar_url")
    .eq("id", userId)
    .maybeSingle();

  if (!data) return null;
  return {
    name: data.name ?? null,
    avatarUrl: data.avatar_url ?? null,
  };
}
