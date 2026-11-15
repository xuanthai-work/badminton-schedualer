"use client";

import Link from "next/link";
import { Clock, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import PullToRefresh from "@/components/PullToRefresh";
import useMyDebts from "@/app/m/[matchId]/useMyDebts";

export default function MyDebtsPage() {
  const { t, formatVnd, formatMatchHeading } = useI18n();
  const { debts, loading, partialError, reload } = useMyDebts({ refreshMinMs: 3000 });

  const totalAmount = debts.reduce((sum, d) => sum + d.amount, 0);

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-5 py-10 pb-16 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />

      <PullToRefresh onRefresh={reload}>
        <div className="relative mx-auto flex w-full max-w-xl flex-col gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-lime-400">
              BSche
            </p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight text-slate-100">
              {t("myDebts.title")}
            </h1>
          </div>

          {partialError && (
            <p className="text-sm text-rose-400">
              {t("myDebts.errPartial")}
            </p>
          )}

          {loading ? (
            <div className="glass-panel h-48 animate-pulse rounded-2xl" />
          ) : debts.length > 0 ? (
            <>
              <div className="glass-panel flex items-center justify-between rounded-2xl p-4">
                <span className="text-sm text-slate-300">
                  {t("myDebts.total")}
                </span>
                <span className="text-xl font-bold text-lime-400">
                  {formatVnd(totalAmount)}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {debts.map((debt) => (
                  <div
                    key={debt.matchId}
                    className="glass-panel flex flex-col gap-3 rounded-2xl p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-base font-semibold text-slate-100">
                          {formatMatchHeading(debt.date)}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1 font-medium text-lime-300">
                            <Clock size={14} className="shrink-0" />
                            {debt.time.slice(0, 5)}
                          </span>
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <MapPin size={14} className="shrink-0 text-lime-400" />
                            <span className="truncate">{debt.location}</span>
                          </span>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                          debt.status === "submitted"
                            ? "border-sky-500/30 bg-sky-500/10 text-sky-300"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        }`}
                      >
                        {debt.status === "submitted"
                          ? t("myDebts.statusSubmitted")
                          : t("myDebts.statusUnpaid")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                      <span className="text-base font-bold text-slate-100">
                        {formatVnd(debt.amount)}
                      </span>
                      <Link
                        href={`/m/${debt.matchId}`}
                        className="inline-flex items-center rounded-xl bg-lime-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(163,230,53,0.3)] transition hover:bg-lime-400 active:scale-95"
                      >
                        {t("myDebts.pay")}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="glass-panel rounded-2xl p-8 text-center">
              <p className="text-base font-medium text-slate-200">
                {t("myDebts.empty")}
              </p>
              <p className="mt-2 text-xs text-slate-400">
                {t("myDebts.emptyHint")}
              </p>
            </div>
          )}
        </div>
      </PullToRefresh>
    </main>
  );
}
