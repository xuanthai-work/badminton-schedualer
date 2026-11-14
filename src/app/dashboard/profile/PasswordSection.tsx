"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";

export default function PasswordSection() {
  const { t } = useI18n();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwError, setPwError] = useState("");

  const handleChangePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPwError("");
    setPwMsg("");
    if (newPassword.length < 8) {
      setPwError(t("profile.errPwShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError(t("profile.errPwMismatch"));
      return;
    }
    setPwBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) throw new Error(updateError.message);
      setPwMsg(t("profile.pwChanged"));
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : t("profile.errPw"));
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <section className="glass-panel rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <KeyRound
          size={18}
          strokeWidth={1.75}
          className="text-lime-400"
        />
        <h2 className="text-base font-semibold">
          {t("profile.passwordTitle")}
        </h2>
      </div>

      {/* Password is the only sign-in method now (Google OAuth removed),
          so every account — incl. legacy Google ones — can set one. */}
      {(
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="space-y-1">
            <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              {t("profile.newPassword")}
            </label>
            <input
              type="password"
              className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder={t("profile.newPasswordPlaceholder")}
              autoComplete="new-password"
            />
          </div>
          <div className="space-y-1">
            <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              {t("profile.confirmPassword")}
            </label>
            <input
              type="password"
              className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder={t("profile.confirmPasswordPlaceholder")}
              autoComplete="new-password"
            />
          </div>
          {pwError && <p className="text-xs text-rose-400">{pwError}</p>}
          {pwMsg && <p className="text-xs text-lime-300">{pwMsg}</p>}
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(163,230,53,0.25)] transition hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
            disabled={pwBusy || !newPassword || !confirmPassword}
          >
            <KeyRound size={14} strokeWidth={2} />
            {pwBusy
              ? t("profile.updatingPassword")
              : t("profile.updatePassword")}
          </button>
        </form>
      )}
    </section>
  );
}
