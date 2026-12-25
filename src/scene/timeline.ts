export type SceneId = 1 | 2 | 3 | 4 | 5 | 6;

export type SnowIntensity = 'suave' | 'media' | 'tormenta';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface TimelineSample {
  elapsed: number;
  duration: number;
  progress: number;
  sceneId: SceneId;
  sceneLabel: string;
  isComplete: boolean;
  cameraPos: Vec3;
  cameraLookAt: Vec3;
  cameraFov: number;
  /** 0..1 overall ambient darkness-to-lit ramp */
  lightReveal: number;
  /** 0..1 warm string lights & tree sparkle ramp */
  festiveGlow: number;
  /** Character Z coordinate along the courtyard path */
  characterZ: number;
  /** 0..1 walk stride amplitude */
  walkAmplitude: number;
  /** 0..1 arm wave raise factor */
  waveFactor: number;
  /** 0..1 scarf wind intensity */
  windFactor: number;
  /** 0..1 opacity for Scene 5 headline */
  titleOpacity: number;
  /** 0..1 opacity for Scene 6 creator credit */
  creditsOpacity: number;
  /** 0..1 dark intro vignette curtain opacity (fades quickly from 1 -> 0) */
  curtainOpacity: number;
}

export const INTRO_DURATION = 16.5;

export const SCENE_BOUNDARIES: ReadonlyArray<{
  id: SceneId;
  start: number;
  end: number;
  label: string;
}> = [
  { id: 1, start: 0, end: 2.6, label: 'Noche nevada' },
  { id: 2, start: 2.6, end: 5.8, label: 'Plaza navideña' },
  { id: 3, start: 5.8, end: 9.2, label: 'Llega F.E.S' },
  { id: 4, start: 9.2, end: 12.2, label: 'Un saludo especial' },
  { id: 5, start: 12.2, end: 14.8, label: 'Feliz Navidad' },
  { id: 6, start: 14.8, end: INTRO_DURATION, label: 'Comunidad F.E.S' },
];

export const SNOW_PRESETS: Record<
  SnowIntensity,
  { label: string; speedMultiplier: number; windMultiplier: number; opacity: number; activeRatio: number }
> = {
  suave: {
    label: 'Suave',
    speedMultiplier: 0.55,
    windMultiplier: 0.5,
    opacity: 0.62,
    activeRatio: 0.48,
  },
  media: {
    label: 'Media',
    speedMultiplier: 1.0,
    windMultiplier: 1.0,
    opacity: 0.85,
    activeRatio: 0.82,
  },
  tormenta: {
    label: 'Intensa',
    speedMultiplier: 1.75,
    windMultiplier: 2.25,
    opacity: 1.0,
    activeRatio: 1.0,
  },
};

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function getSceneAtTime(elapsed: number): { id: SceneId; label: string } {
  const t = Math.max(0, Math.min(elapsed, INTRO_DURATION));
  for (const scene of SCENE_BOUNDARIES) {
    if (t >= scene.start && t < scene.end) {
      return { id: scene.id, label: scene.label };
    }
  }
  const last = SCENE_BOUNDARIES[SCENE_BOUNDARIES.length - 1];
  return { id: last.id, label: last.label };
}

/**
 * Evaluates the full 6-scene cinematic choreography at a given timestamp (seconds).
 * Designed as a pure deterministic function so both Three.js and unit tests share it.
 */
