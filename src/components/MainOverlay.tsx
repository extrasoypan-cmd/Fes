import { useEffect, useState } from 'react';
import {
  RotateCcw,
  Share2,
  Snowflake,
  Sparkles,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { SNOW_PRESETS, type SnowIntensity } from '../scene/timeline';
import {
  COMMUNITY_LINE,
  CREATOR_BADGE,
  CREATOR_CREDIT,
  MAIN_SUBTITLE,
  MAIN_TITLE,
} from '../utils/share';
import { FesCrest } from './FesCrest';

interface MainOverlayProps {
  isMuted: boolean;
  snowIntensity: SnowIntensity;
  onReplay: () => void;
  onToggleAudio: () => void;
  onChangeSnowIntensity: (intensity: SnowIntensity) => void;
  onSnowBurst: () => void;
  onOpenShare: () => void;
}

const SNOW_OPTIONS: SnowIntensity[] = ['suave', 'media', 'tormenta'];

export function MainOverlay({
  isMuted,
  snowIntensity,
  onReplay,
  onToggleAudio,
  onChangeSnowIntensity,
  onSnowBurst,
  onOpenShare,
}: MainOverlayProps) {
  const [controlsOpen, setControlsOpen] = useState(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Measured top & bottom scrims ensuring WCAG AA contrast over snowy night */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-44 bg-gradient-to-b from-[#040812]/92 via-[#040812]/55 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#040812]/90 via-[#040812]/48 to-transparent"
        aria-hidden="true"
      />

      {/* Top Celebration Banner (leaves central 3D character, cars, tree & snowman unobstructed) */}
      <header className="relative z-20 flex flex-col items-center px-4 pt-3.5 text-center md:px-8 md:pt-5">
        <div className="mb-1 flex w-full max-w-6xl items-center justify-between gap-3">
          <FesCrest compact />
          <p className="hidden sm:block text-xs font-medium text-[#e4ecf8] festive-subtitle-shadow">
            {COMMUNITY_LINE}
          </p>
          <span className="text-[11px] font-semibold tracking-[0.14em] text-[#f5c056] festive-subtitle-shadow whitespace-nowrap shrink-0">
            {CREATOR_CREDIT}
          </span>
        </div>

        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[0.12em] text-[#fffaf0] festive-title-glow leading-tight text-balance">
          {MAIN_TITLE}
        </h1>
        <p className="mt-1 font-display text-xs sm:text-base md:text-lg font-semibold tracking-[0.22em] text-[#f5c056] festive-subtitle-shadow">
          {MAIN_SUBTITLE}
        </p>
      </header>

      {/* Bottom Interactive Dock + Persistent Creator Attribution */}
      <div className="relative z-20 flex flex-col items-center gap-1.5 px-2.5 pb-2.5 md:px-6 md:pb-4">
        {/* Subtle collapse/expand tab attached directly above the unified bottom dock */}
        <button
          type="button"
          onClick={() => setControlsOpen((prev) => !prev)}
          aria-expanded={controlsOpen}
          className="pointer-events-auto inline-flex min-h-[28px] items-center gap-1.5 rounded-t-lg border border-b-0 border-white/15 bg-[#070d1c]/88 px-3 py-0.5 text-[11px] font-medium text-[#dce7f7] transition-colors hover:bg-[#101c36] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
        >
          {controlsOpen ? (
            <>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
              <span>Ocultar controles</span>
            </>
          ) : (
            <>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
              <span>Mostrar controles</span>
            </>
          )}
        </button>

        {/* Single Unified Collapsible Control Dock (compact on Android, single-row on desktop) */}
        {controlsOpen && (
          <nav
            aria-label="Controles de la experiencia navideña"
            className="pointer-events-auto w-full max-w-[920px] rounded-xl border border-white/15 bg-[#070d1c]/88 p-1.5 md:p-2 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5 md:gap-2">
              {/* Replay Introduction */}
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex min-h-[38px] md:min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 md:px-3.5 py-1.5 text-[11px] md:text-xs font-semibold text-[#f0f5ff] transition-colors hover:border-[#f5c056]/60 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#f5c056]" aria-hidden="true" />
                <span>Ver animación</span>
              </button>

              {/* Interactive Snow Intensity Selector */}
              <div
                className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-[#0b162d] p-0.5"
                role="group"
                aria-label="Intensidad de nieve"
              >
                <Snowflake className="mx-1 h-3.5 w-3.5 text-[#a9c6f0] shrink-0" aria-hidden="true" />
                {SNOW_OPTIONS.map((opt) => {
                  const active = snowIntensity === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChangeSnowIntensity(opt)}
                      aria-pressed={active}
                      className={`min-h-[32px] md:min-h-[34px] rounded-md px-2 md:px-2.5 py-1 text-[11px] md:text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5c056] ${
                        active
                          ? 'bg-[#f5c056] text-[#070d1c] font-semibold'
                          : 'text-[#c9d7ee] hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {SNOW_PRESETS[opt].label}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Snow Sparkle Burst */}
              <button
                type="button"
                onClick={onSnowBurst}
                className="inline-flex min-h-[38px] md:min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 md:px-3.5 py-1.5 text-[11px] md:text-xs font-semibold text-[#f0f5ff] transition-colors hover:border-[#f5c056]/60 hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056] whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#f5c056]" aria-hidden="true" />
                <span>Nieve</span>
              </button>

              {/* Sound On / Off */}
              <button
                type="button"
                onClick={onToggleAudio}
                aria-pressed={!isMuted}
                className={`inline-flex min-h-[38px] md:min-h-[40px] items-center gap-1.5 rounded-lg border px-2.5 md:px-3.5 py-1.5 text-[11px] md:text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056] ${
                  !isMuted
                    ? 'border-[#f5c056]/70 bg-[#f5c056]/18 text-[#ffe6a8]'
                    : 'border-white/15 bg-white/5 text-[#f0f5ff] hover:bg-white/12'
                }`}
              >
                {isMuted ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sonido</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-[#f5c056]" aria-hidden="true" />
                    <span>Silenciar</span>
                  </>
                )}
              </button>

              {/* Primary Share Action */}
              <button
                type="button"
                onClick={onOpenShare}
                className="inline-flex min-h-[38px] md:min-h-[40px] items-center gap-1.5 rounded-lg bg-[#c82333] px-3 md:px-4 py-1.5 text-[11px] md:text-xs font-semibold text-white transition-colors hover:bg-[#dc2c3d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056] whitespace-nowrap shrink-0"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Compartir</span>
              </button>
            </div>
          </nav>
        )}

        {/* Quiet Always-Visible Creator & Hint Footer */}
        <footer className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-center text-[10px] sm:text-[11px] text-[#dce7f7] festive-subtitle-shadow">
          <span className="font-semibold tracking-[0.18em] text-[#f5c056]">{CREATOR_BADGE}</span>
          <span aria-hidden="true" className="text-white/35">·</span>
          <span>{COMMUNITY_LINE}</span>
          <span aria-hidden="true" className="hidden md:inline text-white/35">·</span>
          <span className="hidden md:inline text-[#d8e4f7]/80">Toca la nieve o arrastra para girar</span>
        </footer>
      </div>
    </div>
  );
}
