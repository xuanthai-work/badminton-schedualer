"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  Check,
  MapPin,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { ensureUserProfile, type UserSummary } from "@/lib/userProfile";
import { readCache, writeCache, clearCache } from "@/lib/cache";
import { useI18n } from "@/lib/i18n";
import { useConfirm } from "@/components/ConfirmProvider";
import { useToast } from "@/components/ToastProvider";
import EmptyState from "@/components/EmptyState";
import BottomNav from "@/components/BottomNav";
import PullToRefresh from "@/components/PullToRefresh";
import CreateMatchPanel from "./CreateMatchPanel";
import { getSessionUser } from "@/lib/api/auth";
import { fetchHostMatches, deleteMatch } from "@/lib/api/match";
import { subscribeToTables } from "@/lib/api/realtime";
import type { HostMatchListItem } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const { t, formatMatchHeading } = useI18n();
  const confirm = useConfirm();
  const toast = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string>("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [matches, setMatches] = useState<HostMatchListItem[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // One-shot toast driven by ?notice=... (e.g. the bell redirects here when
  // a notification points at a deleted match). Cleans the URL immediately.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("notice") !== "match-gone") return;
    window.history.replaceState(null, "", "/dashboard");
    const show = window.setTimeout(
      () => toast(t("dashboard.matchGone"), "info"),
      0
    );
    return () => window.clearTimeout(show);
  }, [t, toast]);

  const loadMatches = useCallback(async (uid: string) => {
    const list = await fetchHostMatches(uid, t("match.untitled"));
    setMatches(list);
    writeCache(`matches:${uid}`, list);
  }, [t]);

  useEffect(() => {
    const init = async () => {
      let hadCache = false;
      try {
        const user = await getSessionUser();
        if (!user) {
          clearCache();
          router.replace("/");
          return;
        }

        const uid = user.id;
        setUserId(uid);

        const cachedMatches = readCache<HostMatchListItem[]>(`matches:${uid}`);
        const cachedSummary = readCache<UserSummary>(`summary:${uid}`);
        if (cachedSummary) {
          if (cachedSummary.name) setDisplayName(cachedSummary.name);
          setAvatarUrl(cachedSummary.avatarUrl);
        }
        if (cachedMatches) {
          hadCache = true;
          setMatches(cachedMatches);
          setLoading(false);
        }

        // Hồ sơ và danh sách trận chỉ cần uid, nên chạy song song (1 vòng thay vì 3).
        const [summary] = await Promise.all([
          ensureUserProfile(user),
          loadMatches(uid),
        ]);
        if (summary.name) {
          setDisplayName(summary.name);
        }
        setAvatarUrl(summary.avatarUrl);
        writeCache(`summary:${uid}`, summary);
      } catch (err) {
        if (!hadCache) {
          setError(err instanceof Error ? err.message : t("dashboard.loadError"));
        }
      } finally {
        setLoading(false);
      }
    };

    void init();
  }, [router, loadMatches, t]);

  // Surface guest RSVPs live so the counts stay fresh.
  useEffect(() => {
    if (!userId) return;
    return subscribeToTables(
      "dash-matches",
      [{ table: "match_guests" }, { table: "matches" }],
      () => void loadMatches(userId)
    );
  }, [userId, loadMatches]);

  // Only un-settled matches live on the home page. The source list is
  // newest-first, but open matches read best oldest-first.
  const openMatches = useMemo(
    () =>
      matches
        .filter((match) => match.status === "open")
        .sort((a, b) =>
          `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)
        ),
    [matches]
  );

  const handleCopyLink = async (matchId: string) => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/m/${matchId}`
      );
      setCopiedId(matchId);
      window.setTimeout(
        () => setCopiedId((c) => (c === matchId ? null : c)),
        1600
      );
    } catch {
      /* clipboard unavailable — ignore */
    }
  };

  const handleDelete = async (matchId: string) => {
    if (
      !(await confirm({
        message: t("matches.confirmDelete"),
        confirmLabel: t("matches.delete"),
        destructive: true,
      }))
    )
      return;
    setBusyId(matchId);
    try {
      await deleteMatch(matchId);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("matches.errDelete"));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 pb-[calc(7rem+env(safe-area-inset-bottom))] text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-32 h-80 w-80 rounded-full bg-lime-500/5 blur-3xl"
      />

      <PullToRefresh
        onRefresh={() => (userId ? loadMatches(userId) : Promise.resolve())}
      >
        <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-8 pb-16">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-lime-400">
              {t("dashboard.eyebrow")}
            </p>
            <h1 className="mt-1 text-2xl font-semibold leading-tight text-lime-400">
              {t("dashboard.myMatches")}
            </h1>
          </div>
        </header>

        <section className="flex items-center gap-4">
          <UserAvatar name={displayName} url={avatarUrl} />
          <div className="min-w-0 space-y-1">
            <h2 className="text-[28px] font-semibold leading-tight">
              {t("dashboard.greeting")}{" "}
              <span className="text-lime-400">
                {displayName || t("dashboard.defaultName")}
              </span>
            </h2>
            <p className="text-sm text-slate-300">
              {t("dashboard.readyToday")}
            </p>
          </div>
        </section>

        {userId ? <CreateMatchPanel onCreated={() => void loadMatches(userId)} /> : null}

        {error && <p className="text-sm text-rose-400">{error}</p>}

        <section className="space-y-3">
          {loading ? (
            <div className="glass-panel h-32 animate-pulse rounded-2xl" />
          ) : openMatches.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              message={t("dashboard.emptyMatches")}
            />
          ) : (
            openMatches.map((match) => (
              <article
                key={match.id}
                className="glass-panel rounded-2xl p-4 transition hover:border-lime-500/40"
              >
                <Link
                  href={`/dashboard/matches/${match.id}`}
                  className="group block"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="truncate text-base font-semibold leading-tight">
                        {formatMatchHeading(match.date)}
                      </h4>
                      <div className="mt-1 flex items-center gap-1.5 text-sm text-slate-300">
                        <CalendarClock
                          size={14}
                          strokeWidth={1.75}
                          className="shrink-0 text-lime-400"
                        />
                        <span className="truncate">
                          {match.time.slice(0, 5)}
                          {match.endTime
                            ? ` - ${match.endTime.slice(0, 5)}`
                            : ""}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin
                          size={12}
                          strokeWidth={1.75}
                          className="shrink-0"
                        />
                        <span className="line-clamp-1">{match.location}</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
                        <Users size={12} strokeWidth={1.75} className="shrink-0" />
                        <span>
                          {t("matches.attendees", {
                            count: match.attendees,
                          })}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.16em] ${
                        match.status === "closed"
                          ? "border-white/10 bg-slate-800 text-slate-400"
                          : match.rsvpLocked
                            ? "border-rose-500/30 bg-rose-500/20 text-rose-300"
                            : "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                      }`}
                    >
                      {match.status === "closed"
                        ? t("matches.statusClosed")
                        : match.rsvpLocked
                          ? t("matches.statusLocked")
                          : t("matches.statusOpen")}
                    </span>
                  </div>
                </Link>

                <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => void handleCopyLink(match.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
                  >
                    {copiedId === match.id ? (
                      <Check size={12} strokeWidth={2.25} className="text-lime-400" />
                    ) : (
                      <Share2 size={12} strokeWidth={2} />
                    )}
                    {copiedId === match.id
                      ? t("match.linkCopied")
                      : t("match.shareLink")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(match.id)}
                    disabled={busyId === match.id}
                    aria-label={t("matches.delete")}
                    className="ml-auto rounded-lg p-1.5 text-rose-400 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                  >
                    <Trash2 size={15} strokeWidth={2} />
                  </button>
                </div>
              </article>
            ))
          )}
        </section>
        </div>
      </PullToRefresh>

      <BottomNav />
    </main>
  );
}

function UserAvatar({ name, url }: { name: string; url: string | null }) {
  if (url) {
    return (
      <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-lime-500/30">
        <Image
          src={url}
          alt=""
          fill
          unoptimized
          sizes="56px"
          style={{ objectFit: "cover" }}
        />
      </span>
    );
  }
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  return (
    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-lime-500/30 bg-slate-800/80 text-xl font-semibold text-lime-300">
      {initial}
    </span>
  );
}
