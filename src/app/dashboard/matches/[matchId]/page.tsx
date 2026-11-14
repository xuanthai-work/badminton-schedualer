"use client";

import { useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  Clock,
  ImagePlus,
  Lock,
  MapPin,
  ReceiptText,
  Share2,
  UnlockKeyhole,
} from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import BottomNav from "@/components/BottomNav";
import PullToRefresh from "@/components/PullToRefresh";
import MapsPreview from "@/components/MapsPreview";
import { useConfirm } from "@/components/ConfirmProvider";
import FeeInput from "@/components/FeeInput";
import EditMatchPanel from "./EditMatchPanel";
import ParticipantList from "./ParticipantList";
import RemoveGuestModal from "@/components/RemoveGuestModal";
import AddGuestModal from "./AddGuestModal";
import BillLightbox from "@/components/BillLightbox";
import useMatchDetail from "./useMatchDetail";
import {
  BILL_BUCKET,
  BILL_MAX_BYTES,
  BILL_MIME,
  BILL_EXTS,
  extractBillPath,
} from "@/lib/courtBill";
import type { MatchGuest } from "@/lib/types";

type Guest = MatchGuest;

export default function MatchDetailPage() {
  const router = useRouter();
  const { t, formatVnd, formatMatchHeading } = useI18n();
  const confirm = useConfirm();
  const params = useParams<{ matchId: string }>();
  const matchId = params?.matchId;

  const {
    userId, match, setMatch, guests, expense,
    loading, error, setError,
    courtFee, setCourtFee, shuttleFee, load,
  } = useMatchDetail(matchId);

  const [payBusy, setPayBusy] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [guestToDelete, setGuestToDelete] = useState<Guest | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [showAddGuestModal, setShowAddGuestModal] = useState(false);
  const [newGuestName, setNewGuestName] = useState("");
  const [addingGuest, setAddingGuest] = useState(false);
  const [isEditingFee, setIsEditingFee] = useState(false);

  const [tubePrice, setTubePrice] = useState("");
  const [shuttleCount, setShuttleCount] = useState("");
  const [settleBusy, setSettleBusy] = useState(false);
  const [settleMsg, setSettleMsg] = useState("");

  const billFileRef = useRef<HTMLInputElement>(null);
  const [billBusy, setBillBusy] = useState(false);
  const [showBillLightbox, setShowBillLightbox] = useState(false);

  const isHost = Boolean(match && userId && match.createdBy === userId);

  const guestYes = guests.filter((g) => g.status === "yes");
  const attendeeCount = guestYes.length;

  // Shuttle cost is derived from tube price + shuttle count; falls back to the
  // stored total when the host hasn't entered the tube/count pair.
  const tubePriceNum = Number(tubePrice) || 0;
  const shuttleCountNum = Number(shuttleCount) || 0;
  const shuttleFeeCalculated =
    tubePriceNum > 0 && shuttleCountNum > 0
      ? Math.round(((tubePriceNum * 1000) / 12) * shuttleCountNum)
      : (Number(shuttleFee) || 0) * 1000;
  const courtFeeTotal = (Number(courtFee) || 0) * 1000;
  const totalCost = courtFeeTotal + shuttleFeeCalculated;
  const feePerPersonPreview =
    attendeeCount > 0 ? Math.round(totalCost / attendeeCount) : 0;

  const handleSettle = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!matchId || !userId) return;

    setSettleBusy(true);
    setSettleMsg("");
    setError("");
    try {
      const court = courtFeeTotal;
      const shuttle = shuttleFeeCalculated;
      if (court < 0 || shuttle < 0) {
        throw new Error(t("match.errNegativeFee"));
      }

      const { data, error: rpcError } = await supabase.rpc("settle_match", {
        target_match_id: matchId,
        court,
        shuttle,
      });
      if (rpcError) throw new Error(rpcError.message);

      const result = data as {
        attendees?: number;
        fee_per_person?: number;
      } | null;
      if (result) {
        setSettleMsg(
          t("match.settledMsg", {
            count: result.attendees ?? 0,
            amount: formatVnd(result.fee_per_person ?? 0),
          })
        );
      } else {
        setSettleMsg(t("match.settledMsgSimple"));
      }
      // Jump straight to the ledger with this match auto-expanded so the host
      // sees the collection table and VietQR right away.
      triggerHaptic("success");
      router.push(`/dashboard/debts?matchId=${matchId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("match.errSettle"));
    } finally {
      setSettleBusy(false);
    }
  };

  const handleConfirmGuest = async (guestId: string, confirmed: boolean) => {
    if (!matchId || !userId) return;
    setPayBusy(guestId);
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("confirm_guest_payment", {
        p_match_id: matchId,
        p_guest_id: guestId,
        p_confirmed: confirmed,
      });
      if (rpcError) throw new Error(rpcError.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("match.errConfirmGuest"));
    } finally {
      setPayBusy(null);
    }
  };

  const handleRemoveGuest = async () => {
    if (!guestToDelete) return;
    setDeleting(true);
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("host_remove_guest", {
        p_match_id: matchId,
        p_guest_id: guestToDelete.guestId,
      });
      if (rpcError) throw new Error(rpcError.message);
      setGuestToDelete(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("match.errRemoveGuest"));
    } finally {
      setDeleting(false);
    }
  };

  const handleAddGuest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!matchId || !userId) return;
    const name = newGuestName.trim();
    if (!name) {
      setError(t("match.errNameEmpty"));
      return;
    }
    if (
      guests.some(
        (g) =>
          g.status === "yes" &&
          g.name.trim().toLowerCase() === name.toLowerCase()
      )
    ) {
      setError(t("match.errDuplicateName"));
      return;
    }
    setAddingGuest(true);
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("host_add_guest", {
        p_match_id: matchId,
        p_name: name,
      });
      if (rpcError) {
        if (rpcError.message?.includes("match_full")) {
          throw new Error(t("publicMatch.matchFullError"));
        }
        if (rpcError.message?.includes("duplicate_name")) {
          throw new Error(t("match.errDuplicateName"));
        }
        throw new Error(rpcError.message);
      }
      triggerHaptic("success");
      setNewGuestName("");
      setShowAddGuestModal(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("ledger.actionError"));
    } finally {
      setAddingGuest(false);
    }
  };

  const handleToggleEditFee = async () => {
    if (isEditingFee) {
      setIsEditingFee(false);
      return;
    }
    const paidCount = guests.filter(
      (g) =>
        g.status === "yes" &&
        g.paymentStatus === "confirmed" &&
        g.guestId !== userId
    ).length;
    if (paidCount > 0) {
      const ok = await confirm({
        title: t("match.warnEditFeeTitle"),
        message: t("match.warnEditFeeMsg", { count: paidCount }),
        confirmLabel: t("common.continue"),
        cancelLabel: t("common.cancel"),
        destructive: true,
      });
      if (!ok) return;
    }
    setIsEditingFee(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/m/${matchId}`
      );
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1600);
    } catch {
      /* clipboard unavailable — ignore */
    }
  };

  const handleToggleRsvpLock = async () => {
    if (!matchId || !match) return;
    const nextLocked = !match.rsvpLocked;
    setError("");
    try {
      const { error: updateError } = await supabase
        .from("matches")
        .update({ rsvp_locked: nextLocked })
        .eq("id", matchId);
      if (updateError) throw new Error(updateError.message);
      triggerHaptic("success");
      setMatch((prev) => (prev ? { ...prev, rsvpLocked: nextLocked } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("match.errUpdate"));
    }
  };

  const triggerPickBill = () => {
    if (billBusy) return;
    billFileRef.current?.click();
  };

  // Best-effort cleanup of the replaced/removed bill object in Storage. The DB
  // row is the source of truth, so a failed cleanup is silently ignored.
  const removeBillObject = (url: string | null | undefined) => {
    if (!url) return;
    const path = extractBillPath(url);
    if (path) void supabase.storage.from(BILL_BUCKET).remove([path]);
  };

  const handleBillFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // reset so the same file can be picked again
    if (!file || !matchId || !userId) return;

    if (!BILL_MIME.includes(file.type)) {
      setError(t("upload.errOnlyImages"));
      return;
    }
    const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
    if (!BILL_EXTS.includes(ext)) {
      setError(t("upload.errOnlyImages"));
      return;
    }
    if (file.size > BILL_MAX_BYTES) {
      setError(t("upload.errTooLarge"));
      return;
    }

    setBillBusy(true);
    setError("");
    try {
      const path = `${userId}/court-bill-${matchId}-${Date.now()}.${ext.slice(1)}`;
      const { error: uploadError } = await supabase.storage
        .from(BILL_BUCKET)
        .upload(path, file, {
          contentType: file.type,
          upsert: false,
          cacheControl: "3600",
        });
      if (uploadError) throw new Error(uploadError.message);

      const { data } = supabase.storage.from(BILL_BUCKET).getPublicUrl(path);
      if (!data.publicUrl) throw new Error(t("upload.errNoUrl"));
      const url = data.publicUrl;

      const { error: updateError } = await supabase
        .from("matches")
        .update({ court_bill_url: url })
        .eq("id", matchId);
      if (updateError) throw new Error(updateError.message);

      removeBillObject(match?.courtBillUrl);
      setMatch((prev) => (prev ? { ...prev, courtBillUrl: url } : prev));
      triggerHaptic("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("upload.errUpload"));
    } finally {
      setBillBusy(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 pb-28 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />

      <PullToRefresh onRefresh={load}>
        <div className="relative mx-auto flex w-full max-w-3xl flex-col gap-6">
          <header className="space-y-3">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.3em] text-lime-400 transition hover:text-lime-300"
            >
              <ChevronLeft size={14} strokeWidth={2} />
              {t("dashboard.eyebrow")}
            </button>

            {match && (
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h1 className="text-[28px] font-semibold leading-tight">
                  {formatMatchHeading(match.date)}
                </h1>
                <div className="flex items-center gap-2">
                  {match.status === "open" ? (
                    isHost ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleRsvpLock()}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                          match.rsvpLocked
                            ? "border-rose-500/40 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25"
                            : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                        }`}
                      >
                        {match.rsvpLocked ? (
                          <Lock size={12} strokeWidth={2} />
                        ) : (
                          <UnlockKeyhole size={12} strokeWidth={2} />
                        )}
                        {match.rsvpLocked
                          ? t("match.statusLocked")
                          : t("match.statusOpen")}
                      </button>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                          match.rsvpLocked
                            ? "border-rose-500/40 bg-rose-500/15 text-rose-300"
                            : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {match.rsvpLocked ? (
                          <Lock size={12} strokeWidth={2} />
                        ) : (
                          <UnlockKeyhole size={12} strokeWidth={2} />
                        )}
                        {match.rsvpLocked
                          ? t("match.statusLocked")
                          : t("match.statusOpen")}
                      </span>
                    )
                  ) : (
                    <span className="rounded-full border border-white/10 bg-slate-800 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                      {t("match.statusClosed")}
                    </span>
                  )}
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
                    >
                      {linkCopied ? (
                        <Check size={12} strokeWidth={2.25} className="text-lime-400" />
                      ) : (
                        <Share2 size={12} strokeWidth={2} />
                      )}
                      {linkCopied ? t("match.linkCopied") : t("match.shareLink")}
                    </button>
                  )}
                  {isHost && (
                    <EditMatchPanel
                      match={match}
                      onSaved={() => {
                        if (userId) void load();
                      }}
                    />
                  )}
                </div>
              </div>
            )}
          </header>

          {loading ? (
            <div className="glass-panel h-40 animate-pulse rounded-2xl" />
          ) : error && !match ? (
            <p className="text-sm text-rose-400">{error}</p>
          ) : match ? (
            <>
              {error && <p className="text-sm text-rose-400">{error}</p>}

              <section className="glass-panel rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                  <p className="inline-flex items-center gap-1.5 whitespace-nowrap text-xl font-semibold leading-tight text-lime-300">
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

                {match.locationUrl && (
                  <div className="mt-4">
                    <MapsPreview url={match.locationUrl} />
                  </div>
                )}
              </section>

              <ParticipantList
                title={t("match.joinList", { count: guestYes.length })}
                guests={guestYes}
                status={match.status}
                feePerPerson={expense?.feePerPerson ?? 0}
                isHost={isHost}
                userId={userId}
                busyId={payBusy}
                onConfirm={handleConfirmGuest}
                onRequestDelete={(g) => setGuestToDelete(g)}
                onOpenAddGuest={() => {
                  setNewGuestName("");
                  setShowAddGuestModal(true);
                }}
                emptyLabel={t("match.nobody")}
              />

              {match.status === "open" &&
                (match.courtBillUrl ? (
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
                        sizes="(max-width: 768px) 100vw, 768px"
                        style={{ objectFit: "contain" }}
                      />
                    </button>
                  </section>
                ) : isHost ? (
                  <button
                    type="button"
                    disabled={billBusy}
                    onClick={triggerPickBill}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 py-4 text-sm font-semibold text-slate-400 transition hover:border-lime-500/40 hover:text-lime-300 active:scale-[0.99] disabled:opacity-60"
                  >
                    <ImagePlus size={16} strokeWidth={1.75} />
                    {billBusy ? t("upload.uploading") : t("match.uploadCourtBill")}
                  </button>
                ) : null)}

              {expense && (
                <section className="glass-panel space-y-4 rounded-2xl p-5">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <ReceiptText
                        size={18}
                        strokeWidth={1.75}
                        className="text-lime-400"
                      />
                      <h2 className="text-base font-semibold">
                        {t("match.expenses")}
                      </h2>
                    </div>
                    <dl className="grid grid-cols-2 gap-y-1 text-sm text-slate-300">
                      <dt>{t("match.courtFee")}</dt>
                      <dd className="text-right">{formatVnd(expense.courtFee)}</dd>
                      <dt>{t("match.shuttleFee")}</dt>
                      <dd className="text-right">
                        {formatVnd(expense.shuttleFee)}
                      </dd>
                      <dt className="mt-1 border-t border-white/10 pt-2 font-semibold text-slate-200">
                        {t("match.total")}
                      </dt>
                      <dd className="mt-1 border-t border-white/10 pt-2 text-right font-semibold text-slate-100">
                        {formatVnd(expense.totalAmount)}
                      </dd>
                    </dl>
                  </div>

                  <p className="rounded-xl bg-lime-500/10 px-3 py-2 text-center text-sm font-semibold text-lime-200">
                    {t("match.perPerson", {
                      amount: formatVnd(expense.feePerPerson),
                    })}
                  </p>

                  {isHost && match.status === "closed" && (
                    <button
                      type="button"
                      onClick={() => void handleToggleEditFee()}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/60 py-2 text-xs font-semibold text-slate-300 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-95"
                    >
                      <ReceiptText size={14} />
                      {isEditingFee
                        ? t("match.cancelEditCosts")
                        : t("match.editCosts")}
                    </button>
                  )}
                </section>
              )}

              {isHost && (match.status === "open" || isEditingFee) && (
                <section className="glass-panel rounded-2xl border-lime-500/20 bg-lime-500/5 p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <ReceiptText
                      size={18}
                      strokeWidth={1.75}
                      className="text-lime-400"
                    />
                    <h2 className="text-base font-semibold">
                      {match.status === "open"
                        ? t("match.settleTitle")
                        : t("match.updateTitle")}
                    </h2>
                  </div>
                  <form onSubmit={handleSettle} className="space-y-3">
                    <FeeInput
                      label={t("match.courtFeeLabel")}
                      value={courtFee}
                      onChange={setCourtFee}
                      placeholder="400"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <FeeInput
                        label={t("ledger.tubePrice")}
                        value={tubePrice}
                        onChange={setTubePrice}
                        placeholder="240"
                      />
                      <FeeInput
                        label={t("ledger.shuttleCount")}
                        value={shuttleCount}
                        onChange={setShuttleCount}
                        placeholder="6"
                        suffix={t("ledger.shuttleUnit")}
                        showPreview={false}
                      />
                    </div>
                    <p className="ml-1 text-[11px] text-slate-400">
                      = {t("match.shuttleFee")}:{" "}
                      {formatVnd(shuttleFeeCalculated)}
                    </p>
                    <div className="space-y-2 rounded-xl border border-white/10 bg-slate-900/60 p-3.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">{t("match.total")}</span>
                        <span className="font-semibold text-slate-100">
                          {formatVnd(totalCost)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-white/10 pt-2">
                        <span className="text-xs font-medium uppercase tracking-wider text-lime-400">
                          {t("ledger.perPerson")} (
                          {t("ledger.peopleCount", { count: attendeeCount })})
                        </span>
                        <span className="text-xl font-bold text-lime-300">
                          {formatVnd(feePerPersonPreview)}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400">
                      {t("match.splitNote", { count: attendeeCount })}
                    </p>
                    {settleMsg && (
                      <p className="text-xs text-lime-300">{settleMsg}</p>
                    )}
                    <button
                      className="w-full rounded-xl bg-lime-500 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(163,230,53,0.4)] transition hover:scale-[1.01] active:scale-[0.98] disabled:opacity-60 disabled:hover:scale-100"
                      disabled={settleBusy}
                    >
                      {settleBusy
                        ? t("match.saving")
                        : match.status === "open"
                          ? t("match.settleAndSplit")
                          : t("match.updateCosts")}
                    </button>
                  </form>
                </section>
              )}
            </>
          ) : null}
        </div>
      </PullToRefresh>

      {guestToDelete && (
        <RemoveGuestModal
          guest={guestToDelete}
          isSelf={guestToDelete.guestId === userId}
          deleting={deleting}
          onConfirm={() => void handleRemoveGuest()}
          onCancel={() => setGuestToDelete(null)}
        />
      )}

      {showAddGuestModal && (
        <AddGuestModal
          name={newGuestName}
          onNameChange={setNewGuestName}
          busy={addingGuest}
          onSubmit={handleAddGuest}
          onCancel={() => setShowAddGuestModal(false)}
        />
      )}

      <input
        ref={billFileRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => void handleBillFile(event)}
      />

      {showBillLightbox && match?.courtBillUrl && match.status === "open" && (
        <BillLightbox
          url={match.courtBillUrl}
          onClose={() => setShowBillLightbox(false)}
        />
      )}

      <BottomNav />
    </main>
  );
}