export function evaluateTimeline(rawElapsed: number): TimelineSample {
  const elapsed = Math.max(0, Math.min(rawElapsed, INTRO_DURATION));
  const progress = elapsed / INTRO_DURATION;
  const scene = getSceneAtTime(elapsed);
  const isComplete = elapsed >= INTRO_DURATION - 0.001;

  // Camera key poses across the 6 cinematic scenes
  const camS1: Vec3 = { x: 0.4, y: 4.9, z: 18.5 };
  const lookS1: Vec3 = { x: 0.0, y: 2.3, z: -6.5 };

  const camS2: Vec3 = { x: -4.2, y: 3.1, z: 12.2 };
  const lookS2: Vec3 = { x: 0.4, y: 1.9, z: -1.8 };

  const camS3: Vec3 = { x: 2.0, y: 2.0, z: 8.6 };
  const lookS3: Vec3 = { x: 0.0, y: 1.45, z: 0.8 };

  const camS4: Vec3 = { x: -1.45, y: 1.85, z: 6.4 };
  const lookS4: Vec3 = { x: 0.15, y: 1.48, z: 0.4 };

  const camS5: Vec3 = { x: 0.25, y: 1.95, z: 7.2 };
  const lookS5: Vec3 = { x: 0.0, y: 1.6, z: -0.6 };

  const camFinal: Vec3 = { x: 0.0, y: 2.38, z: 9.8 };
  const lookFinal: Vec3 = { x: 0.0, y: 1.65, z: -1.1 };

  let cameraPos: Vec3 = camS1;
  let cameraLookAt: Vec3 = lookS1;
  let cameraFov = 50;

  if (elapsed < 2.6) {
    const t = smootherstep(0, 2.6, elapsed);
    cameraPos = lerpVec3(camS1, { x: -1.2, y: 4.2, z: 16.0 }, t);
    cameraLookAt = lerpVec3(lookS1, { x: 0.2, y: 2.1, z: -4.0 }, t);
    cameraFov = lerp(52, 50, t);
  } else if (elapsed < 5.8) {
    const t = smootherstep(2.6, 5.8, elapsed);
    cameraPos = lerpVec3({ x: -1.2, y: 4.2, z: 16.0 }, camS2, t);
    cameraLookAt = lerpVec3({ x: 0.2, y: 2.1, z: -4.0 }, lookS2, t);
    cameraFov = lerp(50, 48, t);
  } else if (elapsed < 9.2) {
    const t = smootherstep(5.8, 9.2, elapsed);
    cameraPos = lerpVec3(camS2, camS3, t);
    cameraLookAt = lerpVec3(lookS2, lookS3, t);
    cameraFov = lerp(48, 46, t);
  } else if (elapsed < 12.2) {
    const t = smootherstep(9.2, 12.2, elapsed);
    cameraPos = lerpVec3(camS3, camS4, t);
    cameraLookAt = lerpVec3(lookS3, lookS4, t);
    cameraFov = lerp(46, 45, t);
  } else if (elapsed < 14.8) {
    const t = smootherstep(12.2, 14.8, elapsed);
    cameraPos = lerpVec3(camS4, camS5, t);
    cameraLookAt = lerpVec3(lookS4, lookS5, t);
    cameraFov = lerp(45, 44, t);
  } else {
    const t = smootherstep(14.8, INTRO_DURATION, elapsed);
    cameraPos = lerpVec3(camS5, camFinal, t);
    cameraLookAt = lerpVec3(lookS5, lookFinal, t);
    cameraFov = lerp(44, 48, t);
  }

  // Curtain fades smoothly out early in Scene 1 so distant warm lights twinkle right away
  const curtainOpacity = 0.72 * (1 - smoothstep(0.0, 1.8, elapsed));

  // Lighting builds gradually: dim misty night in Scene 1, full illuminated magic from Scene 4 onward
  const lightReveal = 0.28 + 0.37 * smoothstep(0.4, 5.2, elapsed) + 0.35 * smoothstep(8.8, 12.0, elapsed);

  // Festive warm bulbs bloom warmly from Scene 1 onward, peaking in Scene 4-6
  const festiveGlow = 0.35 + 0.35 * smoothstep(1.0, 5.5, elapsed) + 0.3 * smoothstep(9.0, 11.8, elapsed);

  // Character starts back near the illuminated tree (z = -3.6) and walks smoothly forward to z = 0.75
  const walkProgress = smootherstep(5.4, 9.4, elapsed);
  const characterZ = lerp(-3.6, 0.75, walkProgress);

  // Stride amplitude rises during the walk and settles softly when stopping to wave
  const walkAmplitude =
    smoothstep(5.2, 6.0, elapsed) * (1 - smoothstep(8.9, 9.7, elapsed));

  // Right arm lifts smoothly in Scene 4 to wave joyfully at the community
  const waveFactor = smoothstep(9.2, 10.3, elapsed);

  // Wind picks up softly during the character walk so the red-and-green scarf ripples nicely
  const windFactor = 0.45 + 0.45 * smoothstep(5.2, 8.8, elapsed) + 0.1 * Math.sin(elapsed * 0.8);

  // Main headline appears elegantly in Scene 5
  const titleOpacity = smoothstep(12.2, 13.3, elapsed);

  // Credits appear gracefully in Scene 6
  const creditsOpacity = smoothstep(14.7, 15.6, elapsed);

  return {
    elapsed,
    duration: INTRO_DURATION,
    progress,
    sceneId: scene.id,
    sceneLabel: scene.label,
    isComplete,
    cameraPos,
    cameraLookAt,
    cameraFov,
    lightReveal,
    festiveGlow,
    characterZ,
    walkAmplitude,
    waveFactor,
    windFactor,
    titleOpacity,
    creditsOpacity,
    curtainOpacity,
  };
}
