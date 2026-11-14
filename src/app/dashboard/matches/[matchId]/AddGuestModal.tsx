"use client";

import { useI18n } from "@/lib/i18n";

export default function AddGuestModal({
  name,
  onNameChange,
  busy,
  onSubmit,
  onCancel,
}: {
  name: string;
  onNameChange: (v: string) => void;
  busy: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-md sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-900 p-6 shadow-2xl">
        <h2 className="text-lg font-semibold">
          {t("match.addGuestTitle")}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {t("match.addGuestHint")}
        </p>
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
          <input
            autoFocus
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder={t("match.addGuestPlaceholder")}
            maxLength={60}
            className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="flex-1 rounded-xl bg-lime-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] active:scale-95 disabled:opacity-60"
            >
              {busy ? t("match.saving") : t("common.confirm")}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 active:scale-95"
            >
              {t("common.cancel")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
