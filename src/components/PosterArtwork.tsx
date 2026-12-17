import type { CSSProperties } from 'react';
import { Film } from 'lucide-react';
import type { MediaTitle } from '../types/media';

// Resolve bundled poster files through Vite and leave remote, licensed artwork untouched.
const posterAssets = import.meta.glob('../assets/images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function resolvePosterUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const filename = path.split('/').pop();
  if (!filename) return undefined;
  return Object.entries(posterAssets).find(([assetPath]) => assetPath.endsWith('/' + filename))?.[1];
}

interface PosterArtworkProps {
  item: MediaTitle;
  variant?: 'poster' | 'backdrop';
  className?: string;
  priority?: boolean;
}

export function PosterArtwork({
  item,
  variant = 'poster',
  className = '',
  priority = false,
}: PosterArtworkProps) {
  const isBackdrop = variant === 'backdrop';
  const posterUrl = resolvePosterUrl(item.posterUrl) ?? resolvePosterUrl(item.backdropUrl);
  const style = {
    '--poster-accent': item.accentHex,
    background: 'linear-gradient(145deg, #24232a 0%, #111116 70%, #09090b 100%)',
  } as CSSProperties;

  return (
    <div
      role="img"
      aria-label={`${item.title} — ${posterUrl ? 'official artwork' : 'poster image unavailable'}`}
      className={`relative isolate h-full w-full overflow-hidden ${className}`}
      style={style}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center">
        <Film className="h-8 w-8 text-white/25" aria-hidden="true" />
        <span className="max-w-full text-sm font-semibold leading-snug text-white/70 line-clamp-3">
          {item.title}
        </span>
        <span className="text-[10px] uppercase tracking-[0.18em] text-white/35">
          Poster unavailable
        </span>
      </div>
      {posterUrl && (
        <img
          src={posterUrl}
          alt={`Official artwork for ${item.title}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={(event) => {
            event.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 z-10 h-full w-full object-cover"
        />
      )}
      {isBackdrop && <div className="absolute inset-0 z-20 bg-gradient-to-r from-black/50 via-transparent to-transparent" />}
    </div>
  );
}
