import { Check, Play, Plus, X } from 'lucide-react';
import type { MediaTitle, WatchProgressRecord } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface MediaCardProps {
  item: MediaTitle;
  onSelect: (item: MediaTitle) => void;
  onPlay: (item: MediaTitle) => void;
  onToggleWatchlist: (item: MediaTitle) => void;
  isSaved: boolean;
  progress?: WatchProgressRecord;
  variant?: 'poster' | 'continue';
  onRemoveProgress?: (titleId: string) => void;
}

function formatRemaining(progress: WatchProgressRecord): string {
  const remaining = Math.max(0, Math.round(progress.durationSeconds - progress.progressSeconds));
  if (remaining < 60) {
    return `${remaining}s left`;
  }
  const mins = Math.ceil(remaining / 60);
  return `${mins}m left`;
}

export function MediaCard({
  item,
  onSelect,
  onPlay,
  onToggleWatchlist,
  isSaved,
  progress,
  variant = 'poster',
  onRemoveProgress,
}: MediaCardProps) {
  if (variant === 'continue' && progress) {
    const pct =
      progress.durationSeconds > 0
        ? Math.min(100, Math.max(4, Math.round((progress.progressSeconds / progress.durationSeconds) * 100)))
        : 10;

    const activeEp = item.episodes?.find((e) => e.id === progress.episodeId);

    return (
      <article className="group relative flex flex-col bg-[#131316] border border-white/[0.08] rounded-xl overflow-hidden transition-colors hover:border-white/20">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onPlay(item)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onPlay(item);
            }
          }}
          className="relative aspect-video w-full overflow-hidden cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          <div className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.03]">
            <PosterArtwork item={item} variant="backdrop" />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
          />

          <div className="absolute inset-0 flex items-center justify-center opacity-90 group-hover:opacity-100 transition-opacity">
            <span className="w-11 h-11 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105">
              <Play className="w-5 h-5 fill-current ml-0.5" />
            </span>
          </div>

          {onRemoveProgress && (
            <button
              type="button"
              aria-label={`Remove ${item.title} from Continue Watching`}
              onClick={(e) => {
                e.stopPropagation();
                onRemoveProgress(item.id);
              }}
              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/70 hover:bg-black text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Progress track */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div
              className="h-full bg-amber-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="p-3.5 flex items-start justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelect(item)}
            className="text-left min-w-0 flex-1 cursor-pointer"
          >
            <h3 className="font-display text-sm sm:text-base font-semibold text-white truncate group-hover:text-amber-400 transition-colors">
              {item.title}
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400 truncate tabular-nums">
              {activeEp ? `Ep ${activeEp.number} · ${activeEp.title}` : item.genres[0]}
              <span aria-hidden="true"> · </span>
              {formatRemaining(progress)}
            </p>
          </button>
        </div>
      </article>
    );
  }

  const pct =
    progress && !progress.completed && progress.durationSeconds > 0
      ? Math.min(100, Math.round((progress.progressSeconds / progress.durationSeconds) * 100))
      : 0;

  return (
    <article className="group flex flex-col">
      <div className="relative aspect-[3/4] w-full rounded-xl overflow-hidden bg-[#131316] border border-white/[0.08] transition-colors group-hover:border-white/25">
        <button
          type="button"
          onClick={() => onSelect(item)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500"
        >
          <div className="w-full h-full transition-transform duration-200 ease-out group-hover:scale-[1.03]">
            <PosterArtwork item={item} variant="poster" />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-60 group-hover:opacity-85 transition-opacity"
          />
        </button>

        {/* Quick Play & Watchlist hover/touch controls */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(item)}
            aria-label={`Play ${item.title}`}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </button>

          <button
            type="button"
            onClick={() => onToggleWatchlist(item)}
            aria-label={
              isSaved
                ? `Remove ${item.title} from Watchlist`
                : `Add ${item.title} to Watchlist`
            }
            aria-pressed={isSaved}
            className="min-h-[38px] min-w-[38px] rounded-lg bg-black/75 hover:bg-black border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isSaved ? (
              <Check className="w-4 h-4 text-amber-400" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
          </button>
        </div>

        {pct > 2 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div className="h-full bg-amber-500" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onSelect(item)}
        className="mt-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded-sm"
      >
        <h3 className="font-display text-sm sm:text-base font-semibold text-zinc-100 group-hover:text-amber-400 transition-colors truncate">
          {item.title}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400 truncate tabular-nums">
          {item.releaseYear}
          <span aria-hidden="true"> · </span>
          {item.genres[0]}
          <span aria-hidden="true"> · </span>
          {item.durationLabel}
        </p>
      </button>
    </article>
  );
}
