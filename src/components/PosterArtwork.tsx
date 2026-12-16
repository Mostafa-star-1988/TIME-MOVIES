import type { CSSProperties } from 'react';
import type { MediaTitle } from '../types/media';

interface PosterArtworkProps {
  item: MediaTitle;
  variant?: 'poster' | 'backdrop';
  className?: string;
  priority?: boolean;
}

const MOTIF_LABEL: Record<MediaTitle['posterMotif'], string> = {
  orbit: 'ORBITAL STUDIES',
  horizon: 'BEYOND THE HORIZON',
  aperture: 'A NEW PERSPECTIVE',
  monolith: 'THE UNKNOWN',
  prism: 'SPECTRUM',
  grid: 'FUTURE / FORM',
};

function PosterGraphic({ item }: { item: MediaTitle }) {
  const common = {
    fill: 'none',
    stroke: item.accentHex,
    strokeOpacity: 0.72,
    strokeWidth: 1.15,
  };

  switch (item.posterMotif) {
    case 'orbit':
      return (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="150" cy="188" r="112" {...common} />
          <circle cx="150" cy="188" r="78" {...common} strokeDasharray="3 7" />
          <circle cx="150" cy="188" r="34" fill={item.accentHex} fillOpacity=".16" stroke={item.accentHex} />
          <ellipse cx="150" cy="188" rx="132" ry="48" transform="rotate(-34 150 188)" {...common} />
          <circle cx="242" cy="105" r="7" fill={item.accentHex} />
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M0 258 58 210 108 238 174 154 224 205 300 132V400H0Z" fill={item.accentHex} fillOpacity=".16" />
          <path d="M0 284 76 232 132 266 205 190 300 248" {...common} />
          <circle cx="220" cy="112" r="27" fill={item.accentHex} fillOpacity=".18" stroke={item.accentHex} />
          <path d="M0 310H300M0 328H300M0 346H300" stroke="white" strokeOpacity=".12" />
        </svg>
      );
    case 'aperture':
      return (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <circle cx="150" cy="190" r="104" {...common} />
          <circle cx="150" cy="190" r="78" {...common} strokeDasharray="2 6" />
          <path d="m150 86 58 104-58 104-58-104Z" fill={item.accentHex} fillOpacity=".13" stroke={item.accentHex} />
          <circle cx="150" cy="190" r="19" fill={item.accentHex} fillOpacity=".45" />
        </svg>
      );
    case 'monolith':
      return (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M104 76h92v230h-92z" fill={item.accentHex} fillOpacity=".1" stroke={item.accentHex} />
          <path d="M120 92h60v198h-60z" {...common} />
          <path d="M36 306h228M58 322h184M82 338h136" stroke="white" strokeOpacity=".16" />
          <circle cx="150" cy="178" r="13" fill={item.accentHex} fillOpacity=".5" />
        </svg>
      );
    case 'prism':
    case 'grid':
    default:
      return (
        <svg viewBox="0 0 300 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M0 92H300M0 154H300M0 216H300M0 278H300M0 340H300M60 0V400M120 0V400M180 0V400M240 0V400" stroke="white" strokeOpacity=".1" />
          <path d="m150 88 82 142H68Z" fill={item.accentHex} fillOpacity=".14" stroke={item.accentHex} strokeOpacity=".8" />
          <path d="m150 126 56 97H94Z" fill="none" stroke="white" strokeOpacity=".35" />
        </svg>
      );
  }
}

export function PosterArtwork({ item, variant = 'poster', className = '' }: PosterArtworkProps) {
  const isBackdrop = variant === 'backdrop';
  const style = {
    '--poster-accent': item.accentHex,
    backgroundImage: `radial-gradient(ellipse at 72% 26%, ${item.accentHex}55 0%, transparent 48%), linear-gradient(145deg, #20202a 0%, #101015 52%, #07070a 100%)`,
  } as CSSProperties;

  return (
    <div
      role="img"
      aria-label={`${item.title} — ${item.releaseYear} poster artwork`}
      className={`relative isolate h-full w-full overflow-hidden bg-[#101015] ${className}`}
      style={style}
    >
      <div className={`absolute inset-0 ${isBackdrop ? 'opacity-55' : 'opacity-90'}`}>
        <PosterGraphic item={item} />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-black/10" />
      <div className={`absolute inset-0 flex flex-col justify-between ${isBackdrop ? 'p-6 sm:p-9' : 'p-4 sm:p-5'}`}>
        <div className="relative z-10 flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-semibold tracking-[0.2em] text-white/65">
          <span className="truncate">{item.studio}</span>
          <span className="shrink-0 font-mono">{item.releaseYear}</span>
        </div>
        <div className="relative z-10 max-w-[92%] space-y-2">
          <div className="flex items-center gap-2">
            <span className="h-px w-6" style={{ backgroundColor: item.accentHex }} />
            <span className="text-[8px] sm:text-[9px] font-bold tracking-[0.22em]" style={{ color: item.accentHex }}>
              {MOTIF_LABEL[item.posterMotif]}
            </span>
          </div>
          <h3 className={`font-display font-black leading-[0.98] tracking-tight text-white text-balance ${isBackdrop ? 'text-3xl sm:text-5xl' : 'text-lg sm:text-2xl'}`}>
            {item.title}
          </h3>
          <p className={`text-[9px] sm:text-xs leading-relaxed text-white/60 ${isBackdrop ? 'max-w-lg' : 'line-clamp-2'}`}>
            {item.tagline}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {item.genres.slice(0, 2).map((genre) => (
              <span key={genre} className="rounded-full border border-white/20 bg-black/25 px-2 py-1 text-[8px] sm:text-[9px] text-white/75">
                {genre}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-2 border border-white/10" />
      <div className="pointer-events-none absolute bottom-0 left-0 h-1 w-full" style={{ backgroundColor: item.accentHex }} />
    </div>
  );
}
