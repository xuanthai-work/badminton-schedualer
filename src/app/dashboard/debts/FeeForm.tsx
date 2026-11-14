"use client";

import { useState } from "react";
import { ReceiptText } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import { useConfirm } from "@/components/ConfirmProvider";
import FeeInput from "@/components/FeeInput";
import type { LedgerMatch } from "./useLedger";

function toThousands(value: number): string {
  return value ? String(value / 1000) : "";
}

export default function FeeForm({
  match,
  userId,
  onSaved,
}: {
  match: LedgerMatch;
  userId: string | null;
  onSaved: () => void;
}) {
  const { t, formatVnd } = useI18n();
  const confirm = useConfirm();
  const [isEditing, setIsEditing] = useState(false);
  const [courtFee, setCourtFee] = useState(() => toThousands(match.courtFee));
  const [tubePrice, setTubePrice] = useState("");
  const [shuttleCount, setShuttleCount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  const tubePriceNum = Number(tubePrice) || 0;
  const shuttleCountNum = Number(shuttleCount) || 0;
  const shuttleFeeCalculated =
    tubePriceNum > 0 && shuttleCountNum > 0
      ? Math.round((tubePriceNum * 1000 / 12) * shuttleCountNum)
      : match.shuttleFee;
  const courtFeeTotal = (Number(courtFee) || 0) * 1000;
  const total = courtFeeTotal + shuttleFeeCalculated;
  const attendeeCount = match.payers.length;
  const perPerson = attendeeCount > 0 ? Math.round(total / attendeeCount) : 0;

  const handleToggleEdit = async () => {
    const paidCount = match.payers.filter(
      (p) => p.id !== userId && p.status === "confirmed"
    ).length;
    if (paidCount > 0) {
      const ok = await confirm({
        title: t("match.warnEditFeeTitle"),
        message: t("match.warnEditFeeMsg", { count: paidCount }),
        confirmLabel: t("common.continue"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
    }
    setIsEditing(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setFormError("");
    try {
      if (courtFeeTotal < 0 || shuttleFeeCalculated < 0) {
        throw new Error(t("match.errNegativeFee"));
      }

      const { data, error: rpcError } = await supabase.rpc("settle_match", {
        target_match_id: match.matchId,
        court: courtFeeTotal,
        shuttle: shuttleFeeCalculated,
      });
      if (rpcError) throw new Error(rpcError.message);

      const result = data as {
        attendees?: number;
        fee_per_person?: number;
      } | null;
      if (result) {
        setMessage(
          t("match.settledMsg", {
            count: result.attendees ?? 0,
            amount: formatVnd(result.fee_per_person ?? 0),
          })
        );
      } else {
        setMessage(t("match.settledMsgSimple"));
      }
      setIsEditing(false);
      onSaved();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("match.errSettle"));
    } finally {
      setBusy(false);
    }
  };

  if (!isEditing) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2 text-xs text-slate-400">
          <ReceiptText size={14} className="shrink-0 text-lime-400" />
          <span className="truncate">
            {t("ledger.perPerson")}:{" "}
            <strong className="font-semibold text-lime-300">
              {formatVnd(match.feePerPerson)}
            </strong>
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleToggleEdit()}
          className="shrink-0 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
        >
          {t("match.editCosts")}
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-3 rounded-xl border border-lime-500/20 bg-lime-500/5 p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ReceiptText size={15} strokeWidth={1.75} className="text-lime-400" />
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-lime-300">
            {t("match.expenses")}
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-300 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
        >
          {t("match.cancelEditCosts")}
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-3">
        <FeeInput
          compact
          label={t("match.courtFeeLabel")}
          value={courtFee}
          onChange={setCourtFee}
          placeholder="400"
        />

        <div className="grid grid-cols-2 gap-3">
          <FeeInput
            compact
            label={t("ledger.tubePrice")}
            value={tubePrice}
            onChange={setTubePrice}
            placeholder="240"
          />
          <FeeInput
            compact
            label={t("ledger.shuttleCount")}
            value={shuttleCount}
            onChange={setShuttleCount}
            placeholder="6"
            suffix={t("ledger.shuttleUnit")}
            showPreview={false}
          />
        </div>
        <p className="ml-1 text-[11px] text-slate-400">
          = {t("match.shuttleFee")}: {formatVnd(shuttleFeeCalculated)}
        </p>

        <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/60 p-3.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">{t("match.total")}</span>
            <span className="font-semibold text-slate-100">
              {formatVnd(total)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-white/10 pt-2">
            <span className="text-xs font-medium uppercase tracking-wider text-lime-400">
              {t("ledger.perPerson")} (
              {t("ledger.peopleCount", { count: attendeeCount })})
            </span>
            <span className="text-xl font-bold text-lime-300">
              {formatVnd(perPerson)}
            </span>
          </div>
        </div>

        {formError && <p className="text-xs text-rose-400">{formError}</p>}
        {message && <p className="text-xs text-lime-300">{message}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-lime-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
        >
          {busy ? t("match.saving") : t("match.updateCosts")}
        </button>
      </form>
    </section>
  );
}
