"use client";

import { Check, Trash2, UserPlus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import InitialAvatar from "@/components/InitialAvatar";
import type { MatchGuest, PaymentStatus } from "@/lib/types";

export default function ParticipantList({
  title,
  guests,
  status,
  feePerPerson,
  isHost,
  userId,
  busyId,
  onConfirm,
  onRequestDelete,
  onOpenAddGuest,
  emptyLabel,
}: {
  title: string;
  guests: MatchGuest[];
  status: "open" | "closed";
  feePerPerson: number;
  isHost: boolean;
  userId: string | null;
  busyId: string | null;
  onConfirm: (guestId: string, confirmed: boolean) => void;
  onRequestDelete: (guest: MatchGuest) => void;
  onOpenAddGuest: () => void;
  emptyLabel: string;
}) {
  const { t, formatVnd } = useI18n();

  const pill: Record<PaymentStatus, { label: string; cls: string }> = {
    unpaid: { label: t("match.payUnpaid"), cls: "bg-slate-800 text-slate-400" },
    submitted: {
      label: t("match.paySubmitted"),
      cls: "bg-amber-500/20 text-amber-300",
    },
    confirmed: {
      label: t("match.payConfirmed"),
      cls: "bg-emerald-500/20 text-emerald-300",
    },
  };

  return (
    <section className="glass-panel rounded-2xl p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-lime-300">
          {title}
        </p>
        {isHost && (
          <button
            type="button"
            onClick={onOpenAddGuest}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-semibold text-lime-400 transition hover:border-lime-500/50 hover:bg-slate-800 active:scale-95"
          >
            <UserPlus size={13} strokeWidth={2} />
            {t("match.addGuestBtn")}
          </button>
        )}
      </div>
      {guests.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {guests.map((g) => {
            const busy = busyId === g.guestId;
            const isSelf = g.guestId === userId;
            // The host collects the money, so their own share is always paid.
            const paymentStatus: PaymentStatus = isSelf
              ? "confirmed"
              : g.paymentStatus;
            return (
              <li
                key={g.guestId}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/50 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <InitialAvatar name={g.name} size={32} />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-100">{g.name}</p>
                    {status === "closed" && (
                      <p className="text-xs text-slate-500">
                        {formatVnd(feePerPerson)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {status === "closed" && (
                    <>
                      {isHost && !isSelf ? (
                        paymentStatus === "confirmed" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onConfirm(g.guestId, false)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/30 active:scale-95 disabled:opacity-60"
                          >
                            <Check size={12} strokeWidth={2.25} />
                            {t("match.payConfirmed")}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onConfirm(g.guestId, true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:scale-[1.03] active:scale-95 disabled:opacity-60"
                          >
                            <Check size={12} strokeWidth={2.25} />
                            {t("match.payConfirm")}
                          </button>
                        )
                      ) : (
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${pill[paymentStatus].cls}`}
                        >
                          {paymentStatus === "confirmed"
                            ? t("match.payConfirmed")
                            : pill[paymentStatus].label}
                        </span>
                      )}
                    </>
                  )}
                  {isHost && status === "open" && (
                    <button
                      type="button"
                      aria-label={t("match.removeGuestTitle")}
                      onClick={() => onRequestDelete(g)}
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
