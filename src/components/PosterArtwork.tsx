import type { CSSProperties } from 'react';
import type { MediaTitle } from '../types/media';

// Vite fingerprints these bundled images for production builds.
// The catalog stores readable paths, so resolve each filename against this manifest.
const posterAssets = import.meta.glob('../assets/images/*.{jpg,jpeg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function resolvePosterUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (path.startsWith('https://') || path.startsWith('http://')) return path;
  const filename = path.split('/').pop();
  if (!filename) return undefined;
  const match = Object.entries(posterAssets).find(([assetPath]) => assetPath.endsWith('/' + filename));
  return match?.[1];
}

interface PosterArtworkProps {
  item: MediaTitle;
  variant?: 'poster' | 'backdrop';
  className?: string;
  priority?: boolean;
}

const ART: Record<string, { label: string; sky: string; ground: string; shape: string }> = {
  tears_of_steel: { label: 'A FUTURE UNDER FIRE', sky: '#17243b', ground: '#d45b37', shape: 'city' },
  sintel: { label: 'A DRAGON’S PROMISE', sky: '#192c43', ground: '#d8a36b', shape: 'dragon' },
  sherlock_holmes_1954: { label: 'THE LONDON MYSTERIES', sky: '#152a32', ground: '#b68a4b', shape: 'detective' },
  elephants_dream: { label: 'THE MACHINE DREAMS', sky: '#1b2830', ground: '#d07838', shape: 'machine' },
  big_buck_bunny: { label: 'A VERY BIG ADVENTURE', sky: '#83c9d8', ground: '#6c9a43', shape: 'bunny' },
  caminandes: { label: 'THE LLAMA CHRONICLES', sky: '#e9a85e', ground: '#a95736', shape: 'llama' },
  cosmos_laundromat: { label: 'A UNIVERSE OF CHOICES', sky: '#182d4b', ground: '#a66bc2', shape: 'cosmos' },
  agent_327: { label: 'OPERATION BARBERSHOP', sky: '#182c3a', ground: '#e0a33f', shape: 'agent' },
  sprite_fright: { label: 'THE FOREST IS ALIVE', sky: '#102e2b', ground: '#7eaa54', shape: 'forest' },
  night_of_the_living_dead: { label: 'THE NIGHT RETURNS', sky: '#20232b', ground: '#9a9a9a', shape: 'moon' },
  his_girl_friday: { label: 'DEADLINE AT MIDNIGHT', sky: '#24344a', ground: '#d59a4a', shape: 'press' },
  blender_open_anthology: { label: 'OPEN MOVIE COLLECTION', sky: '#172b3e', ground: '#bd8b4d', shape: 'reel' },
  spring: { label: 'A SPIRIT OF THE MOUNTAINS', sky: '#9ab8a7', ground: '#718e62', shape: 'mountain' },
  coffee_run: { label: 'ONE LAST CUP', sky: '#47332e', ground: '#d58b52', shape: 'coffee' },
  charge: { label: 'POWER HAS A PRICE', sky: '#152d40', ground: '#39b8d2', shape: 'battery' },
  wing_it: { label: 'READY FOR TAKEOFF?', sky: '#7bb7d1', ground: '#e0a64d', shape: 'shuttle' },
  glass_half: { label: 'A MATTER OF PERSPECTIVE', sky: '#44345b', ground: '#bd8bdb', shape: 'glass' },
  singularity_2026: { label: 'A PAINTERLY SPACE ADVENTURE', sky: '#102844', ground: '#397eaa', shape: 'singularity' },
  biscuit_2026: { label: 'A LITTLE HERO WITH A BIG HEART', sky: '#e8bd82', ground: '#9b704d', shape: 'biscuit' },
  tag_team_2024: { label: 'FRIENDS IN FULL COLOR', sky: '#25405c', ground: '#ef8952', shape: 'tagteam' },
  daily_dweebs_2017: { label: 'THE DAILY DOG DAYS', sky: '#e6b56e', ground: '#9d6042', shape: 'dweebs' },
};

