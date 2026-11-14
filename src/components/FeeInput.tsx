"use client";

import { useI18n } from "@/lib/i18n";

export default function FeeInput({
  label,
  value,
  onChange,
  placeholder,
  suffix,
  showPreview = true,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  suffix?: string;
  showPreview?: boolean;
  compact?: boolean;
}) {
  const { t, formatVnd } = useI18n();
  const thousands = Number(value) || 0;
  return (
    <div className="space-y-1 text-sm">
      <label className="ml-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
        {label}
      </label>
      <div className="relative">
        <input
          type="number"
          min={0}
          step="1"
          inputMode="numeric"
          className={`w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 ${
            compact ? "py-2.5" : "py-3"
          } pr-16 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-lime-500/70`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder ?? "0"}
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500">
          {suffix ?? t("match.feeThousands")}
        </span>
      </div>
      {showPreview && (
        <p className="ml-1 text-[11px] text-lime-300/80">
          {thousands > 0 ? `= ${formatVnd(thousands * 1000)}` : " "}
        </p>
      )}
    </div>
  );
}
