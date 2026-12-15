import { useState } from 'react';
import type { MediaTitle } from '../types/media';

interface PosterArtworkProps {
  item: MediaTitle;
  variant?: 'poster' | 'backdrop';
  className?: string;
  priority?: boolean;
}

function MotifGraphics({
  motif,
  accentHex,
}: {
  motif: MediaTitle['posterMotif'];
  accentHex: string;
}) {
  switch (motif) {
    case 'orbit':
      return (
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-55"
          aria-hidden="true"
        >
          <circle
            cx="150"
            cy="185"
            r="96"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.25"
            strokeOpacity="0.5"
          />
          <circle
            cx="150"
            cy="185"
            r="62"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.75"
            strokeOpacity="0.25"
            strokeDasharray="4 6"
          />
          <circle cx="150" cy="185" r="24" fill={accentHex} fillOpacity="0.22" />
          <line
            x1="36"
            y1="185"
            x2="264"
            y2="185"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.16"
          />
        </svg>
      );
    case 'horizon':
      return (
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-55"
          aria-hidden="true"
        >
          <path
            d="M0 245 L72 178 L128 216 L205 142 L300 232 L300 400 L0 400 Z"
            fill={accentHex}
            fillOpacity="0.14"
          />
          <path
            d="M0 265 L95 210 L165 245 L245 188 L300 235"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.2"
            strokeOpacity="0.55"
          />
          <circle cx="220" cy="108" r="22" fill={accentHex} fillOpacity="0.24" />
        </svg>
      );
    case 'aperture':
      return (
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-55"
          aria-hidden="true"
        >
          <rect
            x="48"
            y="84"
            width="204"
            height="196"
            rx="102"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.2"
            strokeOpacity="0.45"
          />
          <polygon
            points="150,118 206,214 94,214"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeOpacity="0.3"
          />
          <circle cx="150" cy="182" r="18" fill={accentHex} fillOpacity="0.28" />
        </svg>
      );
    case 'monolith':
      return (
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-60"
          aria-hidden="true"
        >
          <rect
            x="108"
            y="64"
            width="84"
            height="220"
            fill="none"
            stroke={accentHex}
            strokeWidth="1.25"
            strokeOpacity="0.45"
          />
          <rect
            x="124"
            y="80"
            width="52"
            height="188"
            fill={accentHex}
            fillOpacity="0.12"
          />
          <line
            x1="28"
            y1="284"
            x2="272"
            y2="284"
            stroke="#ffffff"
            strokeWidth="0.75"
            strokeOpacity="0.22"
          />
        </svg>
      );
    case 'prism':
    case 'grid':
    default:
      return (
        <svg
          viewBox="0 0 300 400"
          className="absolute inset-0 w-full h-full opacity-50"
          aria-hidden="true"
        >
          <line
            x1="0"
            y1="140"
            x2="300"
            y2="140"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.14"
          />
          <line
            x1="0"
            y1="220"
            x2="300"
            y2="220"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.14"
          />
          <line
            x1="100"
            y1="0"
            x2="100"
            y2="400"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.1"
          />
          <line
            x1="200"
            y1="0"
            x2="200"
            y2="400"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity="0.1"
          />
          <polygon
            points="150,95 224,230 76,230"
            fill={accentHex}
            fillOpacity="0.16"
            stroke={accentHex}
            strokeWidth="1.2"
            strokeOpacity="0.5"
          />
        </svg>
      );
  }
}

export function PosterArtwork({
  item,
  variant = 'poster',
  className = '',
  priority = false,
}: PosterArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = variant === 'backdrop' ? item.backdropUrl || item.posterUrl : item.posterUrl;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={`${item.title} cinema still`}
        referrerPolicy="no-referrer"
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-between p-5 bg-[#121217] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 75% 22%, ${item.accentHex}28 0%, rgba(18,18,23,0.96) 62%, #09090B 100%)`,
      }}
    >
      <MotifGraphics motif={item.posterMotif} accentHex={item.accentHex} />

      <div className="relative z-10 flex items-center justify-between text-[11px] text-zinc-400 font-medium tracking-wide">
        <span className="truncate">{item.studio}</span>
        <span className="font-mono-time">{item.releaseYear}</span>
      </div>

      <div className="relative z-10 space-y-1.5 pt-8">
        <p className="text-[11px] text-zinc-400">
          {item.genres.slice(0, 2).join(' · ')}
        </p>
        <h3 className="font-display text-lg sm:text-xl font-semibold text-white leading-tight text-balance">
          {item.title}
        </h3>
        <p className="text-xs text-zinc-400 truncate">
          Directed by {item.director}
        </p>
      </div>
    </div>
  );
}
