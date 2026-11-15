"use client";

import { ExternalLink } from "lucide-react";
import { useI18n } from "@/lib/i18n";

// Nút mở link Google Maps của trận. Không nhúng bản đồ: link rút gọn của
// Google không có tọa độ nên không dựng được bản xem trước đáng tin (TASK-83).
export default function MapsLinkButton({ url }: { url: string }) {
  const { t } = useI18n();

  // Chỉ http(s) — chặn javascript:/data: XSS.
  if (!/^https?:\/\//i.test(url)) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-lime-500/30 bg-lime-500/10 px-3 py-2.5 text-sm font-semibold text-lime-300 transition hover:bg-lime-500/20"
    >
      <ExternalLink size={14} strokeWidth={2} />
      {t("match.openMaps")}
    </a>
  );
}
