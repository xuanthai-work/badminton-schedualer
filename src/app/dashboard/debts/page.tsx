"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ReceiptText } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import { triggerHaptic } from "@/lib/haptics";
import { useConfirm } from "@/components/ConfirmProvider";
import EmptyState from "@/components/EmptyState";
import BottomNav from "@/components/BottomNav";
import PullToRefresh from "@/components/PullToRefresh";
import RemoveGuestModal from "@/components/RemoveGuestModal";
import LedgerMatchCard from "./LedgerMatchCard";
import useLedger, { type LedgerMatch, type Payer } from "./useLedger";

export default function LedgerPage() {
  return (
    <Suspense fallback={<LedgerFallback />}>
      <LedgerContent />
    </Suspense>
  );
}

function LedgerFallback() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 pb-28 text-slate-50">
      <div className="relative mx-auto w-full max-w-2xl">
        <div className="glass-panel h-40 animate-pulse rounded-2xl" />
      </div>
    </main>
  );
}

function LedgerContent() {
  const searchParams = useSearchParams();
  const { t } = useI18n();
  const confirm = useConfirm();

  const { userId, loading, error, setError, matches, setMatches, load } =
    useLedger();

  // Deep link from the match page after settling: that match starts expanded.
  const [expanded, setExpanded] = useState<string | null>(
    () => searchParams?.get("matchId") ?? null
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [payerToRemove, setPayerToRemove] = useState<
    { match: LedgerMatch; payer: Payer } | null
  >(null);
  const [removing, setRemoving] = useState(false);

  const confirmPayer = async (
    match: LedgerMatch,
    payer: Payer,
    targetConfirmed: boolean
  ) => {
    triggerHaptic("light");
    setBusy(payer.key);
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("confirm_guest_payment", {
        p_match_id: match.matchId,
        p_guest_id: payer.id,
        p_confirmed: targetConfirmed,
      });
      if (rpcError) throw new Error(rpcError.message);
      if (userId) await load(userId);
      triggerHaptic("success");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("ledger.actionError"));
      triggerHaptic("warning");
    } finally {
      setBusy(null);
    }
  };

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
    setDeletingId(matchId);
    setError("");
    try {
      const { error: deleteError } = await supabase
        .from("matches")
        .delete()
        .eq("id", matchId);
      if (deleteError) throw new Error(deleteError.message);
      setMatches((prev) => prev.filter((m) => m.matchId !== matchId));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("matches.errDelete"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleRemoveGuest = async () => {
    if (!payerToRemove) return;
    const { match, payer } = payerToRemove;
    setRemoving(true);
    setError("");
    try {
      const { error: rpcError } = await supabase.rpc("host_remove_guest", {
        p_match_id: match.matchId,
        p_guest_id: payer.id,
      });
      if (rpcError) throw new Error(rpcError.message);
      setPayerToRemove(null);
      if (userId) await load(userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("match.errRemoveGuest"));
    } finally {
      setRemoving(false);
    }
  };

  const visible = matches;

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 px-6 py-10 pb-28 text-slate-50">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 right-[-120px] h-80 w-80 rounded-full bg-lime-500/[0.07] blur-3xl"
      />

      <PullToRefresh
        onRefresh={() => (userId ? load(userId) : Promise.resolve())}
      >
        <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-6">
          <header className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-[28px] font-semibold leading-tight">
                {t("ledger.title")}
              </h1>
              <p className="text-xs text-slate-400">{t("ledger.subtitle")}</p>
            </div>
          </header>

          {error && <p className="text-sm text-rose-400">{error}</p>}

          {loading ? (
            <div className="glass-panel h-40 animate-pulse rounded-2xl" />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              message={`${t("ledger.emptyTitle")} — ${t("ledger.emptyDesc")}`}
            />
          ) : (
            <ul className="space-y-3">
              {visible.map((match) => (
                <LedgerMatchCard
                  key={match.matchId}
                  match={match}
                  userId={userId}
                  open={expanded === match.matchId}
                  onToggle={() =>
                    setExpanded(
                      expanded === match.matchId ? null : match.matchId
                    )
                  }
                  copied={copiedId === match.matchId}
                  onCopyLink={() => void handleCopyLink(match.matchId)}
                  deleting={deletingId === match.matchId}
                  onDelete={() => void handleDelete(match.matchId)}
                  busyKey={busy}
                  onConfirmPayer={(payer, confirmed) =>
                    void confirmPayer(match, payer, confirmed)
                  }
                  onRequestRemove={(payer) =>
                    setPayerToRemove({ match, payer })
                  }
                  onSaved={() => {
                    if (userId) void load(userId);
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </PullToRefresh>

      {payerToRemove && (
        <RemoveGuestModal
          guest={payerToRemove.payer}
          isSelf={payerToRemove.payer.id === userId}
          deleting={removing}
          onConfirm={() => void handleRemoveGuest()}
          onCancel={() => setPayerToRemove(null)}
        />
      )}

      <BottomNav />
    </main>
  );
}
