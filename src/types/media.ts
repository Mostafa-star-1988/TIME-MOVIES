export type MediaType = 'movie' | 'series';

export type Genre =
  | 'Sci-Fi'
  | 'Fantasy'
  | 'Animation'
  | 'Comedy'
  | 'Horror'
  | 'Mystery'
  | 'Classic'
  | 'Experimental'
  | 'Action'
  | 'Adventure'
  | 'Drama'
  | 'Crime'
  | 'Superhero'
  | 'Documentary'
  | 'Nature & Wildlife'
  | 'Live Action';

export type PosterMotif =
  | 'prism'
  | 'horizon'
  | 'orbit'
  | 'aperture'
  | 'grid'
  | 'monolith';

export interface Season {
  number: number;
  releaseYear: number;
  episodeCount: number;
}

export interface Episode {
  id: string;
  season: number;
  number: number;
  title: string;
  durationSeconds: number;
  durationLabel: string;
  synopsis: string;
  videoUrl: string;
  officialInfoUrl?: string;
}

export interface MediaTitle {
  id: string;
  title: string;
  tagline: string;
  description: string;
  mediaType: MediaType;
  genres: Genre[];
  releaseYear: number;
  durationSeconds: number;
  durationLabel: string;
  director: string;
  studio: string;
  license: string;
  rating: string;
  posterUrl: string | null;
  backdropUrl: string | null;
  accentHex: string;
  posterMotif: PosterMotif;
  videoUrl: string;
  episodes?: Episode[];
  seasons?: Season[];
  catalogOnly?: boolean;
  officialInfoUrl?: string;
  availabilityNote?: string;
  featured?: boolean;
  trending?: boolean;
  recommended?: boolean;
}

export interface WatchlistRecord {
  titleId: string;
  title: string;
  mediaType: MediaType;
  addedAtMs: number;
}

export interface WatchProgressRecord {
  titleId: string;
  episodeId: string;
  progressSeconds: number;
  durationSeconds: number;
  completed: boolean;
  updatedAtMs: number;
}

export type ActiveTab = 'home' | 'movies' | 'series' | 'watchlist' | 'search';
