import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabaseClient";
import { clearCache } from "@/lib/cache";

export async function getSessionUser(): Promise<User | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function getCurrentUser(): Promise<User | null> {
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function getAccessToken(): Promise<string | undefined> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token;
}

export async function updatePassword(password: string): Promise<void> {
  const { error: updateError } = await supabase.auth.updateUser({ password });
  if (updateError) throw new Error(updateError.message);
}

export async function signOut(): Promise<void> {
  clearCache();
  await supabase.auth.signOut();
}

