"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useI18n } from "@/lib/i18n";

export default function BillLightbox({
  url,
  onClose,
}: {
  url: string;
  onClose: () => void;
}) {
  const { t } = useI18n();

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overscroll-contain bg-slate-950/90 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-md"
      onClick={onClose}
    >
      {/* Tapping the bill itself must not close the lightbox. */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center px-4"
        onClick={(event) => event.stopPropagation()}
      >
        <Image
          src={url}
          alt={t("match.courtBill")}
          width={1536}
          height={2048}
          unoptimized
          className="h-auto max-h-full w-auto max-w-full rounded-xl object-contain"
        />
      </div>

      {/* Thumb-reach close action for one-handed use. */}
      <div
        className="w-full px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="mx-auto block w-full max-w-sm rounded-xl border border-white/10 bg-slate-900/80 py-3 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:bg-slate-800 active:scale-[0.98]"
        >
          {t("common.close")}
        </button>
      </div>
    </div>
  );
}
