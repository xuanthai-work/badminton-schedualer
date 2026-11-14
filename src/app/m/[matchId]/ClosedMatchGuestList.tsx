"use client";

import { useI18n } from "@/lib/i18n";
import InitialAvatar from "@/components/InitialAvatar";
import type { PublicGuest } from "./usePublicMatch";

export default function ClosedMatchGuestList({
  guests,
  selectedId,
  onSelect,
}: {
  guests: PublicGuest[];
  selectedId: string | null;
  onSelect: (guest: PublicGuest) => void;
}) {
  const { t } = useI18n();
  return (
    <section className="glass-panel rounded-2xl p-5">
      <h2 className="text-base font-semibold text-slate-100">
        {t("publicMatch.closedListTitle")}
      </h2>
      <p className="mt-1 text-xs text-slate-400">
        {t("publicMatch.closedListSubtitle")}
      </p>
      {guests.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          {t("publicMatch.nobody")}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {guests.map((guest) => {
            const paid = guest.paymentStatus === "confirmed";
            return (
              <li
                key={guest.guestId}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-900/50 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <InitialAvatar name={guest.name} size={32} />
                  <span className="truncate text-sm text-slate-100">
                    {guest.name}
                  </span>
                  {guest.guestId === selectedId && (
                    <span className="rounded-full bg-lime-500/15 px-2 py-0.5 text-[10px] font-semibold text-lime-300">
                      {t("publicMatch.you")}
                    </span>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      paid
                        ? "bg-emerald-500/20 text-emerald-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {paid
                      ? t("publicMatch.confirmed")
                      : t("match.payUnpaid")}
                  </span>
                  {!paid && (
                    <button
                      type="button"
                      onClick={() => onSelect(guest)}
                      className="rounded-lg bg-lime-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:scale-[1.03] active:scale-95"
                    >
                      {t("publicMatch.imThisPlayer")}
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
