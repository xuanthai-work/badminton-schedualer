"use client";

import { useState } from "react";
import { Save, UserCog } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import ImageUpload from "@/components/ImageUpload";
import type { ProfileRow } from "./useProfile";

const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,20}$/;

export default function PersonalInfoSection({
  userId,
  authEmail,
  profile,
  setProfile,
}: {
  userId: string;
  authEmail: string;
  profile: ProfileRow;
  setProfile: React.Dispatch<React.SetStateAction<ProfileRow | null>>;
}) {
  const { t } = useI18n();

  const [name, setName] = useState(profile.username || profile.name);
  const [nameBusy, setNameBusy] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ text: string; ok: boolean } | null>(
    null
  );

  const persistAvatarUrl = async (url: string | null) => {
    const { error: updateError } = await supabase
      .from("users")
      .update({ avatar_url: url })
      .eq("id", userId);
    if (updateError) throw new Error(updateError.message);
    setProfile((p) => (p ? { ...p, avatarUrl: url } : p));
  };

  const handleSaveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!USERNAME_REGEX.test(trimmed)) {
      setNameMsg({ text: t("profile.errUsernameRule"), ok: false });
      return;
    }
    setNameBusy(true);
    setNameMsg(null);
    try {
      const current = profile?.username ?? "";
      if (trimmed.toLowerCase() !== current.toLowerCase()) {
        const { data: avail, error: availError } = await supabase.rpc(
          "is_username_available",
          { target_username: trimmed }
        );
        if (availError) throw new Error(availError.message);
        if (avail === false) {
          throw new Error(t("profile.errUsernameTaken"));
        }
      }

      const { error: updateError } = await supabase
        .from("users")
        .update({ name: trimmed, username: trimmed })
        .eq("id", userId);
      if (updateError) throw new Error(updateError.message);
      setProfile((p) =>
        p ? { ...p, name: trimmed, username: trimmed } : p
      );
      setNameMsg({ text: t("profile.nameSaved"), ok: true });
    } catch (err) {
      setNameMsg({
        text: err instanceof Error ? err.message : t("profile.errName"),
        ok: false,
      });
    } finally {
      setNameBusy(false);
    }
  };

  return (
    <section className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <UserCog
          size={18}
          strokeWidth={1.75}
          className="text-lime-400"
        />
        <h2 className="text-base font-semibold">
          {t("profile.personalInfo")}
        </h2>
      </div>

      <div className="mb-4 flex items-center gap-4">
        <ImageUpload
          userId={userId}
          bucket="avatars"
          prefix="avatar"
          currentUrl={profile.avatarUrl}
          shape="circle"
          size={80}
          emptyLabel={t("profile.avatarEmpty")}
          onUploaded={(url) => persistAvatarUrl(url)}
          onRemoved={() => persistAvatarUrl(null)}
        />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold leading-tight">
            <span className="text-slate-100">
              @{profile.username || profile.name}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {t("profile.avatarHint")}
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveName} className="space-y-4">
        <div className="space-y-1">
          <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("profile.username")}
          </label>
          <input
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t("profile.usernamePlaceholder")}
            autoComplete="username"
            required
          />
          <p className="ml-1 text-[11px] text-slate-500">
            {t("profile.usernameHint")}
          </p>
        </div>
        <div className="space-y-1">
          <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("profile.email")}
          </label>
          <input
            className="w-full cursor-not-allowed rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-3 text-slate-400"
            value={authEmail || profile.email}
            readOnly
          />
          <p className="ml-1 text-[11px] text-slate-500">
            {t("profile.emailHint")}
          </p>
        </div>
        {nameMsg && (
          <p
            className={`text-xs ${
              nameMsg.ok ? "text-lime-300" : "text-rose-400"
            }`}
          >
            {nameMsg.text}
          </p>
        )}
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(163,230,53,0.25)] transition hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
          disabled={
            nameBusy ||
            name.trim() === (profile.username || profile.name)
          }
        >
          <Save size={14} strokeWidth={2} />
          {nameBusy ? t("profile.savingName") : t("profile.saveName")}
        </button>
      </form>
    </section>
  );
}
