"use client";

import { useState } from "react";
import { Download, Link2, Smartphone } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useI18n } from "@/lib/i18n";
import SyncBindModal from "./SyncBindModal";

export default function BankSyncSection({
  userId,
  profileName,
}: {
  userId: string;
  profileName: string;
}) {
  const { t } = useI18n();

  const [syncOpen, setSyncOpen] = useState(false);
  const [syncConfig, setSyncConfig] = useState<{
    webhookUrl: string;
    webhookSecret: string;
  } | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [syncCopied, setSyncCopied] = useState(false);

  const bindLink = syncConfig
    ? `bsche://bind?url=${encodeURIComponent(
        syncConfig.webhookUrl
      )}&secret=${encodeURIComponent(
        syncConfig.webhookSecret
      )}&hostId=${encodeURIComponent(userId)}&hostName=${encodeURIComponent(
        profileName
      )}`
    : "";
  const bindQrSrc = bindLink
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(
        bindLink
      )}`
    : null;

  const openSyncModal = async () => {
    setSyncOpen(true);
    setSyncError("");
    if (syncConfig) return;
    setSyncLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch("/api/bank-sync/config", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error(t("profile.syncError"));
      const data = (await res.json()) as {
        webhookUrl: string;
        webhookSecret: string;
      };
      setSyncConfig(data);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : t("profile.syncError"));
    } finally {
      setSyncLoading(false);
    }
  };

  const copyBindLink = async () => {
    if (!bindLink) return;
    try {
      await navigator.clipboard.writeText(bindLink);
      setSyncCopied(true);
      window.setTimeout(() => setSyncCopied(false), 1500);
    } catch {
      /* clipboard unavailable — ignore */
    }
  };

  return (
    <>
      <section className="glass-panel relative z-10 rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2">
          <Smartphone
            size={18}
            strokeWidth={1.75}
            className="text-lime-400"
          />
          <h2 className="text-base font-semibold">
            {t("profile.syncTitle")}
          </h2>
        </div>
        <p className="mb-4 text-xs text-slate-400">
          {t("profile.syncHint")}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <a
            href="/downloads/bsche-sync.apk"
            download
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-lime-500/50 hover:text-lime-300 active:scale-[0.99]"
          >
            <Download size={15} strokeWidth={2} />
            {t("profile.syncDownloadApk")}
          </a>
          <button
            type="button"
            onClick={() => void openSyncModal()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-lime-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.02] active:scale-95"
          >
            <Link2 size={15} strokeWidth={2} />
            {t("profile.syncLinkApp")}
          </button>
        </div>
      </section>

      {syncOpen && (
        <SyncBindModal
          loading={syncLoading}
          error={syncError}
          bindLink={bindLink}
          bindQrSrc={bindQrSrc}
          copied={syncCopied}
          onClose={() => setSyncOpen(false)}
          onCopy={() => void copyBindLink()}
        />
      )}
    </>
  );
}
