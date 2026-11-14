import { supabase } from "@/lib/supabaseClient";
import type { ProfileRow } from "@/lib/types";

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

export async function fetchProfile(
  userId: string
): Promise<ProfileRow | null> {
  const { data: row, error: queryError } = await supabase
    .from("users")
    .select(
      "name, username, email, bank_id, bank_account, bank_account_name, avatar_url"
    )
    .eq("id", userId)
    .maybeSingle();

  if (queryError) throw queryError;
  if (!row) return null;

  return {
    name: row.name,
    username: row.username ?? "",
    email: row.email,
    bankId: row.bank_id ?? null,
    bankAccount: row.bank_account ?? null,
    bankAccountName: row.bank_account_name ?? null,
    avatarUrl: row.avatar_url ?? null,
  };
}

export async function updateUsername(
  userId: string,
  name: string
): Promise<void> {
  const { error: updateError } = await supabase
    .from("users")
    .update({ name, username: name })
    .eq("id", userId);

  if (updateError) throw new Error(updateError.message);
}

export async function updateBankInfo(
  userId: string,
  info: {
    bankId: string | null;
    bankAccount: string | null;
    bankAccountName: string | null;
  }
): Promise<void> {
  const { error: updateError } = await supabase
    .from("users")
    .update({
      bank_id: info.bankId,
      bank_account: info.bankAccount,
      bank_account_name: info.bankAccountName,
    })
    .eq("id", userId);

  if (updateError) throw new Error(updateError.message);
}

export async function updateAvatarUrl(
  userId: string,
  url: string | null
): Promise<void> {
  const { error: updateError } = await supabase
    .from("users")
    .update({ avatar_url: url })
    .eq("id", userId);

  if (updateError) throw new Error(updateError.message);
}

export async function isUsernameAvailable(
  username: string
): Promise<boolean | null> {
  const { data, error: availError } = await supabase.rpc(
    "is_username_available",
    { target_username: username }
  );

  if (availError) throw new Error(availError.message);
  return data;
}

