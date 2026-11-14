"use client";

import { Check, Loader2, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import InitialAvatar from "@/components/InitialAvatar";
import type { Payer } from "./useLedger";

export default function PayerList({
  payers,
  userId,
  busyKey,
  onConfirm,
  onRequestRemove,
}: {
  payers: Payer[];
  userId: string | null;
  busyKey: string | null;
  onConfirm: (payer: Payer, confirmed: boolean) => void;
  onRequestRemove: (payer: Payer) => void;
}) {
  const { t, formatVnd } = useI18n();

  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-lime-300">
        {t("match.joinList", { count: payers.length })}
      </h3>
      {payers.length === 0 ? (
        <p className="text-xs text-slate-500">
          {t("ledger.emptyDesc")}
        </p>
      ) : (
        <ul className="space-y-2">
          {payers.map((payer) => {
            const isSelf = payer.id === userId;
            return (
              <li
                key={payer.key}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/50 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <InitialAvatar name={payer.name} />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-100">
                      {payer.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatVnd(payer.amount)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {isSelf ? (
                    <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                      {t("match.payConfirmed")}
                    </span>
                  ) : payer.status === "confirmed" ? (
                    <button
                      type="button"
                      disabled={busyKey === payer.key}
                      onClick={() => onConfirm(payer, false)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/30 active:scale-95 disabled:opacity-60"
                    >
                      <Check size={12} strokeWidth={2.25} />
                      {t("match.payConfirmed")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyKey === payer.key}
                      onClick={() => onConfirm(payer, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
                    >
                      {busyKey === payer.key ? (
                        <Loader2
                          size={12}
                          className="animate-spin"
                        />
                      ) : (
                        <Check size={12} strokeWidth={2.25} />
                      )}
                      {t("ledger.confirmPay")}
                    </button>
                  )}
                  {payer.status !== "confirmed" && !isSelf && (
                    <button
                      type="button"
                      aria-label={t("match.removeGuestTitle")}
                      onClick={() => onRequestRemove(payer)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:text-rose-400 active:scale-95"
                    >
                      <Trash2 size={15} strokeWidth={2} />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
