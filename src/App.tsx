import { useCallback, useEffect, useRef, useState } from 'react';
import { ChristmasAudioEngine } from './audio/christmasAudio';
import { FesSceneEngine, type EngineSnapshot } from './scene/FesSceneEngine';
import type { SnowIntensity } from './scene/timeline';
import { IntroOverlay } from './components/IntroOverlay';
import { MainOverlay } from './components/MainOverlay';
import { ShareModal } from './components/ShareModal';
import {
  COMMUNITY_LINE,
  CREATOR_BADGE,
  CREATOR_CREDIT,
  MAIN_SUBTITLE,
  MAIN_TITLE,
} from './utils/share';

const INITIAL_SNAPSHOT: EngineSnapshot = {
  elapsed: 0,
  progress: 0,
  sceneId: 1,
  sceneLabel: 'Noche nevada',
  isComplete: false,
  titleOpacity: 0,
  creditsOpacity: 0,
  curtainOpacity: 1,
};

function checkAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FesSceneEngine | null>(null);
  const audioRef = useRef<ChristmasAudioEngine | null>(null);

  const [snapshot, setSnapshot] = useState<EngineSnapshot>(() =>
    checkAutostart()
      ? {
          ...INITIAL_SNAPSHOT,
          progress: 1,
          sceneId: 6,
          sceneLabel: 'Comunidad F.E.S',
          isComplete: true,
          titleOpacity: 1,
          creditsOpacity: 1,
          curtainOpacity: 0,
        }
      : INITIAL_SNAPSHOT,
  );
  const [snowIntensity, setSnowIntensity] = useState<SnowIntensity>('media');
  const [isMuted, setIsMuted] = useState(true);
  const [shareOpen, setShareOpen] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Mount Three.js scene and audio engine strictly once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    audioRef.current = new ChristmasAudioEngine();

    try {
      const engine = new FesSceneEngine({
        container,
        startComplete: checkAutostart(),
        initialSnowIntensity: 'media',
        onSnapshot: (next) => setSnapshot(next),
        onContextLost: () => setWebglFailed(true),
        onContextRestored: () => setWebglFailed(false),
      });
      engineRef.current = engine;
    } catch {
      setWebglFailed(true);
    }

    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio) return;
    const playing = await audio.toggle();
    setIsMuted(!playing);
  }, []);

  const handleSkipIntro = useCallback(() => {
    engineRef.current?.skipIntro();
  }, []);

  const handleReplay = useCallback(() => {
    engineRef.current?.replayIntro();
  }, []);

  const handleChangeSnow = useCallback((intensity: SnowIntensity) => {
    setSnowIntensity(intensity);
    engineRef.current?.setSnowIntensity(intensity);
  }, []);

  const handleSnowBurst = useCallback(() => {
    engineRef.current?.triggerSnowBurst(0, 2.7, 1.15);
  }, []);

  return (
    <main
      className="relative h-full w-full overflow-hidden bg-[#070d1c]"
      data-state={snapshot.isComplete ? 'ready' : 'intro'}
      data-scene={snapshot.sceneId}
    >
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
        aria-label="Escena 3D navideña interactiva de F.E.S"
      />

      {/* Graceful fallback if WebGL is unavailable */}
      {webglFailed && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#070d1c] p-6 text-center">
          <img
            src={`${import.meta.env.BASE_URL}assets/aistudio/file_000000005eb891f5bbf826260bed0ab7_4ba5157b.png`}
            alt="F.E.S Navidad"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040812]/92 via-[#040812]/55 to-[#040812]/80" />
          <div className="relative z-10">
            <p className="font-display text-sm tracking-[0.22em] text-[#f5c056]">F.E.S</p>
            <h1 className="mt-2 font-display text-4xl font-bold tracking-[0.12em] text-[#fdf8ec] festive-title-glow">
              {MAIN_TITLE}
            </h1>
            <p className="mt-2 font-display text-base tracking-[0.18em] text-[#f5c056]">
              {MAIN_SUBTITLE}
            </p>
            <p className="mt-6 max-w-md text-sm text-[#e4ecf8]">{COMMUNITY_LINE}</p>
            <p className="mt-2 text-xs font-semibold tracking-[0.18em] text-[#f5c056]">
              {CREATOR_BADGE} · {CREATOR_CREDIT}
            </p>
          </div>
        </div>
      )}

      {/* Semantic UI Overlays */}
      {!webglFailed && !snapshot.isComplete && (
        <IntroOverlay
          snapshot={snapshot}
          isMuted={isMuted}
          onToggleAudio={handleToggleAudio}
          onSkip={handleSkipIntro}
        />
      )}

      {!webglFailed && snapshot.isComplete && (
        <MainOverlay
          isMuted={isMuted}
          snowIntensity={snowIntensity}
          onReplay={handleReplay}
          onToggleAudio={handleToggleAudio}
          onChangeSnowIntensity={handleChangeSnow}
          onSnowBurst={handleSnowBurst}
          onOpenShare={() => setShareOpen(true)}
        />
      )}

      <ShareModal isOpen={shareOpen} onClose={() => setShareOpen(false)} />
    </main>
  );
}
