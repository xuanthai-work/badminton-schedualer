"use client";

import { useState } from "react";
import { Landmark, Save } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import { BANKS } from "@/lib/banks";
import SelectField from "@/components/SelectField";
import type { ProfileRow } from "./useProfile";

export default function BankSection({
  userId,
  profile,
  setProfile,
}: {
  userId: string;
  profile: ProfileRow;
  setProfile: React.Dispatch<React.SetStateAction<ProfileRow | null>>;
}) {
  const { t } = useI18n();

  const [bankId, setBankId] = useState(profile.bankId ?? "");
  const [bankAccount, setBankAccount] = useState(profile.bankAccount ?? "");
  const [bankAccountName, setBankAccountName] = useState(
    profile.bankAccountName ?? ""
  );
  const [bankBusy, setBankBusy] = useState(false);
  const [bankMsg, setBankMsg] = useState<{ text: string; ok: boolean } | null>(
    null
  );

  const handleSaveBank = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBankBusy(true);
    setBankMsg(null);
    try {
      const payload = {
        bank_id: bankId || null,
        bank_account: bankAccount.trim() || null,
        bank_account_name: bankAccountName.trim() || null,
      };
      const { error: updateError } = await supabase
        .from("users")
        .update(payload)
        .eq("id", userId);
      if (updateError) throw new Error(updateError.message);
      setProfile((p) =>
        p
          ? {
              ...p,
              bankId: payload.bank_id,
              bankAccount: payload.bank_account,
              bankAccountName: payload.bank_account_name,
            }
          : p
      );
      setBankMsg({ text: t("profile.bankSaved"), ok: true });
    } catch (err) {
      setBankMsg({
        text: err instanceof Error ? err.message : t("profile.errBank"),
        ok: false,
      });
    } finally {
      setBankBusy(false);
    }
  };

  return (
    /* relative z-30: backdrop-filter creates a stacking context, so dropdown sections
       use decreasing z-index (30 -> 20 -> 10) so upper dropdowns paint over lower cards. */
    <section className="glass-panel relative z-30 rounded-2xl p-5">
      <div className="mb-4 flex items-center gap-2">
        <Landmark
          size={18}
          strokeWidth={1.75}
          className="text-lime-400"
        />
        <h2 className="text-base font-semibold">
          {t("profile.bankTitle")}
        </h2>
      </div>
      <p className="mb-4 text-xs text-slate-400">
        {t("profile.bankHint")}
      </p>
      <form onSubmit={handleSaveBank} className="space-y-4">
        <div className="space-y-1">
          <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("profile.bank")}
          </label>
          <SelectField
            value={bankId}
            onChange={setBankId}
            placeholder={t("profile.selectBank")}
            options={BANKS.map((bank) => ({
              value: bank.code,
              label: bank.label,
            }))}
          />
        </div>
        <div className="space-y-1">
          <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("profile.accountNumber")}
          </label>
          <input
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
            value={bankAccount}
            onChange={(event) => setBankAccount(event.target.value)}
            placeholder="0123456789"
            inputMode="numeric"
          />
        </div>
        <div className="space-y-1">
          <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            {t("profile.accountName")}
          </label>
          <input
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
            value={bankAccountName}
            onChange={(event) => setBankAccountName(event.target.value)}
            placeholder="NGUYEN VAN A"
          />
        </div>
        {bankMsg && (
          <p
            className={`text-xs ${
              bankMsg.ok ? "text-lime-300" : "text-rose-400"
            }`}
          >
            {bankMsg.text}
          </p>
        )}
        <button
          className="inline-flex items-center gap-2 rounded-xl bg-lime-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(163,230,53,0.25)] transition hover:scale-[1.02] active:scale-95 disabled:opacity-60 disabled:hover:scale-100"
          disabled={bankBusy}
        >
          <Save size={14} strokeWidth={2} />
          {bankBusy ? t("profile.savingBank") : t("profile.saveBank")}
        </button>
      </form>
    </section>
  );
}
