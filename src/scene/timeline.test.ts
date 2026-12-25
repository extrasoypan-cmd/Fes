import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTRO_DURATION,
  evaluateTimeline,
  getSceneAtTime,
  SNOW_PRESETS,
} from './timeline';
import {
  BRAND_NAME,
  FULL_MESSAGE,
  CREATOR_CREDIT,
  buildSharePayload,
  buildCopyText,
} from '../utils/share';

test('timeline stays within the requested 12-18 second cinematic window', () => {
  assert.ok(INTRO_DURATION >= 12 && INTRO_DURATION <= 18);
});

test('getSceneAtTime visits all 6 scenes in order', () => {
  assert.equal(getSceneAtTime(0).id, 1);
  assert.equal(getSceneAtTime(3.2).id, 2);
  assert.equal(getSceneAtTime(7.0).id, 3);
  assert.equal(getSceneAtTime(10.5).id, 4);
  assert.equal(getSceneAtTime(13.5).id, 5);
  assert.equal(getSceneAtTime(15.5).id, 6);
  assert.equal(getSceneAtTime(INTRO_DURATION).id, 6);
});

test('character walks toward camera in Scene 3 and waves starting in Scene 4', () => {
  const beforeWalk = evaluateTimeline(4.5);
  const midWalk = evaluateTimeline(7.5);
  const waving = evaluateTimeline(11.5);

  assert.ok(midWalk.characterZ > beforeWalk.characterZ);
  assert.ok(midWalk.walkAmplitude > 0.5);
  assert.equal(beforeWalk.waveFactor, 0);
  assert.ok(waving.waveFactor > 0.9);
  assert.ok(waving.lightReveal > beforeWalk.lightReveal);
});

test('headline appears in Scene 5 and creator credits appear in Scene 6', () => {
  const s3 = evaluateTimeline(7.0);
  const s5 = evaluateTimeline(13.6);
  const end = evaluateTimeline(INTRO_DURATION);

  assert.equal(s3.titleOpacity, 0);
  assert.equal(s3.creditsOpacity, 0);
  assert.equal(s5.titleOpacity, 1);
  assert.equal(s5.creditsOpacity, 0);
  assert.equal(end.titleOpacity, 1);
  assert.equal(end.creditsOpacity, 1);
  assert.equal(end.isComplete, true);
});

test('curtain fades out during Scene 1 and lighting clamps properly', () => {
  const start = evaluateTimeline(0);
  const afterCurtain = evaluateTimeline(2.4);
  const clampedLow = evaluateTimeline(-10);
  const clampedHigh = evaluateTimeline(999);

  assert.ok(start.curtainOpacity > 0.65 && start.curtainOpacity <= 1);
  assert.equal(afterCurtain.curtainOpacity, 0);
  assert.equal(clampedLow.elapsed, 0);
  assert.equal(clampedHigh.elapsed, INTRO_DURATION);
  assert.equal(clampedHigh.isComplete, true);
});

test('snow presets increase intensity monotonically from suave to tormenta', () => {
  assert.ok(SNOW_PRESETS.suave.speedMultiplier < SNOW_PRESETS.media.speedMultiplier);
  assert.ok(SNOW_PRESETS.media.speedMultiplier < SNOW_PRESETS.tormenta.speedMultiplier);
  assert.ok(SNOW_PRESETS.suave.activeRatio < SNOW_PRESETS.tormenta.activeRatio);
});

test('branding and share helpers preserve F.E.S identity and isaiwayne credit', () => {
  const payload = buildSharePayload('https://comunidad-fes.vercel.app');
  const copyText = buildCopyText(payload);

  assert.equal(BRAND_NAME, 'F.E.S');
  assert.equal(FULL_MESSAGE, 'Feliz Navidad de parte de toda la F.E.S');
  assert.equal(CREATOR_CREDIT, 'Creado por isaiwayne');
  assert.ok(payload.text.includes('F.E.S'));
  assert.ok(payload.text.includes('isaiwayne'));
  assert.ok(copyText.includes('https://comunidad-fes.vercel.app'));
});
