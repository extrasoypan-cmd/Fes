import { Volume2, VolumeX, SkipForward } from 'lucide-react';
import type { EngineSnapshot } from '../scene/FesSceneEngine';
import {
  COMMUNITY_LINE,
  CREATOR_BADGE,
  CREATOR_CREDIT,
  MAIN_SUBTITLE,
  MAIN_TITLE,
} from '../utils/share';
import { FesCrest } from './FesCrest';

interface IntroOverlayProps {
  snapshot: EngineSnapshot;
  isMuted: boolean;
  onToggleAudio: () => void;
  onSkip: () => void;
}

export function IntroOverlay({
  snapshot,
  isMuted,
  onToggleAudio,
  onSkip,
}: IntroOverlayProps) {
  const { sceneId, sceneLabel, progress, titleOpacity, creditsOpacity, curtainOpacity } = snapshot;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Dark opening curtain fading smoothly into the snowy night scene */}
      {curtainOpacity > 0.01 && (
        <div
          className="fixed inset-0 bg-[#040812] pointer-events-none"
          style={{ opacity: curtainOpacity }}
          aria-hidden="true"
        />
      )}

      {/* Subtle top scrim for clean legibility */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-32 bg-gradient-to-b from-[#040812]/75 to-transparent"
        aria-hidden="true"
      />
      {/* Subtle bottom scrim for credits and progress */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#040812]/80 to-transparent"
        aria-hidden="true"
      />

      {/* Top Navigation Row */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-5 pt-4 md:px-8 md:pt-6 pointer-events-auto">
        <FesCrest compact />
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-label={isMuted ? 'Activar música navideña' : 'Silenciar música navideña'}
            aria-pressed={!isMuted}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#070d1c]/75 text-[#f0f5ff] transition-colors hover:bg-[#101c36] hover:border-[#f5c056]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056]"
          >
            {isMuted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5 text-[#f5c056]" />}
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-[#070d1c]/80 px-4 py-2 text-xs font-semibold tracking-wide text-[#f0f5ff] transition-colors hover:border-[#f5c056]/60 hover:bg-[#111e38] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5c056] whitespace-nowrap shrink-0"
          >
            <span>Saltar introducción</span>
            <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Scene 5 Elegant Headline in upper-center band so F.E.S character remains unobstructed */}
      <div
        className="relative z-20 mx-auto -mt-auto mb-auto pt-3 md:pt-2 max-w-3xl px-6 text-center pointer-events-none"
        style={{
          opacity: titleOpacity,
          transform: `translateY(${(1 - titleOpacity) * 16}px)`,
          transition: 'opacity 180ms linear, transform 180ms linear',
        }}
        aria-hidden={titleOpacity < 0.05}
      >
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl font-bold tracking-[0.12em] text-[#fdf8ec] festive-title-glow leading-tight text-balance">
          {MAIN_TITLE}
        </h1>
        <p className="mt-2 font-display text-sm sm:text-lg md:text-xl font-semibold tracking-[0.2em] text-[#f5c056] festive-subtitle-shadow">
          {MAIN_SUBTITLE}
        </p>
      </div>

      {/* Bottom Cinematic Caption, Scene 6 Credits & Progress Hairline */}
      <footer className="relative z-20 px-5 pb-5 md:px-8 md:pb-7">
        {/* Scene 6 Credits */}
        <div
          className="mb-3.5 text-center"
          style={{
            opacity: creditsOpacity,
            transform: `translateY(${(1 - creditsOpacity) * 12}px)`,
            transition: 'opacity 180ms linear, transform 180ms linear',
          }}
          aria-hidden={creditsOpacity < 0.05}
        >
          <p className="text-xs sm:text-sm font-medium text-[#e4ecf8] festive-subtitle-shadow">
            {COMMUNITY_LINE}
          </p>
          <p className="mt-1 text-[11px] font-semibold tracking-[0.22em] text-[#f5c056] festive-subtitle-shadow">
            {CREATOR_BADGE}
            <span className="mx-2 text-white/45" aria-hidden="true">·</span>
            <span className="tracking-normal font-medium text-[#f0f5ff]">{CREATOR_CREDIT}</span>
          </p>
        </div>

        {/* Minimal Chapter Metadata & Thin Timeline Progress */}
        <div className="mx-auto max-w-xl">
          <div className="mb-2 flex items-center justify-between text-xs text-[#c7d5ec] tabular-nums festive-subtitle-shadow">
            <span>Escena {sceneId} de 6</span>
            <span aria-hidden="true" className="text-white/30">·</span>
            <span className="ml-auto font-medium text-[#f0f5ff]">{sceneLabel}</span>
          </div>
          <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/15" aria-hidden="true">
            <div
              className="h-full origin-left bg-[#f5c056] transition-transform duration-150 ease-linear"
              style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }}
            />
          </div>
        </div>
      </footer>
    </div>
  );
}
