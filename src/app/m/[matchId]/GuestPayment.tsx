"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, CheckCircle2, Copy, QrCode } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { bankByCode } from "@/lib/banks";
import type { PaymentStatus } from "@/lib/types";
import type { Payee } from "./usePublicMatch";

export default function GuestPayment({
  amount,
  payee,
  status,
  matchId,
  guestId,
  onBackToList,
}: {
  amount: number;
  payee: Payee | null;
  status: PaymentStatus;
  matchId: string | undefined;
  guestId: string;
  onBackToList?: () => void;
}) {
  const { t, formatVnd } = useI18n();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    } catch {
      /* clipboard unavailable — ignore */
    }
  };

  const bank = bankByCode(payee?.bankId);
  const bankAccount = payee?.bankAccount ?? null;
  const holder = payee?.bankAccountName || payee?.name || "";
  // Standardized, regex-extractable transfer code: "BSCHEL <match> <guest>".
  // The webhook (/api/webhook/bank-payment) parses it to reconcile payments.
  const shortMatch = (matchId ?? "")
    .replace(/-/g, "")
    .slice(0, 8)
    .toUpperCase();
  const shortGuest = (guestId ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 6)
    .toUpperCase();
  const memo = `BSCHEL ${shortMatch} ${shortGuest}`;
  const hasBank = Boolean(bank && bankAccount);
  const qrSrc = hasBank
    ? `https://img.vietqr.io/image/${bank!.vietqr}-${bankAccount}-compact2.png?amount=${Math.round(
        amount
      )}&addInfo=${encodeURIComponent(memo)}&accountName=${encodeURIComponent(holder)}`
    : null;

  return (
    <section className="glass-panel rounded-2xl p-5">
      <div className="mb-3 flex items-center gap-2">
        <QrCode size={18} strokeWidth={1.75} className="text-lime-400" />
        <h2 className="text-base font-semibold">
          {t("publicMatch.paymentTitle")}
        </h2>
      </div>

      <div className="rounded-xl bg-lime-500/10 px-3 py-3 text-center">
        <p className="text-xs uppercase tracking-[0.18em] text-lime-300">
          {t("publicMatch.amountDue")}
        </p>
        <p className="text-2xl font-semibold text-lime-200">
          {formatVnd(amount)}
        </p>
      </div>

      {status === "confirmed" ? (
        <p className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-3 text-sm font-semibold text-emerald-300">
          <CheckCircle2 size={18} strokeWidth={2} />
          {t("publicMatch.confirmed")}
        </p>
      ) : (
        <>
          {qrSrc && hasBank ? (
            <>
              <div className="mt-4 flex flex-col items-center gap-2">
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-white p-2">
                  <Image
                    src={qrSrc}
                    alt="VietQR"
                    width={220}
                    height={220}
                    className="h-auto w-auto"
                    unoptimized
                  />
                </div>
                <p className="text-xs text-slate-400">
                  {t("publicMatch.scanHint")}
                </p>
              </div>

              <dl className="mt-4 space-y-2 text-sm">
                <CopyRow
                  label={t("publicMatch.bank")}
                  value={bank!.label}
                />
                <CopyRow
                  label={t("publicMatch.account")}
                  value={bankAccount!}
                  copied={copied === "acc"}
                  onCopy={() => void copy("acc", bankAccount!)}
                  copyLabel={t("publicMatch.copy")}
                  copiedLabel={t("publicMatch.copied")}
                />
                {holder && (
                  <CopyRow label={t("publicMatch.holder")} value={holder} />
                )}
                <CopyRow
                  label={t("publicMatch.memoLabel")}
                  value={memo}
                  copied={copied === "memo"}
                  onCopy={() => void copy("memo", memo)}
                  copyLabel={t("publicMatch.copy")}
                  copiedLabel={t("publicMatch.copied")}
                />
              </dl>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              {t("publicMatch.payNone")}
            </p>
          )}
        </>
      )}

      {onBackToList && (
        <button
          type="button"
          onClick={onBackToList}
          className="mt-4 w-full rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-500 active:scale-95"
        >
          {t("publicMatch.switchPlayer")}
        </button>
      )}
    </section>
  );
}

function CopyRow({
  label,
  value,
  copied,
  onCopy,
  copyLabel,
  copiedLabel,
}: {
  label: string;
  value: string;
  copied?: boolean;
  onCopy?: () => void;
  copyLabel?: string;
  copiedLabel?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-400">{label}</dt>
      <dd className="flex min-w-0 items-center gap-2 text-slate-100">
        <span className="truncate font-semibold tracking-wide">{value}</span>
        {onCopy && (
          <button
            type="button"
            onClick={onCopy}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition hover:border-slate-500 active:scale-95"
          >
            {copied ? (
              <Check size={12} strokeWidth={2.25} className="text-lime-400" />
            ) : (
              <Copy size={12} strokeWidth={1.75} />
            )}
            {copied ? copiedLabel : copyLabel}
          </button>
        )}
      </dd>
    </div>
  );
}
