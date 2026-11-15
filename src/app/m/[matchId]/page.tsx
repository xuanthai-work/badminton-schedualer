"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MapPin,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import MapsLinkButton from "@/components/MapsLinkButton";
import PullToRefresh from "@/components/PullToRefresh";
import BillLightbox from "@/components/BillLightbox";
import PeopleList from "./PeopleList";
import ClosedMatchGuestList from "./ClosedMatchGuestList";
import GuestPayment from "./GuestPayment";
import NameDialog from "./NameDialog";
import usePublicMatch from "./usePublicMatch";
import useGuestIdentity, { newGuestId } from "./useGuestIdentity";
import useMyDebts from "./useMyDebts";
import { guestRsvp } from "@/lib/api/guest";
import { hasErrorCode } from "@/lib/api/errors";

export default function PublicMatchPage() {
  const params = useParams<{ matchId: string }>();
  const matchId = params?.matchId;
  const { t, formatMatchHeading, formatVnd } = useI18n();

  const { data, loading, error, setError, load } = usePublicMatch(matchId);
  const { identity, lastName, saveIdentity, clearIdentity, adoptLegacy } =
    useGuestIdentity(matchId);
  const { debts: myDebts } = useMyDebts({
    maxMatches: 10,
    excludeMatchId: matchId,
    enabled: Boolean(data),
  });
  const otherDebts = myDebts.filter((d) => d.matchId !== matchId);

  useEffect(() => {
    if (data) adoptLegacy(data.guests.map((g) => g.guestId));
  }, [data, adoptLegacy]);

  const [busy, setBusy] = useState(false);
  const [dialogStatus, setDialogStatus] = useState<"yes" | "no" | null | "rename">(
    null
  );
  const [nameInput, setNameInput] = useState("");
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const [showListManual, setShowListManual] = useState(false);
  const [showBillLightbox, setShowBillLightbox] = useState(false);

  const submitRsvp = async (
    id: string,
    name: string,
    status: "yes" | "no"
  ): Promise<boolean> => {
    triggerHaptic("light");
    setBusy(true);
    setError("");
    try {
      let result: unknown;
      try {
        result = await guestRsvp({
          matchId: matchId ?? "",
          guestId: id,
          name,
          status,
          secret: identity?.secret ?? null,
        });
      } catch (err) {
        if (hasErrorCode(err, "match_full")) {
          throw new Error(t("publicMatch.matchFullError"));
        }
        if (hasErrorCode(err, "registration_locked")) {
          throw new Error(t("publicMatch.errRegistrationLocked"));
        }
        if (hasErrorCode(err, "duplicate_name")) {
          throw new Error(t("publicMatch.errDuplicateName"));
        }
        if (hasErrorCode(err, "unauthorized_guest")) {
          // This device is holding an identity it cannot prove it owns
          // (no valid secret) — e.g. it was mis-assigned someone else's.
          // Release it so the user can register under their real name.
          clearIdentity();
          setError("");
          triggerHaptic("warning");
          await load();
          return false;
        }
        throw err;
      }
      // Persist the server-issued secret so later edits/payments are authorized.
      if (result && typeof result === "object" && "secret" in result) {
        const secret = (result as { secret?: string }).secret;
        if (secret) saveIdentity({ id, name, secret });
      }
      await load();
      triggerHaptic("success");
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : t("publicMatch.errRsvp"));
      triggerHaptic("warning");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleRsvp = async (status: "yes" | "no") => {
    if (busy) return;
    if (identity) {
      await submitRsvp(identity.id, identity.name, status);
      return;
    }
    // Máy đã nhớ tên: đăng ký ngay bằng tên đó (sửa bằng "Không phải tôi").
    const remembered = lastName.trim();
    if (remembered) {
      const isDuplicate =
        status === "yes" &&
        data?.guests.some(
          (g) =>
            g.status === "yes" &&
            g.name.trim().toLowerCase() === remembered.toLowerCase()
        );
      if (!isDuplicate) {
        await submitRsvp(newGuestId(), remembered, status);
        return;
      }
      // Trùng tên với người khác trong trận này: báo lỗi và mở hộp thoại để đổi tên.
      setError(t("publicMatch.errDuplicateName"));
    }
    setNameInput(remembered);
    setDialogStatus(status);
  };

  const handleDialogSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = nameInput.trim();
    if (!name) {
      setError(t("publicMatch.errName"));
      return;
    }
    const id = identity?.id ?? newGuestId();
    // Client-side duplicate check for joins/renames; the RPC re-checks
    // server-side (case-insensitive after trimming).
    if (dialogStatus === "yes" || dialogStatus === "rename") {
      const isDuplicate = data?.guests.some(
        (g) =>
          g.status === "yes" &&
          g.guestId !== id &&
          g.name.trim().toLowerCase() === name.toLowerCase()
      );
      if (isDuplicate) {
        setError(t("publicMatch.errDuplicateName"));
        return;
      }
    }
    setDialogStatus(null);
    if (dialogStatus === "yes" || dialogStatus === "no") {
      await submitRsvp(id, name, dialogStatus);
    } else if (dialogStatus === "rename" && identity) {
      const current = data?.guests.find((g) => g.guestId === identity.id);
      if (current) {
        await submitRsvp(id, name, current.status);
      }
    }
  };

  const handleNotMe = async () => {
    if (busy || !identity) return;
    // Đang đăng ký dưới tên sai thì hủy dòng đó trước, tránh để lại người "ma" trong danh sách.
    if (myGuest?.status === "yes") {
      const ok = await submitRsvp(identity.id, identity.name, "no");
      if (!ok) return;
    }
    clearIdentity({ forgetName: true });
    setSelectedGuestId(null);
  };

  const match = data?.match ?? null;
  const myGuest = identity
    ? data?.guests.find((g) => g.guestId === identity.id)
    : undefined;

  const yesGuests = data?.guests.filter((g) => g.status === "yes") ?? [];
  // Which player's VietQR to show on a closed match: an explicitly chosen one,
  // otherwise the identity remembered on this device.
  const activeGuest = selectedGuestId
    ? yesGuests.find((g) => g.guestId === selectedGuestId)
    : myGuest;

  const yesPeople = yesGuests.map((g) => ({
    key: g.guestId,
    name: g.name,
    avatarUrl: null,
  }));
  const isFull = yesPeople.length >= 20;

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-5 py-10 pb-16 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />

      <PullToRefresh onRefresh={load}>
        <div className="relative mx-auto flex w-full max-w-xl flex-col gap-6">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-lime-400">
            BSche
          </p>

          {loading ? (
            <div className="glass-panel h-48 animate-pulse rounded-2xl" />
          ) : error && !match ? (
            <div className="glass-panel rounded-2xl p-6 text-center">
              <p className="text-sm text-rose-300">{error}</p>
            </div>
          ) : data && match ? (
            <>
              <header className="space-y-1">
                <p className="text-sm text-slate-400">
                  {t("publicMatch.inviteLine")}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold leading-tight">
                    {formatMatchHeading(match.date)}
                  </h1>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                      match.status === "closed"
                        ? "border-white/10 bg-slate-800 text-slate-400"
                        : match.rsvpLocked
                          ? "border-rose-500/30 bg-rose-500/20 text-rose-300"
                          : "border-emerald-500/30 bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {match.status === "closed"
                      ? t("publicMatch.statusClosed")
                      : match.rsvpLocked
                        ? t("publicMatch.statusLocked")
                        : t("publicMatch.statusOpen")}
                  </span>
                </div>
              </header>

              {error && <p className="text-sm text-rose-400">{error}</p>}

              {otherDebts.length > 0 && (
                <Link
                  href="/me"
                  className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-200 transition hover:border-amber-400/50 active:scale-[0.99]"
                >
                  <span>
                    {t("myDebts.bannerText", {
                      count: otherDebts.length,
                      amount: formatVnd(otherDebts.reduce((sum, d) => sum + d.amount, 0)),
                    })}
                  </span>
                  <span className="shrink-0 text-xs uppercase tracking-[0.15em] text-amber-300">
                    {t("myDebts.bannerCta")}
                  </span>
                </Link>
              )}

              <section className="glass-panel rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <p className="inline-flex items-center gap-1.5 whitespace-nowrap text-xl font-semibold text-lime-300">
                    <Clock size={18} strokeWidth={2} className="shrink-0" />
                    {match.time.slice(0, 5)}
                    {match.endTime ? ` – ${match.endTime.slice(0, 5)}` : ""}
                  </p>
                  <p className="flex min-w-0 items-center gap-1.5 text-base font-medium text-slate-100">
                    <MapPin
                      size={15}
                      strokeWidth={1.75}
                      className="shrink-0 text-lime-400"
                    />
                    <span className="min-w-0 truncate">{match.location}</span>
                  </p>
                </div>

                {match.locationUrl && match.status !== "closed" && (
                  <div className="mt-4">
                    <MapsLinkButton url={match.locationUrl} />
                  </div>
                )}
              </section>

              {match.status === "closed" ? (
                activeGuest &&
                activeGuest.status === "yes" &&
                !showListManual ? (
                  <GuestPayment
                    amount={data.expense?.feePerPerson ?? 0}
                    payee={data.payee}
                    status={activeGuest.paymentStatus}
                    matchId={matchId}
                    guestId={activeGuest.guestId}
                    onBackToList={() => setShowListManual(true)}
                  />
                ) : (
                  <ClosedMatchGuestList
                    guests={yesGuests}
                    selectedId={activeGuest?.guestId ?? null}
                    onSelect={(guest) => {
                      // Viewing someone's VietQR is display-only: never overwrite
                      // the identity stored on this device with theirs.
                      setSelectedGuestId(guest.guestId);
                      setShowListManual(false);
                    }}
                  />
                )
              ) : (
                <section className="glass-panel rounded-2xl p-5">
                  <h2 className="text-center text-lg font-semibold">
                    {t("publicMatch.rsvpQuestion")}
                  </h2>
                  {identity && (
                    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-xs text-slate-400">
                      <span>{t("publicMatch.usingName", { name: identity.name })}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleNotMe()}
                        className="font-semibold text-lime-300 underline-offset-2 hover:underline disabled:opacity-60"
                      >
                        {t("publicMatch.notMe")}
                      </button>
                    </p>
                  )}
                  {myGuest?.status === "yes" && identity ? (
                    <div className="mt-4 space-y-3">
                      <p className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500/15 px-3 py-3 text-sm font-semibold text-emerald-300">
                        <CheckCircle2 size={18} strokeWidth={2} />
                        {t("publicMatch.registeredBadge")}
                      </p>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setNameInput(identity.name);
                            setDialogStatus("rename");
                          }}
                          className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500 active:scale-95"
                        >
                          {t("publicMatch.rename")}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void submitRsvp(identity.id, identity.name, "no")
                          }
                          className="rounded-lg border border-rose-700/60 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:border-rose-500 active:scale-95 disabled:opacity-60"
                        >
                          {t("publicMatch.cancelRsvp")}
                        </button>
                      </div>
                    </div>
                  ) : match.rsvpLocked && !identity?.secret ? (
                    <div className="mt-4 flex flex-col items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-4 text-center">
                      <Lock size={20} strokeWidth={2} className="text-amber-300" />
                      <p className="text-sm font-semibold text-amber-200">
                        {t("publicMatch.registrationLocked")}
                      </p>
                    </div>
                  ) : isFull ? (
                    <button
                      type="button"
                      disabled
                      className="mt-4 flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 py-4 text-base font-semibold text-slate-400"
                    >
                      {t("publicMatch.matchFull")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRsvp("yes")}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-lime-500 py-4 text-base font-semibold text-slate-950 shadow-[0_0_30px_rgba(163,230,53,0.4)] transition hover:scale-[1.01] active:scale-95 disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 size={22} className="animate-spin" />
                      ) : (
                        <CheckCircle2 size={22} strokeWidth={2} />
                      )}
                      {t("publicMatch.join")}
                    </button>
                  )}
                </section>
              )}

              {match.status === "open" && (
                <>
                  <section>
                    <PeopleList
                      title={t("publicMatch.joinList", { count: yesPeople.length })}
                      list={yesPeople}
                      tone="lime"
                      emptyLabel={t("publicMatch.nobody")}
                      selfId={identity?.id ?? null}
                    />
                  </section>

                  {match.courtBillUrl && (
                    <section className="glass-panel rounded-2xl p-5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-lime-300">
                        {t("match.courtBill")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowBillLightbox(true)}
                        aria-label={t("match.viewBill")}
                        className="group relative mt-3 flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950/80 transition hover:border-lime-500/40"
                      >
                        <Image
                          src={match.courtBillUrl}
                          alt={t("match.courtBill")}
                          fill
                          unoptimized
                          sizes="(max-width: 768px) 100vw, 640px"
                          style={{ objectFit: "contain" }}
                        />
                      </button>
                    </section>
                  )}
                </>
              )}
            </>
          ) : null}
        </div>
      </PullToRefresh>

      {dialogStatus && (
        <NameDialog
          name={nameInput}
          onNameChange={setNameInput}
          busy={busy}
          onSubmit={handleDialogSubmit}
          onCancel={() => setDialogStatus(null)}
        />
      )}

      {showBillLightbox && match?.courtBillUrl && match.status === "open" && (
        <BillLightbox
          url={match.courtBillUrl}
          onClose={() => setShowBillLightbox(false)}
        />
      )}
    </main>
  );
}
