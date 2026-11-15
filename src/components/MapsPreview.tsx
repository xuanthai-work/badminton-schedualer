"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ExternalLink, MapPin } from "lucide-react";
import { useI18n } from "@/lib/i18n";

type Props = {
  url: string;
};

type Preview = {
  embedUrl?: string | null;
  image: string | null;
  lat: number | null;
  lng: number | null;
};

const TILE_SIZE = 256;
const ZOOM = 16;
const COLS = 5; // ngang: đủ phủ khung rộng tới ~576px quanh điểm
const ROWS = 3; // dọc: đủ phủ khung h-28 quanh điểm

// Web-mercator: tọa độ ô (có phần thập phân) của một điểm ở mức zoom z.
function tileCoords(lat: number, lng: number, z: number) {
  const n = 2 ** z;
  const x = ((lng + 180) / 360) * n;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * n;
  return { x, y, n };
}

// Map block for a match's Google Maps link. Prefers OpenStreetMap tiles
// at parsed coordinates, falls back to Google's embed iframe, Google's
// og:image static map, and finally to a plain link pill. The whole block opens the Google link.
export default function MapsPreview({ url }: Props) {
  const { t } = useI18n();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [tilesFailed, setTilesFailed] = useState(false);
  // The image URL that failed to load — tracked by URL so it resets itself
  // whenever the preview (and thus the URL) changes, with no extra effect.
  const [imgErrorUrl, setImgErrorUrl] = useState<string | null>(null);

  // Only http(s) links are rendered — blocks javascript:/data: XSS vectors.
  const isSafeUrl = /^https?:\/\//i.test(url);

  const imgError = preview?.image != null && imgErrorUrl === preview.image;

  useEffect(() => {
    if (!isSafeUrl) return;
    let active = true;
    const run = async () => {
      try {
        const res = await fetch(
          `/api/link-preview?url=${encodeURIComponent(url)}`
        );
        const data = (await res.json().catch(() => null)) as Preview | null;
        if (active) setPreview(data);
      } catch {
        if (active) setPreview(null);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [url, isSafeUrl]);

  if (!isSafeUrl) return null;

  const openTag = (
    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-lime-300 backdrop-blur-sm">
      <ExternalLink size={11} strokeWidth={2} />
      {t("match.openMaps")}
    </span>
  );

  if (preview?.lat != null && preview?.lng != null && !tilesFailed) {
    const { lat, lng } = preview;
    const { x, y, n } = tileCoords(lat, lng, ZOOM);
    const baseX = Math.floor(x) - Math.floor(COLS / 2);
    const baseY = Math.floor(y) - Math.floor(ROWS / 2);
    // Vị trí điểm (px) bên trong lưới ô.
    const px = (x - baseX) * TILE_SIZE;
    const py = (y - baseY) * TILE_SIZE;
    const tiles: { key: string; src: string; col: number; row: number }[] = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const tx = (((baseX + col) % n) + n) % n; // quấn vòng kinh độ
        const ty = baseY + row;
        if (ty < 0 || ty >= n) continue;
        tiles.push({
          key: `${tx}-${ty}`,
          src: `https://tile.openstreetmap.org/${ZOOM}/${tx}/${ty}.png`,
          col,
          row,
        });
      }
    }

    return (
      <div className="relative h-28 w-full overflow-hidden rounded-xl border border-white/10 bg-slate-200 transition hover:border-lime-500/40">
        <div
          aria-hidden
          className="pointer-events-none absolute"
          style={{
            width: COLS * TILE_SIZE,
            height: ROWS * TILE_SIZE,
            left: `calc(50% - ${px}px)`,
            top: `calc(50% - ${py}px)`,
          }}
        >
          {tiles.map((tile) => (
            <Image
              key={tile.key}
              src={tile.src}
              alt=""
              width={TILE_SIZE}
              height={TILE_SIZE}
              unoptimized
              draggable={false}
              onError={() => setTilesFailed(true)}
              className="absolute max-w-none"
              style={{ left: tile.col * TILE_SIZE, top: tile.row * TILE_SIZE }}
            />
          ))}
        </div>
        <MapPin
          size={30}
          strokeWidth={2.25}
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-rose-500 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
        />
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("match.openMaps")}
          className="absolute inset-0"
        />
        {openTag}
        <span className="pointer-events-none absolute bottom-1 left-1.5 rounded bg-white/75 px-1 text-[9px] text-slate-600">
          © OpenStreetMap
        </span>
      </div>
    );
  }

  if (preview?.embedUrl) {
    return (
      <div className="relative h-28 w-full overflow-hidden rounded-xl border border-white/10 transition hover:border-lime-500/40">
        <iframe
          src={preview.embedUrl}
          className="pointer-events-none -mt-10 h-[calc(100%+40px)] w-full border-0"
          loading="lazy"
          title="Google Maps"
        />
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t("match.openMaps")}
          className="absolute inset-0"
        />
        {openTag}
      </div>
    );
  }

  if (preview?.image && !imgError) {
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="relative block h-28 w-full overflow-hidden rounded-xl border border-white/10 transition hover:border-lime-500/40"
      >
        <Image
          src={preview.image}
          alt=""
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 640px"
          style={{ objectFit: "cover" }}
          onError={() => setImgErrorUrl(preview.image)}
        />
        {openTag}
      </a>
    );
  }

  // Loading or no usable preview: full-width link row.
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
