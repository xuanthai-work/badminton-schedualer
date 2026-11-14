"use client";

import Image from "next/image";
import { Check, Copy, Link2, Loader2, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function SyncBindModal({
  loading,
  error,
  bindLink,
  bindQrSrc,
  copied,
  onClose,
  onCopy,
}: {
  loading: boolean;
  error: string;
  bindLink: string;
  bindQrSrc: string | null;
  copied: boolean;
  onClose: () => void;
  onCopy: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-4 backdrop-blur-md sm:items-center">
      <div className="w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">
            {t("profile.syncModalTitle")}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="rounded-lg p-1 text-slate-400 transition hover:text-slate-200"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          {t("profile.syncModalHint")}
        </p>

        {loading ? (
          <p className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-400">
            <Loader2 size={16} className="animate-spin text-lime-400" />
            {t("profile.syncLoading")}
          </p>
        ) : error ? (
          <p className="mt-4 text-sm text-rose-400">{error}</p>
        ) : bindQrSrc ? (
          <>
            <div className="mt-4 flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-white p-2">
                <Image
                  src={bindQrSrc}
                  alt="Bind QR"
                  width={240}
                  height={240}
                  className="h-auto w-auto"
                  unoptimized
                />
              </div>
            </div>
            <a
              href={bindLink}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-lime-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] active:scale-95"
            >
              <Link2 size={16} strokeWidth={2} />
              {t("profile.syncOpenApp")}
            </a>
            <button
              type="button"
              onClick={onCopy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 active:scale-95"
            >
              {copied ? (
                <Check size={14} strokeWidth={2.25} className="text-lime-400" />
              ) : (
                <Copy size={14} strokeWidth={2} />
              )}
              {copied
                ? t("profile.syncCopied")
                : t("profile.syncCopyLink")}
            </button>
            <ol className="mt-4 space-y-1 text-xs text-slate-400">
              <li>{t("profile.syncStep1")}</li>
              <li>{t("profile.syncStep2")}</li>
              <li>{t("profile.syncStep3")}</li>
            </ol>
          </>
        ) : null}
      </div>
    </div>
  );
}
