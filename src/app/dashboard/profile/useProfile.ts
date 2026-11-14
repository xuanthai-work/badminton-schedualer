"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";

export type ProfileRow = {
  name: string;
  username: string;
  email: string;
  bankId: string | null;
  bankAccount: string | null;
  bankAccountName: string | null;
  avatarUrl: string | null;
};

export default function useProfile() {
  const router = useRouter();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState<string>("");
  const [authEmail, setAuthEmail] = useState<string>("");
  const [profile, setProfile] = useState<ProfileRow | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!data.session?.user) {
          router.replace("/");
          return;
        }
        const u = data.session.user;
        setUserId(u.id);
        setAuthEmail(u.email ?? "");

        const { data: row, error: queryError } = await supabase
          .from("users")
          .select(
            "name, username, email, bank_id, bank_account, bank_account_name, avatar_url"
          )
          .eq("id", u.id)
          .maybeSingle();
        if (queryError) throw queryError;
        if (!row) throw new Error(t("profile.errProfileNotFound"));

        const profileRow: ProfileRow = {
          name: row.name,
          username: row.username ?? "",
          email: row.email,
          bankId: row.bank_id ?? null,
          bankAccount: row.bank_account ?? null,
          bankAccountName: row.bank_account_name ?? null,
          avatarUrl: row.avatar_url ?? null,
        };
        setProfile(profileRow);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("profile.errLoad"));
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [router, t]);

  return { loading, error, userId, authEmail, profile, setProfile };
}
