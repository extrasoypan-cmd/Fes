import { useState } from 'react';
import { RotateCcw, Share2, Volume2, VolumeX } from 'lucide-react';
import {
  COMMUNITY_LINE,
  CREATOR_BADGE,
  CREATOR_CREDIT,
  FULL_MESSAGE,
  MAIN_SUBTITLE,
  MAIN_TITLE,
} from '../utils/share';

interface FestiveFallbackProps {
  reason?: 'webgl' | 'error';
  isMuted?: boolean;
  onToggleAudio?: () => void;
  onOpenShare?: () => void;
  onRetry?: () => void;
}

const ARTWORK_URL = `${import.meta.env.BASE_URL}assets/aistudio/file_000000005eb891f5bbf826260bed0ab7_4ba5157b.png`;

export function FestiveFallback({
  reason = 'webgl',
  isMuted = true,
  onToggleAudio,
  onOpenShare,
  onRetry,
}: FestiveFallbackProps) {
  const [imageHidden, setImageHidden] = useState(false);

  return (
    <div
      className="fixed inset-0 z-30 flex flex-col items-center justify-center overflow-y-auto bg-[#070d1c] p-6 text-center text-[#f0f5ff]"
      data-testid="fes-fallback"
      data-fallback-reason={reason}
      role="region"
      aria-label="Felicitación navideña F.E.S"
    >
      {!imageHidden && (
        <img
          src={ARTWORK_URL}
          alt="F.E.S Navidad — personaje oficial con gorro de Santa Claus, bufanda roja y verde, chaleco negro F.E.S, autos decorados, árbol y muñeco de nieve"
          className="fixed inset-0 h-full w-full object-cover object-top opacity-60"
          onError={() => setImageHidden(true)}
        />
      )}
      <div
        className="fixed inset-0 bg-gradient-to-t from-[#040812]/95 via-[#040812]/60 to-[#040812]/80"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex max-w-lg flex-col items-center">
        <p className="font-display text-sm font-bold tracking-[0.26em] text-[#f5c056]">
          F.E.S
        </p>

        {!imageHidden && (
          <div className="mt-4 w-full max-w-sm overflow-hidden rounded-2xl border border-[#f5c056]/40 bg-[#070f20]/80 shadow-2xl">
            <img
              src={ARTWORK_URL}
              alt="F.E.S Navidad"
              className="aspect-[3/2] w-full object-cover object-top"
              onError={() => setImageHidden(true)}
            />
          </div>
        )}

        <h1 className="mt-5 font-display text-3xl sm:text-5xl font-bold tracking-[0.12em] text-[#fdf8ec] festive-title-glow leading-tight">
          {MAIN_TITLE}
        </h1>
        <p className="mt-2 font-display text-sm sm:text-base font-semibold tracking-[0.18em] text-[#f5c056] festive-subtitle-shadow">
          {MAIN_SUBTITLE}
        </p>
        <p className="mt-4 text-sm sm:text-base font-medium text-[#fdf8ec]">
          {FULL_MESSAGE}
        </p>
        <p className="mt-1 text-xs sm:text-sm text-[#d6e3f8]">
          {COMMUNITY_LINE}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-[#0b152a]/85 px-4 py-2 text-xs font-semibold text-[#f0f5ff] transition-colors hover:border-[#f5c056]/60 hover:bg-[#132242] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
            >
              <RotateCcw className="h-4 w-4 text-[#f5c056]" aria-hidden="true" />
              <span>Reintentar 3D</span>
            </button>
          )}

          {onToggleAudio && (
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={!isMuted}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-[#0b152a]/85 px-4 py-2 text-xs font-semibold text-[#f0f5ff] transition-colors hover:border-[#f5c056]/60 hover:bg-[#132242] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
            >
              {isMuted ? (
                <>
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                  <span>Sonido</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-[#f5c056]" aria-hidden="true" />
                  <span>Silenciar</span>
                </>
              )}
            </button>
          )}

          {onOpenShare && (
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#c82333] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#dc2c3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Compartir</span>
            </button>
          )}
        </div>

        <p className="mt-6 text-xs font-semibold tracking-[0.18em] text-[#f5c056]">
          {CREATOR_BADGE}
          <span className="mx-2 text-white/40" aria-hidden="true">·</span>
          <span className="tracking-normal font-medium text-[#f0f5ff]">{CREATOR_CREDIT}</span>
        </p>
      </div>
    </div>
  );
}
