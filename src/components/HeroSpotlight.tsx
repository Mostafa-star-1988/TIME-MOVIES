import { Check, Info, Play, Plus } from 'lucide-react';
import type { MediaTitle, WatchProgressRecord } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface HeroSpotlightProps {
  featuredItems: MediaTitle[];
  activeIndex: number;
  onSelectIndex: (index: number) => void;
  onPlay: (item: MediaTitle) => void;
  onShowDetails: (item: MediaTitle) => void;
  onToggleWatchlist: (item: MediaTitle) => void;
  isInWatchlist: (titleId: string) => boolean;
  getProgress: (titleId: string) => WatchProgressRecord | undefined;
}

function formatShortTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function HeroSpotlight({
  featuredItems,
  activeIndex,
  onSelectIndex,
  onPlay,
  onShowDetails,
  onToggleWatchlist,
  isInWatchlist,
  getProgress,
}: HeroSpotlightProps) {
  const item = featuredItems[activeIndex] || featuredItems[0];
  if (!item) return null;

  const saved = isInWatchlist(item.id);
  const progress = getProgress(item.id);
  const hasResume =
    progress && !progress.completed && progress.progressSeconds >= 2;

  return (
    <section
      aria-label="Featured Title"
      className="relative w-full min-h-[460px] sm:min-h-[520px] lg:min-h-[580px] flex items-end overflow-hidden border-b border-white/[0.06]"
    >
      {/* Full-bleed cinema backdrop */}
      <div className="absolute inset-0">
        <PosterArtwork item={item} variant="backdrop" priority />
        {/* Measured scrims for guaranteed >4.5:1 text contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/65 to-[#09090B]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#09090B]/95 via-[#09090B]/60 to-transparent"
        />
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 pb-10 sm:pb-12 lg:pb-14">
        <div className="max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-300 font-medium">
            <span className="text-amber-400">Featured Selection</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span className="tabular-nums">{item.releaseYear}</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>{item.genres.slice(0, 2).join(' / ')}</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span className="tabular-nums">{item.durationLabel}</span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span>{item.license}</span>
          </div>

          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white text-balance leading-[1.05]">
            {item.title}
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl line-clamp-3">
            {item.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onPlay(item)}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <Play className="w-4 h-4 fill-current" />
              {hasResume
                ? `Resume ${formatShortTime(progress.progressSeconds)}`
                : 'Watch Now'}
            </button>

            <button
              type="button"
              onClick={() => onShowDetails(item)}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-white font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Info className="w-4 h-4" />
              Details
            </button>

            <button
              type="button"
              onClick={() => onToggleWatchlist(item)}
              aria-pressed={saved}
              className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#131316]/90 hover:bg-[#1C1C21] border border-white/10 text-zinc-100 font-medium text-sm inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4 text-amber-400" />
                  In Watchlist
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Watchlist
                </>
              )}
            </button>
          </div>
        </div>

        {/* Spotlight switcher */}
        {featuredItems.length > 1 && (
          <div className="mt-8 flex items-center gap-3" role="tablist" aria-label="Featured titles">
            {featuredItems.map((featured, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={featured.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectIndex(idx)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white/15 text-white border border-white/20'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {featured.title}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
