"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import type { ProfileRow } from "@/lib/types";
import { getSessionUser } from "@/lib/api/auth";
import { fetchProfile } from "@/lib/api/profile";
import { readCache, writeCache, clearCache } from "@/lib/cache";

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
      let hadCache = false;
      try {
        const u = await getSessionUser();
        if (!u) {
          clearCache();
          router.replace("/");
          return;
        }
        setUserId(u.id);
        setAuthEmail(u.email ?? "");

        const cached = readCache<ProfileRow>(`profile:${u.id}`);
        if (cached) {
          hadCache = true;
          setProfile(cached);
          setLoading(false);
        }

        const row = await fetchProfile(u.id);
        if (!row) throw new Error(t("profile.errProfileNotFound"));

        setProfile(row);
      } catch (err) {
        if (!hadCache) {
          setError(err instanceof Error ? err.message : t("profile.errLoad"));
        }
      } finally {
        setLoading(false);
      }
    };
    void init();
  }, [router, t]);

  useEffect(() => {
    if (profile && userId) writeCache(`profile:${userId}`, profile);
  }, [profile, userId]);

  return { loading, error, userId, authEmail, profile, setProfile };
}
