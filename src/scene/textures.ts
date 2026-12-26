import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context');
  }
  return [canvas, ctx];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = false,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

function configureDataTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeat = true,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = maxAnisotropy;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  texture.needsUpdate = true;
  return texture;
}

function drawSnowflake(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color = 'rgba(255, 255, 255, 0.92)',
  lineWidth = 2.5,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(-radius * 0.28, -radius * 0.8);
    ctx.moveTo(0, -radius * 0.55);
    ctx.lineTo(radius * 0.28, -radius * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Generates the rugged black tactical Velcro patch texture carrying bold athletic "F.E.S" lettering
 * matching the official F.E.S Navidad reference artwork.
 */
export function createFesVestTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const [bumpCanvas, bumpCtx] = makeCanvas(1024, 512);

  // Heavy matte charcoal ballistic nylon / Velcro surface
  ctx.fillStyle = '#181b21';
  ctx.fillRect(0, 0, 1024, 512);
  bumpCtx.fillStyle = '#7c7c7c';
  bumpCtx.fillRect(0, 0, 1024, 512);

  // Rugged woven nylon grain
  for (let y = 0; y < 512; y += 6) {
    for (let x = 0; x < 1024; x += 6) {
      const dark = ((x * 13 + y * 29) % 10) < 5;
      ctx.fillStyle = dark ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(x, y, 4, 4);
      bumpCtx.fillStyle = dark ? '#555555' : '#a2a2a2';
      bumpCtx.fillRect(x, y, 4, 4);
    }
  }

  // Outer stitched tactical Velcro border frame
  ctx.strokeStyle = 'rgba(195, 204, 218, 0.26)';
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  drawRoundedRect(ctx, 42, 34, 940, 444, 40);
  ctx.stroke();
  ctx.setLineDash([]);

  // Inner embossed bevel panel line
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  drawRoundedRect(ctx, 24, 18, 976, 476, 46);
  ctx.stroke();

  // Bold athletic block/slab white "F.E.S" lettering matching the official reference patch
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 264px "Oswald", "Arial Black", Impact, sans-serif';

  // Subtle raised dark drop outline so letters pop crisply against the patch
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#090b0f';
  ctx.strokeText('F.E.S', 512, 268);

  // Clean crisp woven frost-white fill
  ctx.fillStyle = '#f4f6fa';
  ctx.fillText('F.E.S', 512, 268);

  // Subtle inner stitched line inside the thick block lettering
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(12, 16, 24, 0.22)';
  ctx.strokeText('F.E.S', 512, 268);

  // Matching soft bump for raised patch embroidery
  bumpCtx.textAlign = 'center';
  bumpCtx.textBaseline = 'middle';
  bumpCtx.font = '800 264px "Oswald", "Arial Black", Impact, sans-serif';
  bumpCtx.fillStyle = '#f0f0f0';
  bumpCtx.fillText('F.E.S', 512, 268);

  // Gentle emissive mask so F.E.S stays crisply legible in moody blue night lighting
  const [emCanvas, emCtx] = makeCanvas(1024, 512);
  emCtx.fillStyle = '#000000';
  emCtx.fillRect(0, 0, 1024, 512);
  emCtx.textAlign = 'center';
  emCtx.textBaseline = 'middle';
  emCtx.font = '800 264px "Oswald", "Arial Black", Impact, sans-serif';
  emCtx.fillStyle = '#d4e2f7';
  emCtx.fillText('F.E.S', 512, 268);

  return {
    map: configureColorTexture(canvas, maxAnisotropy, false),
    emissiveMap: configureColorTexture(emCanvas, maxAnisotropy, false),
    bumpMap: configureDataTexture(bumpCanvas, maxAnisotropy, false),
  };
}

/**
 * Generates the official red & dark green knitted Christmas scarf texture
 * featuring alternating chunky ribs and woven white snowflake motifs.
 */
export function createScarfTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(512, 256);
  const [bumpCanvas, bumpCtx] = makeCanvas(512, 256);

  const stripes: Array<{ color: string; width: number; hasSnowflake?: boolean }> = [
    { color: '#a81826', width: 64 },
    { color: '#144c2e', width: 64, hasSnowflake: true },
    { color: '#a81826', width: 64 },
    { color: '#144c2e', width: 64 },
    { color: '#a81826', width: 64, hasSnowflake: true },
    { color: '#144c2e', width: 64 },
    { color: '#a81826', width: 64 },
    { color: '#144c2e', width: 64, hasSnowflake: true },
  ];

  let x = 0;
  for (const stripe of stripes) {
    ctx.fillStyle = stripe.color;
    ctx.fillRect(x, 0, stripe.width, 256);

    // Subtle dark/light edge transition between knitted wool stripes
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 3, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + stripe.width - 3, 0, 3, 256);

    if (stripe.hasSnowflake) {
      drawSnowflake(ctx, x + stripe.width / 2, 74, 20, 'rgba(248, 250, 255, 0.92)', 3);
      drawSnowflake(ctx, x + stripe.width / 2, 188, 20, 'rgba(248, 250, 255, 0.92)', 3);
    }
    x += stripe.width;
  }

  // Thick chunky ribbed wool knitting pattern
  bumpCtx.fillStyle = '#6d6d6d';
  bumpCtx.fillRect(0, 0, 512, 256);
  for (let row = 0; row < 256; row += 10) {
    for (let col = 0; col < 512; col += 8) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(col, row, 3, 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(col + 4, row + 1, 2, 6);

      bumpCtx.fillStyle = '#d4d4d4';
      bumpCtx.fillRect(col + 1, row + 1, 4, 7);
      bumpCtx.fillStyle = '#323232';
      bumpCtx.fillRect(col + 5, row + 1, 3, 7);
    }
  }

  const map = configureColorTexture(canvas, maxAnisotropy, true);
  map.repeat.set(2, 1);
  const bumpMap = configureDataTexture(bumpCanvas, maxAnisotropy, true);
  bumpMap.repeat.set(2, 1);
  return { map, bumpMap };
}

