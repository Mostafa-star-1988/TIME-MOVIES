import { useState, useEffect, useMemo, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Bookmark, Search as SearchIcon, X } from 'lucide-react';
import { ALL_GENRES, CATALOG, getTitleById } from './data/catalog';
import type {
  ActiveTab,
  Episode,
  Genre,
  MediaTitle,
  WatchlistRecord,
  WatchProgressRecord,
} from './types/media';
import {
  addToWatchlist,
  auth,
  deleteWatchProgress,
  ensureUserProfile,
  fetchWatchlistOnce,
  fetchWatchProgressOnce,
  removeFromWatchlist,
  signInWithGoogle,
  signOutViewer,
  subscribeWatchlist,
  subscribeWatchProgress,
  upsertWatchProgress,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { MobileBottomNav } from './components/MobileBottomNav';
import { HeroSpotlight } from './components/HeroSpotlight';
import { MediaCard } from './components/MediaCard';
import { TitleDetailModal } from './components/TitleDetailModal';
import { VideoPlayerModal } from './components/VideoPlayerModal';

const LOCAL_WATCHLIST_KEY = 'timemovies_watchlist_v1';
const LOCAL_PROGRESS_KEY = 'timemovies_progress_v1';

function readLocalWatchlist(): WatchlistRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_WATCHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalProgress(): WatchProgressRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const VALID_TABS: ActiveTab[] = ['home', 'movies', 'series', 'watchlist', 'search'];

function getTabFromHash(): ActiveTab {
  const hash = window.location.hash.replace('#', '').toLowerCase() as ActiveTab;
  return VALID_TABS.includes(hash) ? hash : 'home';
}

function StreamingApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => getTabFromHash());
  const [selectedGenre, setSelectedGenre] = useState<Genre | 'All'>('All');
  const [selectedYear, setSelectedYear] = useState<number | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const [detailItem, setDetailItem] = useState<MediaTitle | null>(null);
  const [playingState, setPlayingState] = useState<{
    item: MediaTitle;
    episode?: Episode;
  } | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [profileReady, setProfileReady] = useState(false);

  const [watchlist, setWatchlist] = useState<WatchlistRecord[]>(() => readLocalWatchlist());
  const [watchProgress, setWatchProgress] = useState<WatchProgressRecord[]>(() =>
    readLocalProgress()
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    function onHashChange() {
      setActiveTab(getTabFromHash());
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          setProfileReady(true);

          // Conflict-free merge of pre-existing local watchlist and progress on sign-in
          const localList = readLocalWatchlist();
          const localProg = readLocalProgress();
          const [remoteList, remoteProg] = await Promise.all([
            fetchWatchlistOnce(nextUser.uid).catch(() => []),
            fetchWatchProgressOnce(nextUser.uid).catch(() => []),
          ]);

          const remoteListIds = new Set(remoteList.map((r) => r.titleId));
          const remoteProgMap = new Map(remoteProg.map((p) => [p.titleId, p]));

          for (const entry of localList.slice(0, 15)) {
            if (!remoteListIds.has(entry.titleId) && getTitleById(entry.titleId)) {
              await addToWatchlist(
                nextUser.uid,
                entry.titleId,
                entry.title,
                entry.mediaType
              ).catch(() => {});
            }
          }
          for (const prog of localProg.slice(0, 15)) {
            const existingRemote = remoteProgMap.get(prog.titleId);
            const shouldUpload =
              !existingRemote || prog.updatedAtMs > existingRemote.updatedAtMs;
            if (shouldUpload && getTitleById(prog.titleId)) {
              await upsertWatchProgress(
                nextUser.uid,
                prog.titleId,
                prog.episodeId,
                prog.progressSeconds,
                prog.durationSeconds,
                prog.completed
              ).catch(() => {});
            }
          }
        } catch (err) {
          console.error('Profile sync failed:', err);
          setProfileReady(false);
        }
      } else {
        setProfileReady(false);
        setWatchlist(readLocalWatchlist());
        setWatchProgress(readLocalProgress());
      }
    });
    return () => unsub();
  }, []);

  // Firestore real-time library sync when signed in
  useEffect(() => {
    if (!authReady || !user || !profileReady) return;
    const unsubList = subscribeWatchlist(
      user.uid,
      (records) => {
        setWatchlist(records);
        try {
          localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(records));
        } catch {
          // Ignore storage quota errors
        }
      },
      (err) => {
        console.error(err);
      }
    );

    const unsubProgress = subscribeWatchProgress(
      user.uid,
      (records) => {
        setWatchProgress(records);
        try {
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(records));
        } catch {
          // Ignore storage quota errors
        }
      },
      (err) => {
        console.error(err);
      }
    );

    return () => {
      unsubList();
      unsubProgress();
    };
  }, [authReady, user, profileReady]);

  const handleSignIn = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      showToast('Signed in. Your watchlist and progress are synced.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        showToast('Sign-in was interrupted. You can keep watching anytime.');
      }
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOutViewer();
      showToast('Signed out.');
    } catch {
      showToast('Could not sign out right now.');
    }
  }, [showToast]);

  const isInWatchlist = useCallback(
    (titleId: string) => watchlist.some((item) => item.titleId === titleId),
    [watchlist]
  );

  const getProgress = useCallback(
    (titleId: string) => watchProgress.find((p) => p.titleId === titleId),
    [watchProgress]
  );

  const handleToggleWatchlist = useCallback(
    async (item: MediaTitle) => {
      const exists = watchlist.some((w) => w.titleId === item.id);
      if (exists) {
        const next = watchlist.filter((w) => w.titleId !== item.id);
        setWatchlist(next);
        try {
          localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        showToast(`Removed "${item.title}" from Watchlist`);
        if (user && profileReady) {
          await removeFromWatchlist(user.uid, item.id).catch((e) => console.error(e));
        }
      } else {
        const record: WatchlistRecord = {
          titleId: item.id,
          title: item.title,
          mediaType: item.mediaType,
          addedAtMs: Date.now(),
        };
        const next = [record, ...watchlist];
        setWatchlist(next);
        try {
          localStorage.setItem(LOCAL_WATCHLIST_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        showToast(`Added "${item.title}" to Watchlist`);
        if (user && profileReady) {
          await addToWatchlist(user.uid, item.id, item.title, item.mediaType).catch((e) =>
            console.error(e)
          );
        }
      }
    },
    [watchlist, user, profileReady, showToast]
  );

  const handleSaveProgress = useCallback(
    async (
      titleId: string,
      episodeId: string,
      progressSeconds: number,
      durationSeconds: number,
      completed: boolean
    ) => {
      const record: WatchProgressRecord = {
        titleId,
        episodeId,
        progressSeconds,
        durationSeconds,
        completed,
        updatedAtMs: Date.now(),
      };
      setWatchProgress((prev) => {
        const filtered = prev.filter((p) => p.titleId !== titleId);
        const next = [record, ...filtered];
        try {
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });

      if (user && profileReady) {
        await upsertWatchProgress(
          user.uid,
          titleId,
          episodeId,
          progressSeconds,
          durationSeconds,
          completed
        ).catch((e) => console.error(e));
      }
    },
    [user, profileReady]
  );

  const handleRemoveProgress = useCallback(
    async (titleId: string) => {
      setWatchProgress((prev) => {
        const next = prev.filter((p) => p.titleId !== titleId);
        try {
          localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
      if (user && profileReady) {
        await deleteWatchProgress(user.uid, titleId).catch((e) => console.error(e));
      }
    },
    [user, profileReady]
  );

  const handlePlay = useCallback(
    (item: MediaTitle, explicitEpisode?: Episode) => {
      setDetailItem(null);
      let targetEpisode = explicitEpisode;
      if (!targetEpisode && item.episodes && item.episodes.length > 0) {
        const existing = getProgress(item.id);
        if (existing?.episodeId) {
          targetEpisode = item.episodes.find((ep) => ep.id === existing.episodeId);
        }
        if (!targetEpisode) {
          targetEpisode = item.episodes[0];
        }
      }
      setPlayingState({ item, episode: targetEpisode });
    },
    [getProgress]
  );

  const featuredItems = useMemo(() => CATALOG.filter((i) => i.featured), []);
  const trendingItems = useMemo(() => CATALOG.filter((i) => i.trending), []);
  const recommendedItems = useMemo(() => CATALOG.filter((i) => i.recommended), []);

  const continueWatchingItems = useMemo(() => {
    return watchProgress
      .filter((p) => !p.completed && p.progressSeconds >= 2)
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .map((p) => ({
        progress: p,
        item: getTitleById(p.titleId),
      }))
      .filter((entry): entry is { progress: WatchProgressRecord; item: MediaTitle } =>
        Boolean(entry.item)
      );
  }, [watchProgress]);

  const filteredByGenre = useMemo(() => {
    let base = CATALOG;
    if (activeTab === 'movies') {
      base = base.filter((i) => i.mediaType === 'movie');
    } else if (activeTab === 'series') {
      base = base.filter((i) => i.mediaType === 'series');
    }
    if (selectedGenre !== 'All') {
      base = base.filter((i) => i.genres.includes(selectedGenre));
    }
    if (selectedYear !== 'All') {
      base = base.filter((i) => i.releaseYear === selectedYear);
    }
    return base;
  }, [activeTab, selectedGenre, selectedYear]);

  const watchlistItems = useMemo(() => {
    return watchlist
      .map((w) => getTitleById(w.titleId))
      .filter((item): item is MediaTitle => Boolean(item));
  }, [watchlist]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return CATALOG;
    return CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.director.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const relatedForDetail = useMemo(() => {
    if (!detailItem) return [];
    return CATALOG.filter(
      (i) =>
        i.id !== detailItem.id &&
        i.genres.some((g) => detailItem.genres.includes(g))
    ).slice(0, 4);
  }, [detailItem]);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setSelectedGenre('All');
    setSelectedYear('All');
    if (window.location.hash !== `#${tab}`) {
      window.location.hash = tab;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090B] text-zinc-100 pb-20 md:pb-0">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={user}
        authLoading={authLoading}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <main className="flex-1">
        {/* HOME VIEW */}
        {activeTab === 'home' && (
          <>
            <HeroSpotlight
              featuredItems={featuredItems}
              activeIndex={featuredIndex}
              onSelectIndex={setFeaturedIndex}
              onPlay={(item) => handlePlay(item)}
              onShowDetails={(item) => setDetailItem(item)}
              onToggleWatchlist={handleToggleWatchlist}
              isInWatchlist={isInWatchlist}
              getProgress={getProgress}
            />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
              {/* Continue Watching */}
              {continueWatchingItems.length > 0 && (
                <section aria-labelledby="continue-watching-heading" className="space-y-4">
                  <div className="flex items-baseline justify-between">
                    <h2
                      id="continue-watching-heading"
                      className="font-display text-xl sm:text-2xl font-semibold text-white"
                    >
                      Continue Watching
                    </h2>
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {continueWatchingItems.length}{' '}
                      {continueWatchingItems.length === 1 ? 'title' : 'titles'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {continueWatchingItems.map(({ item, progress }) => (
                      <MediaCard
                        key={item.id}
                        item={item}
                        variant="continue"
                        progress={progress}
                        isSaved={isInWatchlist(item.id)}
                        onSelect={(it) => setDetailItem(it)}
                        onPlay={(it) => handlePlay(it)}
                        onToggleWatchlist={handleToggleWatchlist}
                        onRemoveProgress={handleRemoveProgress}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Trending Now */}
              <section aria-labelledby="trending-heading" className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <h2
                    id="trending-heading"
                    className="font-display text-xl sm:text-2xl font-semibold text-white"
                  >
                    Trending Now
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('movies')}
                    className="text-xs sm:text-sm text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                  >
                    Explore All
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                  {trendingItems.slice(0, 5).map((item) => (
                    <MediaCard
                      key={item.id}
                      item={item}
                      progress={getProgress(item.id)}
                      isSaved={isInWatchlist(item.id)}
                      onSelect={(it) => setDetailItem(it)}
                      onPlay={(it) => handlePlay(it)}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  ))}
                </div>
              </section>

              {/* Genre Discovery */}
              <section aria-labelledby="browse-genre-heading" className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <h2
                    id="browse-genre-heading"
                    className="font-display text-xl sm:text-2xl font-semibold text-white"
                  >
                    Browse Catalog
                  </h2>

                  <div
                    role="tablist"
                    aria-label="Filter by genre"
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedGenre === 'All'}
                      onClick={() => setSelectedGenre('All')}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        selectedGenre === 'All'
                          ? 'bg-amber-500 text-zinc-950 font-semibold'
                          : 'bg-[#131316] text-zinc-300 hover:text-white border border-white/[0.08]'
                      }`}
                    >
                      All
                    </button>
                    {ALL_GENRES.map((genre) => (
                      <button
                        key={genre}
                        type="button"
                        role="tab"
                        aria-selected={selectedGenre === genre}
                        onClick={() => setSelectedGenre(genre)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          selectedGenre === genre
                            ? 'bg-amber-500 text-zinc-950 font-semibold'
                            : 'bg-[#131316] text-zinc-300 hover:text-white border border-white/[0.08]'
                        }`}
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                  {filteredByGenre.map((item) => (
                    <MediaCard
                      key={item.id}
                      item={item}
                      progress={getProgress(item.id)}
                      isSaved={isInWatchlist(item.id)}
                      onSelect={(it) => setDetailItem(it)}
                      onPlay={(it) => handlePlay(it)}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  ))}
                </div>
              </section>

              {/* Recommended */}
              <section aria-labelledby="recommended-heading" className="space-y-4">
                <h2
                  id="recommended-heading"
                  className="font-display text-xl sm:text-2xl font-semibold text-white"
                >
                  Recommended For You
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                  {recommendedItems.slice(0, 5).map((item) => (
                    <MediaCard
                      key={item.id}
                      item={item}
                      progress={getProgress(item.id)}
                      isSaved={isInWatchlist(item.id)}
                      onSelect={(it) => setDetailItem(it)}
                      onPlay={(it) => handlePlay(it)}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  ))}
                </div>
              </section>
            </div>
          </>
        )}

        {/* MOVIES & TV SHOWS VIEWS */}
        {(activeTab === 'movies' || activeTab === 'series') && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  {activeTab === 'movies' ? 'Movies' : 'TV Shows'}
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  {activeTab === 'movies'
                    ? 'Curated feature shorts and documentaries licensed under Creative Commons and Public Domain.'
                    : 'Multi-episode anthologies and independent documentary series.'}
                </p>
              </div>
              <span className="text-xs text-zinc-400 tabular-nums shrink-0">
                {filteredByGenre.length} {filteredByGenre.length === 1 ? 'Title' : 'Titles'}
              </span>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Browse by release year</p>
              <div role="group" aria-label="Filter by release year" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  aria-pressed={selectedYear === 'All'}
                  onClick={() => setSelectedYear('All')}
                  className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${selectedYear === 'All' ? 'bg-amber-500 text-zinc-950' : 'border border-white/[0.08] bg-[#131316] text-zinc-300 hover:text-white'}`}
                >All Years</button>
                {Array.from(new Set(CATALOG.filter((item) => item.mediaType === (activeTab === 'movies' ? 'movie' : 'series')).map((item) => item.releaseYear)))
                  .sort((a, b) => b - a)
                  .map((year) => (
                    <button
                      key={year}
                      type="button"
                      aria-pressed={selectedYear === year}
                      onClick={() => setSelectedYear(year)}
                      className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold tabular-nums whitespace-nowrap transition-colors cursor-pointer ${selectedYear === year ? 'bg-amber-500 text-zinc-950' : 'border border-white/[0.08] bg-[#131316] text-zinc-300 hover:text-white'}`}
                    >{year}</button>
                  ))}
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Filter by genre"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedGenre === 'All'}
                onClick={() => setSelectedGenre('All')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedGenre === 'All'
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'bg-[#131316] text-zinc-300 hover:text-white border border-white/[0.08]'
                }`}
              >
                All Genres
              </button>
              {ALL_GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  role="tab"
                  aria-selected={selectedGenre === genre}
                  onClick={() => setSelectedGenre(genre)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedGenre === genre
                      ? 'bg-amber-500 text-zinc-950 font-semibold'
                      : 'bg-[#131316] text-zinc-300 hover:text-white border border-white/[0.08]'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>

            {filteredByGenre.length === 0 ? (
              <div className="py-16 text-center bg-[#131316] border border-white/[0.08] rounded-2xl p-6 space-y-3">
                <p className="font-display text-lg font-medium text-white">
                  No titles match this genre
                </p>
                <p className="text-sm text-zinc-400">
                  Try resetting your filter to view all available {activeTab === 'movies' ? 'movies' : 'TV shows'}.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedGenre('All')}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-sm font-semibold cursor-pointer"
                >
                  Show All
                </button>
              </div>
            ) : (
              <div className="space-y-10">
                {Array.from(new Set(filteredByGenre.map((item) => item.releaseYear)))
                  .sort((a, b) => b - a)
                  .map((year) => {
                    const yearItems = filteredByGenre.filter((item) => item.releaseYear === year);
                    return (
                      <section key={year} aria-labelledby={`release-year-${year}`} className="space-y-4">
                        <div className="flex items-end justify-between border-b border-white/[0.08] pb-3">
                          <div className="flex items-center gap-3">
                            <h2 id={`release-year-${year}`} className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                              {year}
                            </h2>
                            <span className="rounded-full bg-amber-500/10 border border-amber-400/20 px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                              {yearItems.length} {yearItems.length === 1 ? 'TITLE' : 'TITLES'}
                            </span>
                          </div>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Release year</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                          {yearItems.map((item) => (
                            <MediaCard
                              key={item.id}
                              item={item}
                              progress={getProgress(item.id)}
                              isSaved={isInWatchlist(item.id)}
                              onSelect={(it) => setDetailItem(it)}
                              onPlay={(it) => handlePlay(it)}
                              onToggleWatchlist={handleToggleWatchlist}
                            />
                          ))}
                        </div>
                      </section>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* WATCHLIST VIEW */}
        {activeTab === 'watchlist' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                  Personal Watchlist
                </h1>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Saved movies and series ready whenever you are.
                </p>
              </div>
              {!user && authReady && (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-medium text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sign In to Sync Across Devices
                </button>
              )}
            </div>

            {watchlistItems.length === 0 ? (
              <div className="py-16 text-center bg-[#131316] border border-white/[0.08] rounded-2xl p-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-white/[0.06] text-zinc-400 flex items-center justify-center mx-auto">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-lg font-semibold text-white">
                    Your watchlist is empty
                  </h2>
                  <p className="text-sm text-zinc-400 max-w-md mx-auto">
                    Save movies and TV series using the Watchlist button on any card or detail page.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectTab('home')}
                  className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
                >
                  Discover Titles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                {watchlistItems.map((item) => (
                  <MediaCard
                    key={item.id}
                    item={item}
                    progress={getProgress(item.id)}
                    isSaved
                    onSelect={(it) => setDetailItem(it)}
                    onPlay={(it) => handlePlay(it)}
                    onToggleWatchlist={handleToggleWatchlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* SEARCH VIEW */}
        {activeTab === 'search' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
            <div className="space-y-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
                Search
              </h1>
              <div className="relative max-w-2xl">
                <SearchIcon className="w-5 h-5 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movies, series, directors, or genres..."
                  aria-label="Search catalog"
                  autoFocus
                  className="w-full min-h-[48px] pl-12 pr-12 py-3 rounded-xl bg-[#131316] border border-white/15 focus:border-amber-500 focus:outline-none text-sm sm:text-base text-white placeholder:text-zinc-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {searchResults.length === 0 ? (
              <div className="py-16 text-center bg-[#131316] border border-white/[0.08] rounded-2xl p-6 space-y-3">
                <p className="font-display text-lg font-medium text-white">
                  No results for "{searchQuery}"
                </p>
                <p className="text-sm text-zinc-400">
                  Try searching by another title, director name, or genre like Sci-Fi or Noir.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-zinc-400 tabular-nums">
                  Showing {searchResults.length}{' '}
                  {searchResults.length === 1 ? 'result' : 'results'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
                  {searchResults.map((item) => (
                    <MediaCard
                      key={item.id}
                      item={item}
                      progress={getProgress(item.id)}
                      isSaved={isInWatchlist(item.id)}
                      onSelect={(it) => setDetailItem(it)}
                      onPlay={(it) => handlePlay(it)}
                      onToggleWatchlist={handleToggleWatchlist}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-white/[0.06] py-8 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="font-display font-semibold text-zinc-300">TIME MOVIES</span>
            <span aria-hidden="true">·</span>
            <span>Curated Creative Commons &amp; Public Domain Cinema</span>
          </div>
          <span>© {new Date().getFullYear()} TIME MOVIES</span>
        </div>
      </footer>

      <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

      {/* Title Details Modal */}
      <TitleDetailModal
        item={detailItem}
        relatedItems={relatedForDetail}
        isSaved={detailItem ? isInWatchlist(detailItem.id) : false}
        progress={detailItem ? getProgress(detailItem.id) : undefined}
        onClose={() => setDetailItem(null)}
        onPlay={handlePlay}
        onToggleWatchlist={handleToggleWatchlist}
        onSelectTitle={(nextItem) => setDetailItem(nextItem)}
      />

      {/* Video Player Overlay */}
      <VideoPlayerModal
        item={playingState?.item || null}
        episode={playingState?.episode}
        initialProgress={playingState ? getProgress(playingState.item.id) : undefined}
        onClose={() => setPlayingState(null)}
        onSelectEpisode={(nextEp) => {
          if (!playingState) return;
          setPlayingState({ item: playingState.item, episode: nextEp });
        }}
        onSaveProgress={handleSaveProgress}
      />

      {/* Subtle Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-xl bg-[#1C1C21] border border-white/15 text-sm text-white shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StreamingApp />
    </ErrorBoundary>
  );
}
