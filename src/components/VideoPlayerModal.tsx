import { useEffect, useRef, useState, useCallback } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ListVideo,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Episode, MediaTitle, WatchProgressRecord } from '../types/media';

interface VideoPlayerModalProps {
  item: MediaTitle | null;
  episode?: Episode;
  initialProgress?: WatchProgressRecord;
  onClose: () => void;
  onSelectEpisode: (episode: Episode) => void;
  onSaveProgress: (
    titleId: string,
    episodeId: string,
    progressSeconds: number,
    durationSeconds: number,
    completed: boolean
  ) => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function VideoPlayerModal({
  item,
  episode,
  initialProgress,
  onClose,
  onSelectEpisode,
  onSaveProgress,
}: VideoPlayerModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastSavedAtRef = useRef<number>(0);
  const hasSavedInitialRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [mediaError, setMediaError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [episodesOpen, setEpisodesOpen] = useState(false);

  const activeSourceUrl = episode ? episode.videoUrl : item?.videoUrl || '';
  const youtubeVideoId = activeSourceUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)?.[1] || null;
  const isYouTubeSource = Boolean(youtubeVideoId);
  const activeEpisodeId = episode?.id || '';

  const persistCheckpoint = useCallback(
    (force = false) => {
      if (!item || !videoRef.current) return;
      const vid = videoRef.current;
      const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration;
      const pos = vid.currentTime || 0;
      if (dur <= 0 || pos < 0.5) return;

      const now = Date.now();
      if (!force) {
        if (!hasSavedInitialRef.current && pos >= 2) {
          hasSavedInitialRef.current = true;
          lastSavedAtRef.current = now;
        } else if (now - lastSavedAtRef.current < 4500) {
          return;
        }
      }
      lastSavedAtRef.current = now;
      hasSavedInitialRef.current = true;
      const completed = pos / dur >= 0.96;
      onSaveProgress(item.id, activeEpisodeId, pos, dur, completed);
    },
    [item, activeEpisodeId, duration, onSaveProgress]
  );

  const persistRef = useRef(persistCheckpoint);
  useEffect(() => {
    persistRef.current = persistCheckpoint;
  }, [persistCheckpoint]);

  // Save checkpoint if player unmounts unexpectedly
  useEffect(() => {
    return () => {
      persistRef.current(true);
    };
  }, [activeSourceUrl]);

  const revealControls = useCallback(() => {
    setControlsVisible(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !episodesOpen && !speedMenuOpen) {
        setControlsVisible(false);
      }
    }, 3000);
  }, [episodesOpen, speedMenuOpen]);

  useEffect(() => {
    if (!item) return;
    setMediaError(false);
    setIsBuffering(!isYouTubeSource);
    setIsPlaying(false);
    setCurrentTime(0);
    setBufferedEnd(0);
    setSpeedMenuOpen(false);
    lastSavedAtRef.current = 0;
    hasSavedInitialRef.current = false;
    revealControls();

    return () => {
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [item, activeSourceUrl, revealControls, isYouTubeSource]);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    setSpeedMenuOpen(false);
    if (vid.paused) {
      void vid.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      vid.pause();
      persistCheckpoint(true);
    }
    revealControls();
  }, [persistCheckpoint, revealControls]);

  const seekBy = useCallback(
    (delta: number) => {
      const vid = videoRef.current;
      if (!vid) return;
      const maxTime = Number.isFinite(vid.duration) ? vid.duration : duration;
      vid.currentTime = Math.max(0, Math.min(maxTime, vid.currentTime + delta));
      setCurrentTime(vid.currentTime);
      revealControls();
    },
    [duration, revealControls]
  );

  const toggleFullscreen = useCallback(async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  }, []);

  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !isMuted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
    revealControls();
  }, [isMuted, revealControls]);

  useEffect(() => {
    if (!item) return;
    function handleKey(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (speedMenuOpen) {
          setSpeedMenuOpen(false);
          return;
        }
        if (episodesOpen) {
          setEpisodesOpen(false);
          return;
        }
        persistCheckpoint(true);
        onClose();
      } else if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 'j' || e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'l' || e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [
    item,
    speedMenuOpen,
    episodesOpen,
    onClose,
    persistCheckpoint,
    seekBy,
    toggleFullscreen,
    toggleMute,
    togglePlay,
  ]);

  if (!item) return null;

  const episodes = item.episodes || [];
  const currentEpisodeIdx = episode
    ? episodes.findIndex((ep) => ep.id === episode.id)
    : -1;
  const prevEpisode = currentEpisodeIdx > 0 ? episodes[currentEpisodeIdx - 1] : undefined;
  const nextEpisode =
    currentEpisodeIdx >= 0 && currentEpisodeIdx < episodes.length - 1
      ? episodes[currentEpisodeIdx + 1]
      : undefined;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Playing ${item.title}`}
      className="fixed inset-0 z-50 bg-black flex flex-col justify-center select-none"
      onMouseMove={revealControls}
      onTouchStart={revealControls}
    >
      {/* Licensed YouTube Open Movies use the official embedded player controls. */}
      {youtubeVideoId ? (
        <iframe
          key={activeSourceUrl}
          title={item.title}
          src={`https://www.youtube-nocookie.com/embed/${youtubeVideoId}?autoplay=1&controls=1&playsinline=1&rel=0`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="w-full h-full max-h-screen border-0"
        />
      ) : (
        <video
          ref={videoRef}
          key={activeSourceUrl}
          src={activeSourceUrl}
          playsInline
          autoPlay
          preload="metadata"
          onClick={togglePlay}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            const resolvedDuration =
              Number.isFinite(vid.duration) && vid.duration > 0
                ? vid.duration
                : episode?.durationSeconds || item.durationSeconds;
            setDuration(resolvedDuration);
            vid.playbackRate = playbackRate;
            if (
              initialProgress &&
              !initialProgress.completed &&
              initialProgress.episodeId === activeEpisodeId &&
              initialProgress.progressSeconds >= 2 &&
              initialProgress.progressSeconds < resolvedDuration - 4
            ) {
              vid.currentTime = initialProgress.progressSeconds;
              setCurrentTime(initialProgress.progressSeconds);
            }
            setIsBuffering(false);
          }}
          onTimeUpdate={(e) => {
            const vid = e.currentTarget;
            setCurrentTime(vid.currentTime);
            if (vid.buffered.length > 0) {
              setBufferedEnd(vid.buffered.end(vid.buffered.length - 1));
            }
            persistCheckpoint(false);
          }}
          onPlay={() => {
            setIsPlaying(true);
            setIsBuffering(false);
          }}
          onPause={() => {
            setIsPlaying(false);
            persistCheckpoint(true);
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => setIsBuffering(false)}
          onEnded={() => {
            setIsPlaying(false);
            persistCheckpoint(true);
            if (nextEpisode) {
              onSelectEpisode(nextEpisode);
            }
          }}
          onError={() => {
            setIsBuffering(false);
            setMediaError(true);
          }}
          className="w-full h-full max-h-screen object-contain cursor-pointer"
        />
      )}

      {/* Buffering / Paused / Error State */}
      {!isYouTubeSource && isBuffering && !mediaError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="w-11 h-11 rounded-full border-2 border-white/20 border-t-amber-500 animate-spin" />
        </div>
      )}

      {!isYouTubeSource && !isPlaying && !isBuffering && !mediaError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Resume playback"
          className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-amber-500/95 hover:bg-amber-400 text-zinc-950 flex items-center justify-center shadow-2xl transition-transform hover:scale-105 cursor-pointer"
        >
          <Play className="w-7 h-7 fill-current ml-0.5" />
        </button>
      )}

      {!isYouTubeSource && mediaError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/85 p-6">
          <div className="max-w-sm w-full bg-[#131316] border border-white/10 rounded-2xl p-6 text-center space-y-4">
            <h3 className="font-display text-lg font-semibold text-white">
              Stream temporarily unavailable
            </h3>
            <p className="text-sm text-zinc-400">
              We could not load this video stream right now. Check your connection or try reloading.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMediaError(false);
                  setIsBuffering(true);
                  videoRef.current?.load();
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-sm cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => {
                  persistCheckpoint(true);
                  onClose();
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 text-white text-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Overlay Bar */}
      <div
        className={`absolute top-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-center justify-between gap-4 transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              persistCheckpoint(true);
              onClose();
            }}
            aria-label="Exit player"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-black/50 hover:bg-white/15 border border-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-semibold text-white truncate">
              {item.title}
            </h2>
            <p className="text-xs text-zinc-300 truncate">
              {episode ? `S1 · Ep ${episode.number} — ${episode.title}` : `${item.releaseYear} · ${item.license}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {prevEpisode && (
            <button
              type="button"
              onClick={() => {
                persistCheckpoint(true);
                onSelectEpisode(prevEpisode);
              }}
              aria-label={`Previous episode: ${prevEpisode.title}`}
              className="hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-lg bg-black/60 hover:bg-white/15 border border-white/15 text-xs font-medium text-white items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Ep {prevEpisode.number}
            </button>
          )}
          {nextEpisode && (
            <button
              type="button"
              onClick={() => {
                persistCheckpoint(true);
                onSelectEpisode(nextEpisode);
              }}
              aria-label={`Next episode: ${nextEpisode.title}`}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer"
            >
              Ep {nextEpisode.number}
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
          {episodes.length > 0 && (
            <button
              type="button"
              onClick={() => setEpisodesOpen((prev) => !prev)}
              aria-expanded={episodesOpen}
              className="min-h-[40px] px-3 py-1.5 rounded-lg bg-black/60 hover:bg-white/15 border border-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <ListVideo className="w-4 h-4" />
              Episodes
            </button>
          )}
        </div>
      </div>

      {/* Episodes Drawer */}
      {episodesOpen && episodes.length > 0 && (
        <div className="absolute top-20 right-4 sm:right-6 z-30 w-80 max-w-[calc(100vw-2rem)] max-h-[60vh] overflow-y-auto rounded-xl bg-[#131316]/95 backdrop-blur-md border border-white/15 shadow-2xl p-2">
          <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300">
              Episodes ({episodes.length})
            </span>
            <button
              type="button"
              onClick={() => setEpisodesOpen(false)}
              className="text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="mt-1 space-y-1">
            {episodes.map((ep) => {
              const active = ep.id === activeEpisodeId;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    persistCheckpoint(true);
                    onSelectEpisode(ep);
                    setEpisodesOpen(false);
                  }}
                  className={`w-full p-2.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active ? 'bg-amber-500/20 text-amber-300' : 'hover:bg-white/[0.06] text-zinc-200'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">
                      {ep.number}. {ep.title}
                    </p>
                    <p className="text-[11px] text-zinc-400 truncate">{ep.synopsis}</p>
                  </div>
                  <span className="text-[11px] text-zinc-400 font-mono-time shrink-0">
                    {ep.durationLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!isYouTubeSource && (
        <>
      {/* Bottom Controls Bar */}
      <div
        className={`absolute bottom-0 left-0 right-0 px-4 sm:px-6 pb-5 pt-12 bg-gradient-to-t from-black/90 via-black/55 to-transparent space-y-3 transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Seekable Scrubber */}
        <div className="relative flex items-center group py-2">
          <div className="relative w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-white/30"
              style={{ width: `${bufferedPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-amber-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            aria-label="Seek video timeline"
            min={0}
            max={duration || 100}
            step={0.5}
            value={currentTime}
            onChange={(e) => {
              const targetTime = Number(e.target.value);
              if (videoRef.current) {
                videoRef.current.currentTime = targetTime;
              }
              setCurrentTime(targetTime);
            }}
            onMouseUp={() => persistCheckpoint(true)}
            onTouchEnd={() => persistCheckpoint(true)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-current" />
              ) : (
                <Play className="w-5 h-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-10)}
              aria-label="Rewind 10 seconds"
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(10)}
              aria-label="Forward 10 seconds"
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setVolume(val);
                  if (videoRef.current) {
                    videoRef.current.volume = val;
                    videoRef.current.muted = val === 0;
                  }
                  setIsMuted(val === 0);
                }}
                className="w-20 accent-amber-500 cursor-pointer"
              />
            </div>

            <span className="ml-2 text-xs text-zinc-300 font-mono-time whitespace-nowrap">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="relative flex items-center gap-1.5">
            {speedMenuOpen && (
              <div
                role="menu"
                aria-label="Playback speed options"
                className="absolute bottom-12 right-0 w-28 rounded-xl bg-[#131316]/95 backdrop-blur-md border border-white/15 shadow-2xl p-1.5 z-30"
              >
                {SPEED_OPTIONS.map((rate) => {
                  const active = rate === playbackRate;
                  return (
                    <button
                      key={rate}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        setPlaybackRate(rate);
                        if (videoRef.current) {
                          videoRef.current.playbackRate = rate;
                        }
                        setSpeedMenuOpen(false);
                      }}
                      className={`w-full px-3 py-1.5 rounded-lg text-left text-xs font-mono-time transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-zinc-950 font-semibold'
                          : 'text-zinc-200 hover:bg-white/10'
                      }`}
                    >
                      {rate}x
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSpeedMenuOpen((prev) => !prev)}
              aria-expanded={speedMenuOpen}
              aria-haspopup="menu"
              aria-label="Playback speed"
              className="min-h-[40px] px-2.5 rounded-lg hover:bg-white/10 text-xs font-mono-time text-zinc-200 cursor-pointer"
            >
              {playbackRate}x
            </button>

            <button
              type="button"
              onClick={() => {
                if (videoRef.current && 'requestPictureInPicture' in videoRef.current) {
                  void (videoRef.current as HTMLVideoElement).requestPictureInPicture().catch(() => {});
                }
              }}
              aria-label="Picture in Picture"
              className="hidden sm:flex min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-zinc-200 items-center justify-center transition-colors cursor-pointer"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="min-h-[44px] min-w-[44px] rounded-lg hover:bg-white/10 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      )}
        </>
      )}
      </div>
    </div>
  );
}
