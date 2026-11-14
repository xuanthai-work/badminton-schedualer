"use client";

import { useI18n } from "@/lib/i18n";
import type { MatchGuest } from "@/lib/types";

export default function RemoveGuestModal({
  guest,
  isSelf,
  deleting,
  onConfirm,
  onCancel,
}: {
  guest: MatchGuest;
  isSelf: boolean;
  deleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-md sm:items-center">
      <div className="bg-slate-900 border border-slate-800/90 w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <h2 className="text-lg font-semibold">
          {t("match.removeGuestTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {isSelf
            ? t("match.removeSelfBody")
            : t("match.removeGuestBody", { name: guest.name })}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-600 active:scale-95 disabled:opacity-60"
          >
            {t("match.removeGuestBtn")}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 active:scale-95"
          >
            {t("common.cancel")}
          </button>
        </div>
      </div>
    </div>
  );
}
