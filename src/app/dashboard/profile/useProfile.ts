"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { ProfileRow } from "@/lib/types";
import { getSessionUser } from "@/lib/api/auth";
import { fetchProfile } from "@/lib/api/profile";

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
        const u = await getSessionUser();
        if (!u) {
          router.replace("/");
          return;
        }
        setUserId(u.id);
        setAuthEmail(u.email ?? "");

        const row = await fetchProfile(u.id);
        if (!row) throw new Error(t("profile.errProfileNotFound"));

        setProfile(row);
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