function SceneArt({ shape, accent }: { shape: string; accent: string }) {
  const stroke = '#fff';
  switch (shape) {
    case 'city':
      return <><path d="M0 255 28 255V170h34v85h19V125h48v130h22V92h45v163h25V150h35v105h44v145H0Z" fill="#101b2b" /><path d="M145 92v163m-92-85v85m112-115v115" stroke={accent} strokeWidth="3" /><path d="M0 275H300" stroke={stroke} strokeOpacity=".55" /><circle cx="228" cy="78" r="27" fill={accent} opacity=".7" /></>;
    case 'dragon':
      return <><path d="M0 285 52 190l43 44 52-115 54 112 42-52 57 106v115H0Z" fill="#263f55" /><path d="M68 170q28-78 92-54l35 30-42 8-16 34-21-25-31 20Z" fill={accent} /><path d="M148 153q44-72 82-39l-25 25 35 17-56 8-23 30Z" fill="#d8a36b" /><circle cx="187" cy="144" r="4" fill="#151515" /></>;
    case 'detective':
      return <><circle cx="220" cy="115" r="48" fill="#d7c18d" opacity=".25" /><path d="M0 285h300v115H0Z" fill="#101c24" /><path d="M100 215q8-85 54-85t54 85l-14 85h-82Z" fill="#17232b" /><path d="m94 154 61-42 62 42-13 18h-98Z" fill={accent} /><path d="M139 192h32" stroke={stroke} strokeWidth="4" /></>;
    case 'machine':
      return <><path d="M0 285 50 245 50 110h200v135l50 40v115H0Z" fill="#24323a" /><g fill="none" stroke={accent} strokeWidth="5"><circle cx="150" cy="192" r="72"/><circle cx="150" cy="192" r="42"/><path d="M150 120v144M78 192h144M100 142l100 100m0-100L100 242"/></g><circle cx="150" cy="192" r="15" fill={accent}/></>;
    case 'bunny':
      return <><circle cx="230" cy="85" r="42" fill="#ffe6a4" /><path d="M0 285q75-72 150 0t150 0v115H0Z" fill="#5f914b"/><ellipse cx="150" cy="235" rx="66" ry="76" fill="#eee8d7"/><ellipse cx="119" cy="120" rx="19" ry="73" transform="rotate(-12 119 120)" fill="#eee8d7"/><ellipse cx="166" cy="111" rx="19" ry="78" transform="rotate(12 166 111)" fill="#eee8d7"/><circle cx="132" cy="221" r="6" fill="#202020"/><circle cx="170" cy="221" r="6" fill="#202020"/></>;
    case 'llama':
      return <><path d="M0 280 60 210l50 34 45-70 70 83 75-52v195H0Z" fill="#995c49"/><path d="M124 170q-15-35 3-68l18-50 17 6-8 58q32 27 26 72l-9 73h-45Z" fill="#e9d4ad"/><path d="M138 76 130 34l15 17 15-22 7 46Z" fill="#e9d4ad"/><circle cx="157" cy="128" r="4" fill="#282828"/></>;
    case 'cosmos':
      return <><circle cx="150" cy="175" r="96" fill={accent} opacity=".25"/><circle cx="150" cy="175" r="68" fill="none" stroke={stroke} strokeOpacity=".6" strokeWidth="2"/><path d="M0 290q65-50 120 0t180 0v110H0Z" fill="#20203b"/><path d="M35 85 44 60m-12 13 24-5M250 210l10-25m-17 12 24-4" stroke={stroke} strokeWidth="3"/><circle cx="150" cy="175" r="28" fill={accent}/></>;
    case 'agent':
      return <><path d="M0 290h300v110H0Z" fill="#18232c"/><path d="M83 155q67-70 134 0l-14 30H97Z" fill={accent}/><path d="M112 185h76l-8 94h-60Z" fill="#d7d2c5"/><path d="M125 213h50" stroke="#263b49" strokeWidth="7"/><circle cx="150" cy="168" r="45" fill="#d6a77c"/><path d="M105 157q45-70 90 0l-8 10h-75Z" fill="#18232c"/></>;
    case 'forest':
      return <><path d="M0 300 40 120l45 180 37-225 48 225 45-200 44 200 41-165v165H0Z" fill="#173e35"/><circle cx="146" cy="215" r="35" fill={accent}/><circle cx="120" cy="206" r="8" fill="#e8f1c7"/><circle cx="171" cy="206" r="8" fill="#e8f1c7"/><path d="M125 233q22 20 43 0" stroke="#173e35" strokeWidth="5" fill="none"/></>;
    case 'moon':
      return <><circle cx="210" cy="105" r="58" fill="#d9d9d2"/><path d="M0 275 70 225l55 35 60-80 115 95v125H0Z" fill="#171a22"/><path d="M95 270q55-80 110 0v90H95Z" fill="#090b10"/><circle cx="145" cy="290" r="5" fill={accent}/></>;
    case 'press':
      return <><path d="M35 90h230v220H35Z" fill="#f0e0bf"/><path d="M55 115h190M55 135h140M55 165h190M55 185h190M55 205h120M55 225h190" stroke="#344357" strokeWidth="5"/><path d="M75 245h150v48H75Z" fill={accent}/><path d="M0 310h300v90H0Z" fill="#18243a"/></>;
    case 'reel':
      return <><circle cx="150" cy="190" r="112" fill="none" stroke={accent} strokeWidth="20"/><circle cx="150" cy="190" r="65" fill="none" stroke={stroke} strokeOpacity=".6" strokeWidth="4"/><circle cx="150" cy="190" r="20" fill={accent}/><path d="M150 78v224M38 190h224M70 110l160 160m0-160L70 270" stroke={stroke} strokeOpacity=".45" strokeWidth="3"/></>;
    case 'mountain':
      return <><path d="M0 280 82 135l43 67 55-115 120 193v120H0Z" fill="#54765f"/><path d="m180 87 28 70-28-17-24 18Z" fill="#f0e9d4"/><path d="M0 315q80-55 150 0t150 0v85H0Z" fill="#3e654f"/><circle cx="65" cy="95" r="35" fill="#f2d7a0" opacity=".8"/></>;
    case 'coffee':
      return <><circle cx="220" cy="115" r="55" fill="#d8a06b" opacity=".25"/><path d="M80 170h125v115q-60 70-125 0Z" fill="#f1d2ad"/><path d="M205 195h30q30 48-30 58" fill="none" stroke="#f1d2ad" strokeWidth="14"/><path d="M95 185h95v60H95Z" fill="#68412f"/><path d="M112 145q-15-35 7-45m30 45q-15-35 7-45" stroke="#fff" strokeOpacity=".7" strokeWidth="5" fill="none"/></>;
    case 'battery':
      return <><rect x="88" y="105" width="124" height="190" rx="12" fill="#15202b" stroke={accent} strokeWidth="8"/><path d="M128 85h44v20h-44Z" fill={accent}/><path d="m160 132-38 74h30l-12 55 51-83h-32l16-46Z" fill={accent}/><path d="M0 310h300" stroke={stroke} strokeOpacity=".3" strokeWidth="3"/></>;
    case 'shuttle':
      return <><path d="m150 72 48 155-48 48-48-48Z" fill="#f1eee3"/><path d="m102 225-55 72 75-28m76-44 55 72-75-28" fill={accent}/><path d="M150 72v203" stroke="#667d91" strokeWidth="5"/><circle cx="150" cy="180" r="13" fill="#73c6dc"/><path d="M125 300q25 35 50 0l-25 90Z" fill="#e58d3b"/></>;
    case 'singularity':
      return <><circle cx="218" cy="118" r="76" fill="#d9b7f4" opacity=".22"/><circle cx="218" cy="118" r="48" fill="none" stroke="#e6d6ff" strokeOpacity=".7" strokeWidth="2"/><path d="M0 270Q55 210 112 258T220 248T300 260V400H0Z" fill="#193b60"/><path d="M0 315Q80 270 150 315T300 300V400H0Z" fill="#245a78"/><path d="M76 208q-18-28 4-47 24-18 42 8 15 24-8 43-21 16-38-4Z" fill="#f3d6a2"/><circle cx="99" cy="187" r="5" fill="#1b2b43"/><path d="M68 211q-20 15-18 36m78-34q18 13 17 31" fill="none" stroke="#f3d6a2" strokeWidth="7" strokeLinecap="round"/><path d="M30 120q40-36 78-8m118 105q35-26 62-6" fill="none" stroke="#b5e7ff" strokeOpacity=".7" strokeWidth="2"/><circle cx="45" cy="70" r="3" fill="#fff"/><circle cx="160" cy="55" r="4" fill="#fff"/><circle cx="270" cy="205" r="3" fill="#fff"/></>;
    case 'tagteam':
      return <><path d="M0 285 65 215l54 40 58-95 62 80 61-45v105H0Z" fill="#274d67"/><circle cx="105" cy="160" r="48" fill="#f2c18b"/><circle cx="198" cy="160" r="48" fill="#e6a2b4"/><path d="M70 220q35-42 70 0m22 0q35-42 70 0" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round"/><path d="M30 85 70 60m160 35 35-25" stroke="#fff" strokeWidth="5" strokeLinecap="round"/></>;
    case 'dweebs':
      return <><circle cx="225" cy="92" r="48" fill="#ffe2a3"/><path d="M0 290q70-60 145 0t155 0v110H0Z" fill="#9c6745"/><ellipse cx="150" cy="235" rx="72" ry="58" fill="#d6a66e"/><circle cx="125" cy="218" r="8" fill="#262626"/><circle cx="174" cy="218" r="8" fill="#262626"/><ellipse cx="150" cy="242" rx="14" ry="10" fill="#35251e"/><path d="M120 260q30 25 60 0" fill="none" stroke="#35251e" strokeWidth="5" strokeLinecap="round"/><path d="M95 190q-45-30-40 20m150-20q45-30 40 20" fill="none" stroke="#d6a66e" strokeWidth="16" strokeLinecap="round"/></>;
    case 'biscuit':
      return <><circle cx="225" cy="95" r="48" fill="#ffe4a6" opacity=".8"/><path d="M0 290q75-55 150 0t150 0v110H0Z" fill="#82634c"/><ellipse cx="150" cy="235" rx="72" ry="60" fill="#c99561"/><path d="M95 202q-40-55-57-12l24 55m143-43q40-55 57-12l-24 55" fill="#c99561"/><circle cx="125" cy="220" r="7" fill="#29221c"/><circle cx="175" cy="220" r="7" fill="#29221c"/><ellipse cx="150" cy="245" rx="14" ry="9" fill="#392820"/><path d="M132 260q18 16 36 0" stroke="#392820" strokeWidth="4" fill="none" strokeLinecap="round"/></>;
    case 'glass':
      return <><path d="M95 95h110l-12 170q-43 40-86 0Z" fill="none" stroke={stroke} strokeWidth="8"/><path d="M100 190h100l-8 75q-42 40-84 0Z" fill={accent} opacity=".7"/><path d="M0 310h300" stroke={stroke} strokeOpacity=".35" strokeWidth="3"/></>;
    default:
      return <><circle cx="150" cy="180" r="100" fill="none" stroke={accent} strokeWidth="3"/><path d="M0 290 150 100l150 190v110H0Z" fill={accent} opacity=".22"/></>;
  }
}

