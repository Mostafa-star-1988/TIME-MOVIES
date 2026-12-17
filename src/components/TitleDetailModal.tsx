import { useEffect } from 'react';
import { Check, ExternalLink, Play, Plus, X } from 'lucide-react';
import type { Episode, MediaTitle, WatchProgressRecord } from '../types/media';
import { PosterArtwork } from './PosterArtwork';

interface TitleDetailModalProps {
  item: MediaTitle | null;
  relatedItems: MediaTitle[];
  isSaved: boolean;
  progress?: WatchProgressRecord;
  onClose: () => void;
  onPlay: (item: MediaTitle, episode?: Episode) => void;
  onToggleWatchlist: (item: MediaTitle) => void;
  onSelectTitle: (item: MediaTitle) => void;
}

function formatTimecode(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TitleDetailModal({
  item,
  relatedItems,
  isSaved,
  progress,
  onClose,
  onPlay,
  onToggleWatchlist,
  onSelectTitle,
}: TitleDetailModalProps) {
  useEffect(() => {
    if (!item) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [item, onClose]);

  if (!item) return null;

  const activeEpisode =
    item.episodes && progress?.episodeId
      ? item.episodes.find((ep) => ep.id === progress.episodeId) || item.episodes[0]
      : item.episodes?.[0];

  const canResume =
    progress && !progress.completed && progress.progressSeconds >= 2;
  const hasPlayableSource = Boolean(item.videoUrl || item.episodes?.some((ep) => ep.videoUrl));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[#131316] border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-4 right-4 z-20 min-h-[40px] min-w-[40px] rounded-full bg-black/75 hover:bg-black border border-white/15 text-zinc-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Backdrop header */}
        <div className="relative h-60 sm:h-80 w-full overflow-hidden">
          <PosterArtwork item={item} variant="backdrop" priority />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#131316] via-[#131316]/55 to-transparent"
          />
          <div className="absolute bottom-5 left-5 right-5 sm:left-8 sm:right-8">
            <p className="text-xs sm:text-sm text-amber-400 font-medium mb-1">
              {item.mediaType === 'series' ? 'TV Series' : 'Feature Short'}
              <span aria-hidden="true"> · </span>
              {item.license}
            </p>
            <h2
              id="detail-modal-title"
              className="font-display text-2xl sm:text-4xl font-bold text-white text-balance"
            >
              {item.title}
            </h2>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-8 space-y-8">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-zinc-400 tabular-nums">
              <span className="text-zinc-200 font-medium">{item.releaseYear}</span>
              <span aria-hidden="true">·</span>
              <span>{item.rating}</span>
              <span aria-hidden="true">·</span>
              <span>{item.durationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{item.genres.join(', ')}</span>
            </div>

            <p className="text-sm sm:text-base text-zinc-200 font-medium">
              {item.tagline}
            </p>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {item.description}
            </p>
            {item.availabilityNote && (
              <p className="text-xs text-zinc-500 leading-relaxed">
                {item.availabilityNote}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {item.officialInfoUrl && (
                <a
                  href={item.officialInfoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="no-referrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1C1C21] hover:bg-zinc-800 border border-amber-500/30 text-amber-300 font-medium text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  {hasPlayableSource ? 'Watch on official platform' : 'View release details'}
                </a>
              )}
{hasPlayableSource && (
              <button
                type="button"
                onClick={() => onPlay(item, activeEpisode)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {canResume
                  ? `Resume ${activeEpisode ? `Ep ${activeEpisode.number} ` : ''}(${formatTimecode(progress.progressSeconds)})`
                  : item.episodes
                  ? `Play Episode ${activeEpisode?.number ?? 1}`
                  : 'Play Film'}
              </button>
              )}

              <button
                type="button"
                onClick={() => onToggleWatchlist(item)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1C1C21] hover:bg-zinc-800 border border-white/10 text-zinc-100 font-medium text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isSaved ? (
                  <>
                    <Check className="w-4 h-4 text-amber-400" />
                    Saved to Watchlist
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    Add to Watchlist
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/[0.08] text-xs sm:text-sm">
              <div>
                <span className="text-zinc-500 block">Director</span>
                <span className="text-zinc-200 font-medium">{item.director}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Studio</span>
                <span className="text-zinc-200 font-medium">{item.studio}</span>
              </div>
              <div>
                <span className="text-zinc-500 block">Distribution License</span>
                <span className="text-zinc-200 font-medium">{item.license}</span>
              </div>
            </div>
          </div>

          {/* Season-aware episode guide */}
          {item.episodes && item.episodes.length > 0 && (
            <section className="space-y-5 pt-4 border-t border-white/[0.08]">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">Seasons & Episodes</h3>
                  <p className="mt-1 text-xs text-zinc-400">Choose a season, then select an available episode.</p>
                </div>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {new Set(item.episodes.map((ep) => ep.season)).size} Seasons · {item.episodes.length} Episodes
                </span>
              </div>
              {Array.from(new Set(item.episodes.map((ep) => ep.season)))
                .sort((a, b) => a - b)
                .map((seasonNumber) => {
                  const seasonEpisodes = item.episodes!.filter((ep) => ep.season === seasonNumber).sort((a, b) => a.number - b.number);
                  const seasonInfo = item.seasons?.find((season) => season.number === seasonNumber);
                  return (
                    <div key={seasonNumber} className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#09090B]/60">
                      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                        <div>
                          <h4 className="font-semibold text-white">Season {seasonNumber}</h4>
                          {seasonInfo && <p className="mt-0.5 text-xs text-zinc-500">{seasonInfo.releaseYear}</p>}
                        </div>
                        <span className="text-xs text-zinc-400 tabular-nums">
                          {seasonInfo?.episodeCount ?? seasonEpisodes.length} Episodes
                        </span>
                      </div>
                      <div className="divide-y divide-white/[0.06]">
                        {seasonEpisodes.map((ep) => {
                          const isCurrentEp = progress?.episodeId === ep.id;
                          return (
                            ep.videoUrl ? (
                            <button
                              key={ep.id}
                              type="button"
                              onClick={() => onPlay(item, ep)}
                              className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                            >
                              <div className="flex min-w-0 items-start gap-4">
                                <span className="shrink-0 pt-0.5 font-mono-time text-sm text-zinc-500">
                                  {String(ep.number).padStart(2, '0')}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <p className="truncate text-sm font-medium text-white sm:text-base">{ep.title}</p>
                                    {isCurrentEp && !progress?.completed && <span className="shrink-0 text-xs text-amber-400">In progress</span>}
                                  </div>
                                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{ep.synopsis}</p>
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-3">
                                <span className="text-xs tabular-nums text-zinc-400">{ep.durationLabel}</span>
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-amber-500 hover:text-zinc-950">
                                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                                </span>
                              </div>
                            </button>
                            ) : ep.officialInfoUrl ? (
                              <a
                                key={ep.id}
                                href={ep.officialInfoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                referrerPolicy="no-referrer"
                                className="flex w-full items-center justify-between gap-4 p-4 text-left transition-colors hover:bg-white/[0.04]"
                              >
                                <div className="flex min-w-0 items-start gap-4">
                                  <span className="shrink-0 pt-0.5 font-mono-time text-sm text-zinc-500">{String(ep.number).padStart(2, '0')}</span>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-white sm:text-base">{ep.title}</p>
                                    <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{ep.synopsis}</p>
                                    <span className="mt-1 inline-flex items-center gap-1 text-xs text-amber-300"><ExternalLink className="h-3 w-3" /> Open official episode page</span>
                                  </div>
                                </div>
                                <span className="text-xs tabular-nums text-zinc-400">{ep.durationLabel}</span>
                              </a>
                            ) : null
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
            </section>
          )}

          {/* Related titles */}
          {relatedItems.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-white/[0.08]">
              <h3 className="font-display text-lg font-semibold text-white">
                More to Watch
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {relatedItems.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectTitle(rel)}
                    className="group text-left cursor-pointer"
                  >
                    <div className="aspect-[3/4] rounded-lg overflow-hidden bg-[#09090B] border border-white/[0.08]">
                      <div className="w-full h-full transition-transform duration-200 group-hover:scale-[1.03]">
                        <PosterArtwork item={rel} variant="poster" />
                      </div>
                    </div>
                    <p className="mt-2 text-sm font-medium text-zinc-200 group-hover:text-amber-400 truncate transition-colors">
                      {rel.title}
                    </p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {rel.releaseYear} · {rel.genres[0]}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