/**
 * Generates festive red or dark green wrapping paper dotted with crisp white snowflakes
 * matching the gifts in the official reference scene.
 */
export function createGiftWrapTexture(
  baseHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle metallic sheen grain
  for (let i = 0; i < 1800; i++) {
    const gx = (i * 193) % 512;
    const gy = (i * 317) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(gx, gy, 3, 3);
  }

  // Grid of delicate snowflakes + tiny snow dots
  const positions: Array<[number, number, number]> = [
    [90, 90, 32],
    [280, 110, 26],
    [440, 80, 24],
    [160, 250, 36],
    [370, 270, 30],
    [80, 410, 28],
    [260, 430, 34],
    [435, 420, 26],
  ];
  positions.forEach(([sx, sy, sr]) => {
    drawSnowflake(ctx, sx, sy, sr, 'rgba(252, 253, 255, 0.9)', 3.2);
  });

  // Scattered tiny star/snow flecks between snowflakes
  for (let i = 0; i < 42; i++) {
    const px = (i * 97 + 41) % 512;
    const py = (i * 151 + 23) % 512;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(px, py, i % 3 === 0 ? 4.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureColorTexture(canvas, maxAnisotropy, true);
}

/**
 * Generates seamless sparkling snow ground albedo, bump, and roughness textures.
 */
export function createSnowGroundMaps(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const [albedo, aCtx] = makeCanvas(512, 512);
  const [bump, bCtx] = makeCanvas(512, 512);
  const [rough, rCtx] = makeCanvas(512, 512);

  aCtx.fillStyle = '#c8d7eb';
  aCtx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, 512, 512);

  // Chunky snowy mounds and drifts matching the deep alpine snow in the reference
  for (let i = 0; i < 120; i++) {
    const cx = (i * 83) % 512;
    const cy = (i * 151) % 512;
    const radius = 34 + (i % 5) * 18;
    const gA = aCtx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    gA.addColorStop(0, i % 2 === 0 ? 'rgba(242, 248, 255, 0.42)' : 'rgba(138, 162, 198, 0.32)');
    gA.addColorStop(1, 'rgba(200, 215, 235, 0)');
    aCtx.fillStyle = gA;
    aCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

    const gB = bCtx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    gB.addColorStop(0, i % 2 === 0 ? 'rgba(235,235,235,0.28)' : 'rgba(42,42,42,0.26)');
    gB.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = gB;
    bCtx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  // Tiny crystalline snow glints
  for (let i = 0; i < 2800; i++) {
    const x = (i * 127 + 19) % 512;
    const y = (i * 293 + 47) % 512;
    const glint = i % 8 === 0;
    aCtx.fillStyle = glint ? 'rgba(255,255,255,0.95)' : 'rgba(182,204,234,0.45)';
    aCtx.fillRect(x, y, glint ? 2 : 1, glint ? 2 : 1);
    rCtx.fillStyle = glint ? '#1a1a1a' : '#e2e2e2';
    rCtx.fillRect(x, y, glint ? 3 : 2, glint ? 3 : 2);
  }

  const map = configureColorTexture(albedo, maxAnisotropy, true);
  map.repeat.set(8, 8);
  const bumpMap = configureDataTexture(bump, maxAnisotropy, true);
  bumpMap.repeat.set(8, 8);
  const roughnessMap = configureDataTexture(rough, maxAnisotropy, true);
  roughnessMap.repeat.set(8, 8);

  return { map, bumpMap, roughnessMap };
}

/**
 * Generates a soft radial disc texture for contact shadow grounding beneath actors/props.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 122);
  grad.addColorStop(0, 'rgba(5, 11, 24, 0.78)');
  grad.addColorStop(0.45, 'rgba(8, 16, 36, 0.42)');
  grad.addColorStop(1, 'rgba(8, 16, 36, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Soft glowing snowflake bokeh sprite texture for falling snow and interactive bursts.
 */
export function createSnowflakeTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 58);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.32, 'rgba(235, 245, 255, 0.92)');
  grad.addColorStop(0.68, 'rgba(190, 218, 255, 0.34)');
  grad.addColorStop(1, 'rgba(190, 218, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Equirectangular/dome night sky texture with deep indigo winter gradient and twinkling stars.
 */
export function createNightSkyTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#02050d');
  grad.addColorStop(0.35, '#060f24');
  grad.addColorStop(0.6, '#0d1f42');
  grad.addColorStop(0.78, '#162d55');
  grad.addColorStop(1, '#091428');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle moonlight halo glow on upper sky
  const moonGlow = ctx.createRadialGradient(640, 145, 10, 640, 145, 240);
  moonGlow.addColorStop(0, 'rgba(205, 226, 255, 0.24)');
  moonGlow.addColorStop(0.35, 'rgba(125, 168, 232, 0.12)');
  moonGlow.addColorStop(1, 'rgba(13, 31, 66, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, 1024, 512);

  // Crisp subtle stars
  for (let i = 0; i < 520; i++) {
    const sx = (i * 211 + 37) % 1024;
    const sy = (i * 97 + 13) % 290;
    const r = i % 17 === 0 ? 2.2 : i % 5 === 0 ? 1.4 : 0.85;
    const alpha = 0.28 + ((i * 31) % 68) / 100;
    ctx.fillStyle = i % 11 === 0 ? `rgba(255, 235, 195, ${alpha})` : `rgba(235, 245, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return configureColorTexture(canvas, maxAnisotropy, false);
}
