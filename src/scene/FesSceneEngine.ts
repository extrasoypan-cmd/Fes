import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  INTRO_DURATION,
  SNOW_PRESETS,
  type SceneId,
  type SnowIntensity,
  evaluateTimeline,
} from './timeline';
import {
  createChristmasCar,
  createChristmasTree,
  createCourtyardEnvironment,
  createFesCharacter,
  createGiftBox,
  createGiftWrapLibrary,
  createLampPost,
  createSnowman,
} from './models';
import {
  createContactShadowTexture,
  createNightSkyTexture,
  createSnowflakeTexture,
} from './textures';

export interface EngineSnapshot {
  elapsed: number;
  progress: number;
  sceneId: SceneId;
  sceneLabel: string;
  isComplete: boolean;
  titleOpacity: number;
  creditsOpacity: number;
  curtainOpacity: number;
}

export interface EngineOptions {
  container: HTMLElement;
  startComplete?: boolean;
  initialSnowIntensity?: SnowIntensity;
  onSnapshot: (snapshot: EngineSnapshot) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onFatalError?: (error: unknown) => void;
}

interface BurstParticle {
  life: number;
  maxLife: number;
  vx: number;
  vy: number;
  vz: number;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _burstPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.2);
const _burstHit = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class FesSceneEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly isSoftwareGl: boolean;
  private readonly onSnapshot: (snapshot: EngineSnapshot) => void;

  private readonly snowCount = 960;
  private readonly burstCount = 160;
  private readonly snowPositions: Float32Array;
  private readonly snowSpeeds: Float32Array;
  private readonly snowPhases: Float32Array;
  private readonly snowGeo: THREE.BufferGeometry;
  private readonly snowMat: THREE.PointsMaterial;

  private readonly burstPositions: Float32Array;
  private readonly burstMeta: BurstParticle[];
  private readonly burstGeo: THREE.BufferGeometry;
  private readonly burstMat: THREE.PointsMaterial;

  private readonly hemiLight: THREE.HemisphereLight;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly heroFillLight: THREE.PointLight;
  private readonly lampLightLeft: THREE.PointLight;
  private readonly lampLightRight: THREE.PointLight;

  private readonly characterRig: ReturnType<typeof createFesCharacter>;
  private readonly treeRig: ReturnType<typeof createChristmasTree>;
  private readonly courtyard: ReturnType<typeof createCourtyardEnvironment>;
  private readonly lampBulbMats: THREE.MeshStandardMaterial[] = [];
  private readonly disposables: Array<{ dispose: () => void }> = [];

  private elapsed = 0;
  private totalTime = 0;
  private lastTickMs = 0;
  private lastEmitMs = 0;
  private readonly onContextLost?: () => void;
  private readonly onContextRestored?: () => void;
  private readonly onFatalError?: (error: unknown) => void;
  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  private snowIntensity: SnowIntensity = 'media';
  private pointerTargetX = 0;
  private pointerTargetY = 0;
  private orbitYaw = 0;
  private orbitTargetYaw = 0;
  private isDragging = false;
  private lastDragX = 0;
  private dragMoved = false;
  private windGust = 0;
  private currentFov = 48;
  private baseAspectOffsetFov = 0;
  private lastEmittedSceneId: SceneId = 1;
  private lastEmittedComplete = false;

  constructor(options: EngineOptions) {
    this.container = options.container;
    this.onSnapshot = options.onSnapshot;
    this.onContextLost = options.onContextLost;
    this.onContextRestored = options.onContextRestored;
    this.onFatalError = options.onFatalError;
    this.snowIntensity = options.initialSnowIntensity ?? 'media';
    this.elapsed = options.startComplete ? INTRO_DURATION : 0;

    this.isSoftwareGl = detectSoftwareWebGL();
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'fes-webgl-canvas');
    this.container.appendChild(this.renderer.domElement);

    // Scene + deep moody indigo winter night fog matching the official reference
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x060d1f);
    this.scene.fog = new THREE.FogExp2(0x081329, 0.025);

    // Camera
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 160);
    this.updateAspectFovOffset(width / Math.max(1, height));

    // Studio/environment reflections so glossy SUV/truck clearcoat & gold star shimmer authentically
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envTarget.texture;
    this.scene.environmentIntensity = 0.58;
    this.disposables.push(envTarget);
    pmrem.dispose();

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Night Sky Dome with stars
    const skyTex = createNightSkyTexture(maxAnisotropy);
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(85, 32, 20),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }),
    );
    this.scene.add(skyDome);
    this.disposables.push(skyTex);

    // Balanced cool icy-blue / warm golden night lighting rig matching the reference color grading
    this.hemiLight = new THREE.HemisphereLight(0x71a2f0, 0x13223d, 0.88);
    this.scene.add(this.hemiLight);

    // Single shadow-casting directional moonlight
    this.keyLight = new THREE.DirectionalLight(0xd1e6ff, 1.32);
    this.keyLight.position.set(6, 15, 11);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 42;
    this.keyLight.shadow.camera.left = -13;
    this.keyLight.shadow.camera.right = 13;
    this.keyLight.shadow.camera.top = 13;
    this.keyLight.shadow.camera.bottom = -13;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Warm golden rim light echoing the glowing Christmas tree behind-left
    this.rimLight = new THREE.DirectionalLight(0xffcb78, 1.35);
    this.rimLight.position.set(-7, 7, -9);
    this.scene.add(this.rimLight);

    // Crisp front fill keeping the black tactical vest F.E.S lettering & plush orange fur rich
    this.heroFillLight = new THREE.PointLight(0xd8ecff, 11.0, 12, 1.5);
    this.heroFillLight.position.set(0.6, 2.35, 3.8);
    this.scene.add(this.heroFillLight);

    // Cool icy-white headlight bounce on the snow left & right from the blue SUV and white pickup
    this.lampLightLeft = new THREE.PointLight(0x8bd1ff, 14, 15, 1.5);
    this.lampLightLeft.position.set(-3.1, 1.25, -0.4);
    this.scene.add(this.lampLightLeft);

    this.lampLightRight = new THREE.PointLight(0xbbe6ff, 15, 15, 1.5);
    this.lampLightRight.position.set(3.2, 1.45, -0.2);
    this.scene.add(this.lampLightRight);

    // Shared assets
    const shadowTexture = createContactShadowTexture();
    this.disposables.push(shadowTexture);
    const sharedAssets = {
      shadowTexture,
      maxAnisotropy,
      castShadow: !this.isSoftwareGl,
    };

    // Winter courtyard environment, distant pine forest & overhead string lights
    this.courtyard = createCourtyardEnvironment(sharedAssets);
    this.scene.add(this.courtyard.group);

    // Street lamp posts anchoring subtle overhead string lights
    const lampCoords: Array<[number, number]> = [
      [-6.8, 1.8],
      [6.8, 1.8],
      [-6.8, -5.2],
      [6.8, -5.2],
    ];
    lampCoords.forEach(([lx, lz]) => {
      const lamp = createLampPost(sharedAssets);
      lamp.group.position.set(lx, 0, lz);
      lamp.group.rotation.y = Math.atan2(-lx, -lz);
      this.scene.add(lamp.group);
      this.lampBulbMats.push(lamp.bulbMat);
    });

    // Illuminated Golden Christmas Tree directly behind the blue SUV on the LEFT (exact reference placement!)
    this.treeRig = createChristmasTree(sharedAssets);
    this.treeRig.group.position.set(-4.35, 0, -6.5);
    this.treeRig.group.scale.setScalar(0.76);
    this.scene.add(this.treeRig.group);

    // Charming Snowman standing cleanly to the right beside the white pickup truck
    const snowman = createSnowman(sharedAssets);
    snowman.position.set(4.55, 0, -0.55);
    snowman.rotation.y = -0.45;
    snowman.scale.setScalar(0.92);
    this.scene.add(snowman);

    // Left Vehicle: Metallic Deep-Blue Sporty SUV with icy-white headlights & crimson bow on hood
    const blueSuv = createChristmasCar(0x114075, sharedAssets, 0xcf1526, 'suv');
    blueSuv.position.set(-4.15, 0, -2.55);
    blueSuv.rotation.y = 0.25;
    blueSuv.scale.setScalar(0.92);
    this.scene.add(blueSuv);

    // Right Vehicle: Bold Pearl-White Pickup Truck with icy LED headlights & crimson bow on hood
    const whiteTruck = createChristmasCar(0xeef2f7, sharedAssets, 0xcf1526, 'truck');
    whiteTruck.position.set(3.55, 0, -3.55);
    whiteTruck.rotation.y = -2.42;
    whiteTruck.scale.setScalar(0.92);
    this.scene.add(whiteTruck);

    // Red & emerald-green snowflake-patterned gifts with glossy crimson satin bows!
    const giftWraps = createGiftWrapLibrary(maxAnisotropy);
    this.disposables.push(giftWraps);

    const giftSpecs: Array<{
      x: number;
      z: number;
      ry: number;
      w: number;
      h: number;
      d: number;
      isRed: boolean;
    }> = [
      { x: -3.25, z: -0.2, ry: 0.35, w: 0.96, h: 0.72, d: 0.88, isRed: true },
      { x: -4.15, z: 0.35, ry: -0.22, w: 0.78, h: 0.88, d: 0.78, isRed: false },
      { x: -2.35, z: 0.52, ry: 0.5, w: 0.74, h: 0.52, d: 0.68, isRed: true },
      { x: -1.68, z: 1.05, ry: -0.18, w: 0.56, h: 0.44, d: 0.54, isRed: false },
      { x: -3.6, z: 1.15, ry: 0.14, w: 0.62, h: 0.48, d: 0.58, isRed: true },
      { x: 2.32, z: 0.68, ry: -0.45, w: 0.84, h: 0.58, d: 0.72, isRed: false },
      { x: 3.35, z: 0.88, ry: 0.28, w: 0.68, h: 0.56, d: 0.66, isRed: true },
      { x: 4.18, z: 0.38, ry: -0.32, w: 0.72, h: 0.76, d: 0.7, isRed: false },
      { x: 1.68, z: 1.18, ry: -0.58, w: 0.52, h: 0.42, d: 0.52, isRed: true },
    ];
    giftSpecs.forEach((g) => {
      const box = createGiftBox(
        g.w,
        g.h,
        g.d,
        g.isRed ? giftWraps.redWrap : giftWraps.greenWrap,
        0xcf1526,
        sharedAssets,
      );
      box.position.set(g.x, 0, g.z);
      box.rotation.y = g.ry;
      this.scene.add(box);
    });

    // Main F.E.S Character!
    this.characterRig = createFesCharacter(sharedAssets);
    this.scene.add(this.characterRig.group);

    // Falling Snow Particle System
    const snowflakeTex = createSnowflakeTexture();
    this.disposables.push(snowflakeTex);
    this.snowPositions = new Float32Array(this.snowCount * 3);
    this.snowSpeeds = new Float32Array(this.snowCount);
    this.snowPhases = new Float32Array(this.snowCount);

    for (let i = 0; i < this.snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * 34;
      this.snowPositions[i * 3 + 1] = Math.random() * 17;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 30;
      this.snowSpeeds[i] = 0.9 + Math.random() * 1.45;
      this.snowPhases[i] = Math.random() * Math.PI * 2;
    }
    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    this.snowMat = new THREE.PointsMaterial({
      color: 0xf2f7ff,
      map: snowflakeTex,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const snowPoints = new THREE.Points(this.snowGeo, this.snowMat);
    snowPoints.frustumCulled = false;
    this.scene.add(snowPoints);

    // Interactive tap/click sparkle snow burst system
    this.burstPositions = new Float32Array(this.burstCount * 3);
    this.burstMeta = [];
    for (let i = 0; i < this.burstCount; i++) {
      this.burstPositions[i * 3] = 0;
      this.burstPositions[i * 3 + 1] = -999;
      this.burstPositions[i * 3 + 2] = 0;
      this.burstMeta.push({ life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0 });
    }
    this.burstGeo = new THREE.BufferGeometry();
    this.burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    this.burstMat = new THREE.PointsMaterial({
      color: 0xffe8a8,
      map: snowflakeTex,
      size: 0.36,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const burstPoints = new THREE.Points(this.burstGeo, this.burstMat);
    burstPoints.frustumCulled = false;
    this.scene.add(burstPoints);

    // Pre-warm shaders once on hardware GPUs (skip on software WebGL)
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Attach listeners
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    // Apply initial timeline frame immediately, snapping camera on frame 0 so ?autostart=1 frames cleanly
    const initialSample = evaluateTimeline(this.elapsed);
    this.camera.position.set(
      initialSample.cameraPos.x,
      initialSample.cameraPos.y,
      initialSample.cameraPos.z,
    );
    this.currentFov = initialSample.cameraFov + this.baseAspectOffsetFov;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
    this.camera.lookAt(
      initialSample.cameraLookAt.x,
      initialSample.cameraLookAt.y,
      initialSample.cameraLookAt.z,
    );
    this.applySceneFrame(0.016);
    this.emitSnapshot(true);

    this.lastTickMs = performance.now();
    this.tick();
  }

  public replayIntro(): void {
    this.elapsed = 0;
    this.orbitTargetYaw = 0;
    this.orbitYaw = 0;
    this.windGust = 0.6;
    this.emitSnapshot(true);
  }

  public skipIntro(): void {
    this.elapsed = INTRO_DURATION;
    this.emitSnapshot(true);
  }

  public setSnowIntensity(intensity: SnowIntensity): void {
    this.snowIntensity = intensity;
    const preset = SNOW_PRESETS[intensity];
    this.snowGeo.setDrawRange(0, Math.floor(this.snowCount * preset.activeRatio));
    this.snowMat.opacity = preset.opacity;
  }

  public triggerSnowBurst(worldX = 0, worldY = 2.6, worldZ = 1.1): void {
    this.windGust = Math.min(2.6, this.windGust + 1.4);
    let spawned = 0;
    for (let i = 0; i < this.burstCount && spawned < 56; i++) {
      const m = this.burstMeta[i];
      if (m.life <= 0) {
        const theta = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 3.1;
        this.burstPositions[i * 3] = worldX + (Math.random() - 0.5) * 0.4;
        this.burstPositions[i * 3 + 1] = worldY + (Math.random() - 0.5) * 0.3;
        this.burstPositions[i * 3 + 2] = worldZ + (Math.random() - 0.5) * 0.4;
        m.vx = Math.cos(theta) * speed;
        m.vy = 1.0 + Math.random() * 2.8;
        m.vz = Math.sin(theta) * speed * 0.65;
        m.maxLife = 1.1 + Math.random() * 0.9;
        m.life = m.maxLife;
        spawned++;
      }
    }
    this.burstGeo.attributes.position.needsUpdate = true;
  }

  private updateAspectFovOffset(aspect: number): void {
    // Give Android portrait screens extra horizontal breathing room so cars, snowman, and tree stay visible
    if (aspect < 0.72) {
      this.baseAspectOffsetFov = 18;
    } else if (aspect < 1.0) {
      this.baseAspectOffsetFov = 10;
    } else {
      this.baseAspectOffsetFov = 0;
    }
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / Math.max(1, height);
    this.updateAspectFovOffset(this.camera.aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.onContextLost?.();
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    this.lastTickMs = performance.now();
    this.onContextRestored?.();
    this.tick();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.isDragging = true;
    this.lastDragX = e.clientX;
    this.dragMoved = false;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.pointerTargetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerTargetY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    }

    if (this.isDragging && this.elapsed >= INTRO_DURATION - 0.1) {
      const dx = e.clientX - this.lastDragX;
      if (Math.abs(dx) > 2) this.dragMoved = true;
      this.lastDragX = e.clientX;
      this.orbitTargetYaw = THREE.MathUtils.clamp(
        this.orbitTargetYaw - dx * 0.0045,
        -0.75,
        0.75,
      );
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const wasClick = this.isDragging && !this.dragMoved;
    this.isDragging = false;

    if (wasClick) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      _raycaster.setFromCamera(_pointerNdc, this.camera);
      if (_raycaster.ray.intersectPlane(_burstPlane, _burstHit)) {
        this.triggerSnowBurst(
          THREE.MathUtils.clamp(_burstHit.x, -5.5, 5.5),
          THREE.MathUtils.clamp(_burstHit.y, 0.8, 5.5),
          1.2,
        );
      } else {
        this.triggerSnowBurst();
      }
    }
  };

  private applySceneFrame(dt: number): void {
    const sample = evaluateTimeline(this.elapsed);
    const t = this.totalTime;

    // 1. Lighting ramp across scenes
    this.hemiLight.intensity = 0.25 + sample.lightReveal * 0.72;
    this.keyLight.intensity = 0.35 + sample.lightReveal * 1.15;
    this.rimLight.intensity = 0.3 + sample.lightReveal * 1.05;
    this.heroFillLight.intensity = 2.0 + sample.lightReveal * 8.5;
    this.lampLightLeft.intensity = 4.5 + sample.festiveGlow * 12.5;
    this.lampLightRight.intensity = 4.5 + sample.festiveGlow * 12.5;
    this.treeRig.treeLight.intensity = 5.0 + sample.festiveGlow * 13.0;
    this.characterRig.vestFrontMaterial.emissiveIntensity = 0.14 + sample.festiveGlow * 0.28;

    // Twinkle lamp posts, tree bulbs, overhead string lights, and character vest mini-lights
    this.lampBulbMats.forEach((mat, i) => {
      mat.emissiveIntensity =
        (0.8 + sample.festiveGlow * 1.4) + Math.sin(t * 2.1 + i) * 0.12;
    });
    this.treeRig.bulbMaterials.forEach((mat, idx) => {
      mat.emissiveIntensity =
        0.9 + sample.festiveGlow * 1.1 + Math.sin(t * 3.4 + idx * 2.1) * 0.45;
    });
    this.treeRig.starGroup.rotation.y = Math.sin(t * 0.85) * 0.22;
    this.treeRig.starGroup.scale.setScalar(1 + Math.sin(t * 2.6) * 0.045);

    this.courtyard.stringLightBulbs.forEach((bulb, i) => {
      const mat = bulb.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity =
        0.75 + sample.festiveGlow * 1.15 + Math.sin(t * 2.8 + i * 0.9) * 0.35;
    });
    this.characterRig.vestLightBulbs.forEach((bulb, i) => {
      const mat = bulb.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity =
        0.8 + sample.festiveGlow * 1.2 + Math.sin(t * 4.2 + i * 1.4) * 0.5;
    });

    // 2. Character walk, idle breathing, wave, scarf ripple, and hat pom-pom swing
    this.characterRig.group.position.z = sample.characterZ;
    const walkPhase = t * 5.8;
    const stride = sample.walkAmplitude;
    this.characterRig.leftLegPivot.rotation.x = Math.sin(walkPhase) * 0.42 * stride;
    this.characterRig.rightLegPivot.rotation.x = -Math.sin(walkPhase) * 0.42 * stride;
    this.characterRig.bodyGroup.position.y =
      Math.abs(Math.sin(walkPhase)) * 0.075 * stride + Math.sin(t * 2.1) * 0.018;
    this.characterRig.bodyGroup.rotation.y =
      Math.sin(t * 0.9) * 0.04 + (sample.isComplete ? this.pointerTargetX * 0.08 : 0);

    // Friendly head tilt & slight eye-contact turn toward viewer
    this.characterRig.headGroup.rotation.z =
      Math.sin(t * 1.25) * 0.045 - sample.waveFactor * 0.06;
    this.characterRig.headGroup.rotation.y =
      Math.sin(t * 0.75) * 0.05 + (sample.isComplete ? this.pointerTargetX * 0.16 : 0);
    this.characterRig.headGroup.rotation.x =
      sample.isComplete ? -this.pointerTargetY * 0.08 : 0;

    // Character's left arm (viewer's RIGHT) swings gently while walking
    this.characterRig.leftArmPivot.rotation.x = -Math.sin(walkPhase) * 0.3 * stride;
    this.characterRig.leftArmPivot.rotation.z = -0.06 + Math.sin(t * 1.8) * 0.03;

    // Character's right arm (viewer's LEFT!) raises UP to wave cheerfully with festive light charm!
    const waveAngle = sample.waveFactor;
    const activeWaveOsc = Math.sin(t * 5.8) * (0.24 + 0.06 * Math.sin(t * 1.2));
    this.characterRig.rightArmPivot.rotation.x =
      Math.sin(walkPhase) * 0.28 * stride * (1 - waveAngle) - waveAngle * 0.16;
    this.characterRig.rightArmPivot.rotation.z =
      THREE.MathUtils.lerp(0.14, -1.95, waveAngle);
    this.characterRig.rightForearmPivot.rotation.z =
      waveAngle * (-0.52 + activeWaveOsc);

    // Scarf segments ripple continuously in the winter breeze off the viewer's RIGHT shoulder
    const breeze = sample.windFactor + this.windGust * 0.4;
    this.characterRig.scarfSegments.forEach((seg, idx) => {
      const phase = t * (3.1 + breeze * 1.3) - idx * 0.75;
      seg.rotation.z = (idx === 0 ? -0.18 : -0.04) + Math.sin(phase) * (0.07 + idx * 0.038) * breeze;
      seg.rotation.x = (idx === 0 ? -0.14 : -0.04) + Math.cos(phase * 0.8) * 0.06 * breeze;
    });
    this.characterRig.pomPomPivot.position.y = -0.04 + Math.sin(t * 3.2) * 0.028 * breeze;

    // 3. Camera choreography with smooth damping + interactive drag orbit post-intro
    this.windGust = THREE.MathUtils.damp(this.windGust, 0, 1.8, dt);
    this.orbitYaw = THREE.MathUtils.damp(this.orbitYaw, this.orbitTargetYaw, 4.5, dt);

    _camPos.set(sample.cameraPos.x, sample.cameraPos.y, sample.cameraPos.z);
    _camTarget.set(sample.cameraLookAt.x, sample.cameraLookAt.y, sample.cameraLookAt.z);

    if (sample.isComplete) {
      // Gentle cinematic sway + user pointer/drag orbit around the courtyard hero
      const dx = _camPos.x - _camTarget.x;
      const dz = _camPos.z - _camTarget.z;
      const radius = Math.hypot(dx, dz);
      const baseAngle = Math.atan2(dx, dz);
      const angle =
        baseAngle +
        this.orbitYaw +
        this.pointerTargetX * 0.14 +
        Math.sin(t * 0.22) * 0.08;
      _camPos.x = _camTarget.x + Math.sin(angle) * radius;
      _camPos.z = _camTarget.z + Math.cos(angle) * radius;
      _camPos.y = sample.cameraPos.y + this.pointerTargetY * 0.26 + Math.sin(t * 0.35) * 0.08;
    }

    const lerpRate = sample.isComplete ? 4.2 : 6.0;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, lerpRate, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, lerpRate, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, lerpRate, dt);
    this.camera.lookAt(_camTarget);

    const targetFov = sample.cameraFov + this.baseAspectOffsetFov;
    if (Math.abs(this.currentFov - targetFov) > 0.02) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 4.0, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 4. Falling Snow Animation
    const preset = SNOW_PRESETS[this.snowIntensity];
    const windSpeed = (0.55 * preset.windMultiplier + this.windGust * 2.2) * dt;
    const fallScale = preset.speedMultiplier * dt;
    for (let i = 0; i < this.snowCount; i++) {
      const idx = i * 3;
      const phase = this.snowPhases[i];
      let sx = this.snowPositions[idx] + windSpeed + Math.sin(t * 1.15 + phase) * 0.32 * dt;
      let sy = this.snowPositions[idx + 1] - this.snowSpeeds[i] * fallScale;
      let sz = this.snowPositions[idx + 2] + Math.cos(t * 0.85 + phase) * 0.18 * dt;

      if (sy < -0.2) {
        sy = 16.5;
        sx = (Math.random() - 0.5) * 34;
        sz = (Math.random() - 0.5) * 30;
      }
      if (sx > 17) sx -= 34;
      if (sx < -17) sx += 34;

      this.snowPositions[idx] = sx;
      this.snowPositions[idx + 1] = sy;
      this.snowPositions[idx + 2] = sz;
    }
    this.snowGeo.attributes.position.needsUpdate = true;

    // 5. Interactive Burst Sparkles
    let burstActive = false;
    for (let i = 0; i < this.burstCount; i++) {
      const m = this.burstMeta[i];
      if (m.life > 0) {
        burstActive = true;
        m.life -= dt;
        const idx = i * 3;
        if (m.life <= 0) {
          this.burstPositions[idx + 1] = -999;
        } else {
          m.vy -= 2.4 * dt; // soft gravity
          this.burstPositions[idx] += m.vx * dt;
          this.burstPositions[idx + 1] += m.vy * dt;
          this.burstPositions[idx + 2] += m.vz * dt;
        }
      }
    }
    if (burstActive) {
      this.burstGeo.attributes.position.needsUpdate = true;
    }
  }

  private emitSnapshot(force = false): void {
    const sample = evaluateTimeline(this.elapsed);
    const now = performance.now();
    const stateChanged =
      sample.sceneId !== this.lastEmittedSceneId ||
      sample.isComplete !== this.lastEmittedComplete;

    if (!force && !stateChanged && now - this.lastEmitMs < 110) {
      return;
    }
    this.lastEmitMs = now;
    this.lastEmittedSceneId = sample.sceneId;
    this.lastEmittedComplete = sample.isComplete;

    this.onSnapshot({
      elapsed: sample.elapsed,
      progress: sample.progress,
      sceneId: sample.sceneId,
      sceneLabel: sample.sceneLabel,
      isComplete: sample.isComplete,
      titleOpacity: sample.titleOpacity,
      creditsOpacity: sample.creditsOpacity,
      curtainOpacity: sample.curtainOpacity,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed || this.contextLost) return;

    try {
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTickMs) / 1000));
      this.lastTickMs = now;
      this.totalTime += dt;

      if (this.elapsed < INTRO_DURATION) {
        this.elapsed = Math.min(INTRO_DURATION, this.elapsed + dt);
      }

      this.applySceneFrame(dt);
      this.emitSnapshot(false);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(this.tick);
      } else {
        this.frameId = requestAnimationFrame(this.tick);
      }
    } catch (error) {
      this.disposed = true;
      cancelAnimationFrame(this.frameId);
      window.clearTimeout(this.frameId);
      this.onFatalError?.(error);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.characterRig.dispose();
    this.courtyard.dispose();
    this.snowGeo.dispose();
    this.snowMat.dispose();
    this.burstGeo.dispose();
    this.burstMat.dispose();
    this.disposables.forEach((d) => d.dispose());

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
