"use client";

import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Share2,
  Trash2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import PayerList from "./PayerList";
import FeeForm from "./FeeForm";
import type { LedgerMatch, Payer } from "@/lib/types";

function stats(match: LedgerMatch) {
  const total = match.payers.length;
  const paid = match.payers.filter((p) => p.status === "confirmed").length;
  const collected = match.payers
    .filter((p) => p.status === "confirmed")
    .reduce((sum, p) => sum + p.amount, 0);
  const remaining = Math.max(0, match.totalAmount - collected);
  return { total, paid, collected, remaining, completed: total > 0 && paid === total };
}

export default function LedgerMatchCard({
  match,
  userId,
  open,
  onToggle,
  copied,
  onCopyLink,
  deleting,
  onDelete,
  busyKey,
  onConfirmPayer,
  onRequestRemove,
  onSaved,
}: {
  match: LedgerMatch;
  userId: string | null;
  open: boolean;
  onToggle: () => void;
  copied: boolean;
  onCopyLink: () => void;
  deleting: boolean;
  onDelete: () => void;
  busyKey: string | null;
  onConfirmPayer: (payer: Payer, confirmed: boolean) => void;
  onRequestRemove: (payer: Payer) => void;
  onSaved: () => void;
}) {
  const { t, formatVnd, formatMatchHeading } = useI18n();
  const s = stats(match);

  return (
    <li className="glass-panel rounded-2xl p-4">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-start justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-100">
            {formatMatchHeading(match.matchDate)}
          </p>
          {match.location && (
            <p className="truncate text-xs text-slate-400">
              {match.location}
            </p>
          )}
          {match.matchTime && (
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
              <CalendarClock
                size={12}
                strokeWidth={1.75}
                className="shrink-0 text-lime-400"
              />
              <span className="truncate">
                {match.matchTime.slice(0, 5)}
                {match.matchEndTime
                  ? ` - ${match.matchEndTime.slice(0, 5)}`
                  : ""}
              </span>
            </div>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
            <span>
              {t("ledger.totalCost")}:{" "}
              <span className="font-semibold text-slate-100">
                {formatVnd(match.totalAmount)}
              </span>
            </span>
            <span>
              {t("ledger.collected")}:{" "}
              <span className="font-semibold text-emerald-300">
                {formatVnd(s.collected)}
              </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {t("ledger.attendeeProgress", {
              paid: s.paid,
              total: s.total,
            })}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          {s.completed ? (
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
              {t("ledger.paidBadge")}
            </span>
          ) : (
            <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
              {t("ledger.remainingBadge", {
                amount: formatVnd(s.remaining),
              })}
            </span>
          )}
          {open ? (
            <ChevronUp size={16} strokeWidth={2} className="text-slate-500" />
          ) : (
            <ChevronDown size={16} strokeWidth={2} className="text-slate-500" />
          )}
        </div>
      </button>

      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
        <button
          type="button"
          onClick={onCopyLink}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
        >
          {copied ? (
            <Check size={12} strokeWidth={2.25} className="text-lime-400" />
          ) : (
            <Share2 size={12} strokeWidth={2} />
          )}
          {copied
            ? t("match.linkCopied")
            : t("match.shareLink")}
        </button>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          aria-label={t("matches.delete")}
          className="ml-auto rounded-lg p-1.5 text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
        >
          <Trash2 size={15} strokeWidth={2} />
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-4 border-t border-white/10 pt-3">
          <PayerList
            payers={match.payers}
            userId={userId}
            busyKey={busyKey}
            onConfirm={(payer, confirmed) => onConfirmPayer(payer, confirmed)}
            onRequestRemove={(payer) => onRequestRemove(payer)}
          />

          <FeeForm
            match={match}
            userId={userId}
            onSaved={onSaved}
          />
        </div>
      )}
    </li>
  );
}
