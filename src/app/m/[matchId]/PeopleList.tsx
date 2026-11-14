"use client";

import { useI18n } from "@/lib/i18n";
import InitialAvatar from "@/components/InitialAvatar";

export type Person = { key: string; name: string; avatarUrl: string | null };

export default function PeopleList({
  title,
  list,
  tone,
  emptyLabel,
  selfId,
}: {
  title: string;
  list: Person[];
  tone: "lime" | "rose";
  emptyLabel: string;
  selfId: string | null;
}) {
  const { t } = useI18n();
  const toneClass = tone === "lime" ? "text-lime-300" : "text-rose-300";
  return (
    <div className="glass-panel rounded-2xl p-4">
      <p
        className={`text-[11px] font-semibold uppercase tracking-[0.2em] ${toneClass}`}
      >
        {title}
      </p>
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {list.map((p) => (
            <li
              key={p.key}
              className="flex items-center gap-3 rounded-xl bg-slate-900/50 px-3 py-2"
            >
              <InitialAvatar name={p.name} url={p.avatarUrl} size={32} />
              <span className="text-sm text-slate-100">{p.name}</span>
              {p.key === selfId && (
                <span className="ml-auto rounded-full bg-lime-500/15 px-2 py-0.5 text-[10px] font-semibold text-lime-300">
                  {t("publicMatch.you")}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