export function PosterArtwork({ item, variant = 'poster', className = '', priority = false }: PosterArtworkProps) {
  const isBackdrop = variant === 'backdrop';
  const art = ART[item.id] ?? {
    label: item.genres.slice(0, 2).join(' / ').toUpperCase(),
    sky: '#202b3a',
    ground: item.accentHex,
    shape: item.posterMotif,
  };
  const posterUrl = resolvePosterUrl(item.posterUrl) ?? resolvePosterUrl(item.backdropUrl);
  const style = {
    '--poster-accent': item.accentHex,
    backgroundImage: `linear-gradient(180deg, ${art.sky} 0%, ${art.sky} 44%, ${art.ground} 100%)`,
  } as CSSProperties;

  return (
    <div
      role="img"
      aria-label={`${item.title} — ${posterUrl ? 'poster' : 'illustrated placeholder'}, ${item.releaseYear}`}
      className={`relative isolate h-full w-full overflow-hidden ${className}`}
      style={style}
    >
      {posterUrl ? (
        <img
          src={posterUrl}
          alt={`Poster for ${item.title}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={(event) => {
            // Hide a missing remote image; the CSS background remains as a neutral fallback.
            event.currentTarget.style.display = 'none';
          }}
          className="absolute inset-0 z-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 z-0">
          <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden="true">
            <defs>
              <linearGradient id={`posterShade-${item.id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#000" stopOpacity=".02" />
                <stop offset="65%" stopColor="#000" stopOpacity=".12" />
                <stop offset="100%" stopColor="#000" stopOpacity=".9" />
              </linearGradient>
            </defs>
            <SceneArt shape={art.shape} accent={item.accentHex} />
            <rect width="300" height="400" fill={`url(#posterShade-${item.id})`} />
            <path d="M18 18h264v364H18Z" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1" />
            <path d="M30 50h52" stroke={item.accentHex} strokeWidth="3" />
            <text x="30" y="38" fill="#fff" fillOpacity=".78" fontSize="8" letterSpacing="2">{item.studio.toUpperCase().slice(0, 28)}</text>
            <text x="270" y="38" fill="#fff" fillOpacity=".8" fontSize="10" textAnchor="end">{item.releaseYear}</text>
            <text x="30" y="310" fill={item.accentHex} fontSize="8" fontWeight="700" letterSpacing="2">{art.label}</text>
            <text x="30" y="344" fill="#fff" fontSize={item.title.length > 22 ? '17' : '22'} fontWeight="900">{item.title.length > 26 ? item.title.slice(0, 25) + '…' : item.title}</text>
            <text x="30" y="363" fill="#fff" fillOpacity=".72" fontSize="8" letterSpacing="1.2">{item.genres.slice(0, 2).join('  •  ').toUpperCase()}</text>
            <rect x="30" y="375" width="42" height="3" fill={item.accentHex} />
          </svg>
        </div>
      )}
      {isBackdrop && <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/10 to-transparent" />}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-white/[0.04]" />
    </div>
  );
}
