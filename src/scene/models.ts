import * as THREE from 'three';
import {
  createFesVestTexture,
  createGiftWrapTexture,
  createScarfTexture,
  createSnowGroundMaps,
} from './textures';

export interface CharacterRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  rightForearmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  scarfSegments: THREE.Mesh[];
  pomPomPivot: THREE.Group;
  vestLightBulbs: THREE.Mesh[];
  vestFrontMaterial: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface TreeRig {
  group: THREE.Group;
  starGroup: THREE.Group;
  bulbMaterials: THREE.MeshStandardMaterial[];
  treeLight: THREE.PointLight;
}

export interface SharedSceneAssets {
  shadowTexture: THREE.CanvasTexture;
  maxAnisotropy: number;
  castShadow: boolean;
}

export type VehicleStyle = 'suv' | 'truck';

function addContactShadow(
  parent: THREE.Object3D,
  radiusX: number,
  radiusZ: number,
  texture: THREE.CanvasTexture,
  opacity = 0.5,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.016;
  parent.add(mesh);
  return mesh;
}

/**
 * Helper to create a sculpted multi-loop glossy satin ribbon bow for vehicles and gifts.
 */
function createRibbonBow(color: number, scale = 1, emissive = 0x2a0408): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    emissive,
    emissiveIntensity: emissive ? 0.16 : 0,
  });

  // Center knot
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14 * scale, 16, 12), mat);
  knot.scale.set(1.25, 0.9, 1.05);
  knot.castShadow = true;
  group.add(knot);

  // 4 sculpted satin loops
  const loopGeo = new THREE.TorusGeometry(0.24 * scale, 0.075 * scale, 10, 22, Math.PI * 1.45);
  const loopAngles = [0.42, Math.PI - 0.42, Math.PI + 0.42, -0.42];
  loopAngles.forEach((angle, idx) => {
    const loop = new THREE.Mesh(loopGeo, mat);
    loop.rotation.order = 'YXZ';
    loop.rotation.y = angle;
    loop.rotation.x = idx % 2 === 0 ? 0.46 : -0.46;
    loop.position.set(
      Math.cos(angle) * 0.17 * scale,
      0.11 * scale,
      -Math.sin(angle) * 0.17 * scale,
    );
    loop.scale.set(1.18, 0.72, 1.25);
    loop.castShadow = true;
    group.add(loop);
  });

  // 2 curved trailing ribbon tails
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.05 * scale, 0.02 * scale, 0.04 * scale),
      new THREE.Vector3(side * 0.24 * scale, -0.02 * scale, 0.28 * scale),
      new THREE.Vector3(side * 0.36 * scale, -0.07 * scale, 0.56 * scale),
    ]);
    const tailGeo = new THREE.TubeGeometry(curve, 12, 0.055 * scale, 8, false);
    const tail = new THREE.Mesh(tailGeo, mat);
    tail.scale.set(1.15, 0.3, 1);
    group.add(tail);
  }

  return group;
}

/**
 * Builds the OFFICIAL F.E.S Navidad mascot faithful to the attached reference artwork:
 * - Chunky velvety orange egg/bean silhouette (continuous smooth head + torso, no neck!)
 * - Sleepy flat horizontal glossy black eyes + chill deadpan open mouth with white upper teeth
 * - Thick crimson velvet Santa hat tilted right with fluffy white brim & large pom-pom
 * - Knitted red & green snowflake scarf draped down the viewer's right side
 * - Rugged black tactical plate-carrier vest with crisp block "F.E.S" patch, two chunky front
 *   utility pouches, shoulder straps, MOLLE details, and miniature lapel badges
 * - Friendly waving arm on the viewer's left side with a subtle holiday light charm
 */
export function createFesCharacter(assets: SharedSceneAssets): CharacterRig {
  const group = new THREE.Group();
  group.name = 'FESCharacter';

  const {
    map: vestPatchMap,
    emissiveMap: vestPatchEmissive,
    bumpMap: vestPatchBump,
  } = createFesVestTexture(assets.maxAnisotropy);
  const { map: scarfMap, bumpMap: scarfBump } = createScarfTexture(assets.maxAnisotropy);

  // Soft plush velvety orange mascot material matching the warm yolk-orange reference tone
  const orangePlushMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4841a,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffbe63),
    sheenRoughness: 0.62,
  });

  // Heavy matte charcoal tactical nylon vest & pouches
  const tacticalBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d24,
    roughness: 0.88,
    metalness: 0.08,
  });

  const tacticalPouchMat = new THREE.MeshStandardMaterial({
    color: 0x22262e,
    roughness: 0.82,
    metalness: 0.1,
  });

  const tacticalStrapsMat = new THREE.MeshStandardMaterial({
    color: 0x12151a,
    roughness: 0.9,
    metalness: 0.06,
  });

  const vestFrontMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: vestPatchMap,
    bumpMap: vestPatchBump,
    bumpScale: 0.025,
    emissive: new THREE.Color(0x9ab8e8),
    emissiveMap: vestPatchEmissive,
    emissiveIntensity: 0.22,
    roughness: 0.84,
    metalness: 0.06,
  });

  const santaRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xc01624,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.72,
    sheenColor: new THREE.Color(0xff7582),
    sheenRoughness: 0.68,
  });

  const fluffyWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2f6fc,
    roughness: 0.96,
    metalness: 0.0,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffffff),
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scarfMap,
    bumpMap: scarfBump,
    bumpScale: 0.032,
    roughness: 0.92,
    metalness: 0.0,
  });

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x050608,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const eyeGlintMat = new THREE.MeshBasicMaterial({ color: 0xe8f2ff });
  const mouthDarkMat = new THREE.MeshStandardMaterial({ color: 0x0d0b0d, roughness: 0.85 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xf7f8fc, roughness: 0.35 });

  addContactShadow(group, 0.92, 0.78, assets.shadowTexture, 0.56);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  // Stubby cute plush orange legs anchored flush on y = 0
  const makeLeg = (xOffset: number): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.44, 0);

    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.22, 10, 16), orangePlushMat);
    leg.position.y = -0.18;
    leg.scale.set(1.06, 1.0, 1.12);
    leg.castShadow = assets.castShadow;
    pivot.add(leg);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), orangePlushMat);
    foot.scale.set(1.05, 0.62, 1.28);
    foot.position.set(0, -0.34, 0.06);
    foot.castShadow = assets.castShadow;
    pivot.add(foot);

    return pivot;
  };

  const leftLegPivot = makeLeg(-0.27);
  const rightLegPivot = makeLeg(0.27);
  bodyGroup.add(leftLegPivot, rightLegPivot);

  // Iconic continuous chunky plush orange egg/bean body (no neck gap!)
  const mainBody = new THREE.Mesh(new THREE.SphereGeometry(0.76, 36, 28), orangePlushMat);
  mainBody.position.set(0, 1.18, 0);
  mainBody.scale.set(1.02, 1.28, 0.92);
  mainBody.castShadow = assets.castShadow;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  // Subtle lower belly rounding sticking slightly beneath the tactical vest just like the reference
  const lowerBelly = new THREE.Mesh(new THREE.SphereGeometry(0.62, 28, 20), orangePlushMat);
  lowerBelly.position.set(0, 0.72, 0.04);
  lowerBelly.scale.set(1.04, 0.78, 0.92);
  lowerBelly.castShadow = assets.castShadow;
  bodyGroup.add(lowerBelly);

  // Black Tactical Plate-Carrier Vest wrapping snugly around the plush torso
  const vestCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.75, 0.88, 28),
    tacticalBlackMat,
  );
  vestCore.scale.set(1.04, 1.0, 0.88);
  vestCore.position.set(0, 1.04, 0.03);
  vestCore.castShadow = assets.castShadow;
  vestCore.receiveShadow = true;
  bodyGroup.add(vestCore);

  // Molded front chest plate bevel
  const frontPlate = new THREE.Mesh(
    new THREE.BoxGeometry(1.02, 0.76, 0.24),
    tacticalBlackMat,
  );
  frontPlate.position.set(0, 1.08, 0.56);
  frontPlate.rotation.x = -0.04;
  frontPlate.castShadow = assets.castShadow;
  bodyGroup.add(frontPlate);

  // Center Velcro Patch bearing crisp bold block "F.E.S" letters!
  const patchBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.36, 0.06),
    tacticalStrapsMat,
  );
  patchBacking.position.set(0, 1.14, 0.675);
  bodyGroup.add(patchBacking);

  const patchFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.33),
    vestFrontMat,
  );
  patchFace.position.set(0, 1.14, 0.708);
  bodyGroup.add(patchFace);

  // Two chunky front tactical utility pouches side-by-side at the bottom of the vest
  for (const side of [-1, 1]) {
    const pouchGroup = new THREE.Group();
    pouchGroup.position.set(side * 0.35, 0.76, 0.62);

    const pouchBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.34, 0.24),
      tacticalPouchMat,
    );
    pouchBody.castShadow = assets.castShadow;
    pouchGroup.add(pouchBody);

    const pouchFlap = new THREE.Mesh(
      new THREE.BoxGeometry(0.435, 0.14, 0.255),
      tacticalBlackMat,
    );
    pouchFlap.position.set(0, 0.11, 0.005);
    pouchGroup.add(pouchFlap);

    const zipperSlot = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.025, 0.03),
      tacticalStrapsMat,
    );
    zipperSlot.position.set(0, 0.01, 0.125);
    pouchGroup.add(zipperSlot);

    bodyGroup.add(pouchGroup);
  }

  // Ribbed horizontal MOLLE webbing center band between pouches
  for (let i = 0; i < 3; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.06), tacticalStrapsMat);
    rib.position.set(0, 0.7 + i * 0.09, 0.67);
    bodyGroup.add(rib);
  }

  // Rugged tactical shoulder straps
  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.36, 0.44), tacticalStrapsMat);
    strap.position.set(side * 0.42, 1.46, 0.26);
    strap.rotation.z = side * -0.18;
    bodyGroup.add(strap);
  }

  // Signature tiny badges/pins on the vest matching the official reference!
  // Small tan tag upper-left (viewer's left)
  const tanTag = new THREE.Mesh(
    new THREE.BoxGeometry(0.085, 0.105, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xc8b27c, roughness: 0.72 }),
  );
  tanTag.position.set(-0.46, 1.24, 0.675);
  tanTag.rotation.z = -0.1;
  bodyGroup.add(tanTag);

  // Small dark circular emblem pin upper-right (viewer's right)
  const darkPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0x0b0e14, roughness: 0.4, metalness: 0.3 }),
  );
  darkPin.rotation.x = Math.PI / 2;
  darkPin.position.set(0.35, 1.38, 0.67);
  bodyGroup.add(darkPin);
  const darkPinRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.058, 0.008, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0xe6ebf2, roughness: 0.35 }),
  );
  darkPinRing.position.set(0.35, 1.38, 0.686);
  bodyGroup.add(darkPinRing);

  // Small yellow round smiley pin lower-right (viewer's right)
  const yellowPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0xd8c84a, roughness: 0.48 }),
  );
  yellowPin.rotation.x = Math.PI / 2;
  yellowPin.position.set(0.49, 1.0, 0.67);
  bodyGroup.add(yellowPin);

  // Keep vestLightBulbs array for engine compatibility (we put festive lights on the raised holiday hand wand below!)
  const vestLightBulbs: THREE.Mesh[] = [];

  // Viewer's RIGHT arm (character's left arm) hanging relaxed at the side with chunky plush hand
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(0.72, 1.34, 0.06);
  const leftUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.46, 10, 16), orangePlushMat);
  leftUpper.position.set(0.12, -0.26, 0.02);
  leftUpper.rotation.z = 0.24;
  leftUpper.castShadow = assets.castShadow;
  leftArmPivot.add(leftUpper);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 12), orangePlushMat);
  leftHand.position.set(0.2, -0.56, 0.05);
  leftHand.scale.set(1.0, 0.92, 1.0);
  leftHand.castShadow = assets.castShadow;
  leftArmPivot.add(leftHand);
  bodyGroup.add(leftArmPivot);

  // Viewer's LEFT arm (character's right arm) raised in Scene 4 to wave joyfully!
  // Kept on the viewer's left matching the exact reference silhouette!
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(-0.72, 1.34, 0.1);
  const rightUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.28, 10, 16), orangePlushMat);
  rightUpper.position.set(-0.08, -0.18, 0.04);
  rightUpper.rotation.z = -0.22;
  rightUpper.castShadow = assets.castShadow;
  rightArmPivot.add(rightUpper);

  const rightForearmPivot = new THREE.Group();
  rightForearmPivot.position.set(-0.15, -0.34, 0.08);
  const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.24, 10, 16), orangePlushMat);
  rightForearm.position.set(0, -0.15, 0.05);
  rightForearm.castShadow = assets.castShadow;
  rightForearmPivot.add(rightForearm);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 12), orangePlushMat);
  rightHand.position.set(0, -0.34, 0.08);
  rightHand.castShadow = assets.castShadow;
  rightForearmPivot.add(rightHand);

  // Small festive green light-wrapped holiday charm/ornament tucked at the waving hand echoing the reference's glowing red/yellow/green lights!
  const charmGroup = new THREE.Group();
  charmGroup.position.set(0.06, -0.44, 0.2);
  charmGroup.rotation.z = -0.3;
  const charmBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.085, 0.28, 8, 12),
    new THREE.MeshStandardMaterial({ color: 0x1a5c32, roughness: 0.42, metalness: 0.18 }),
  );
  charmBody.rotation.z = 0.52;
  charmGroup.add(charmBody);

  const bulbSpecs: Array<[number, number, number, number]> = [
    [-0.1, 0.1, 0.09, 0xff3b4d],
    [0.0, 0.02, 0.1, 0xffd44d],
    [0.11, -0.08, 0.09, 0x3bf08c],
  ];
  bulbSpecs.forEach(([bx, by, bz, col]) => {
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 2.2,
      roughness: 0.18,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bMat);
    bulb.position.set(bx, by, bz);
    charmGroup.add(bulb);
    vestLightBulbs.push(bulb);
  });
  rightForearmPivot.add(charmGroup);

  rightArmPivot.add(rightForearmPivot);
  bodyGroup.add(rightArmPivot);

  // Expressive Head Group sitting seamlessly inside the upper egg body
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0.04);
  bodyGroup.add(headGroup);

  // Signature half-closed sleepy flat oval glossy black eyes (NO cheeks, NO nose, NO eyebrows!)
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), eyeMat);
    eye.position.set(side * 0.23, -0.01, 0.655);
    eye.scale.set(1.55, 0.52, 0.55);
    eye.rotation.y = side * 0.28;
    headGroup.add(eye);

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), eyeGlintMat);
    glint.position.set(side * 0.215, 0.008, 0.696);
    headGroup.add(glint);
  }

  // Signature chill slightly-open D-shaped mouth with tiny crisp white upper teeth!
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, -0.175, 0.67);
  mouthGroup.rotation.x = 0.08;

  const mouthShape = new THREE.Shape();
  mouthShape.moveTo(-0.145, -0.04);
  mouthShape.quadraticCurveTo(0, 0.095, 0.145, -0.04);
  mouthShape.closePath();

  const mouthGeo = new THREE.ExtrudeGeometry(mouthShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  mouthGeo.center();
  const mouthInterior = new THREE.Mesh(mouthGeo, mouthDarkMat);
  mouthGroup.add(mouthInterior);

  // Crisp subtle white upper teeth strip peeking cleanly inside the mouth
  const teethStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.048), teethMat);
  teethStrip.position.set(0, 0.018, 0.006);
  mouthGroup.add(teethStrip);

  headGroup.add(mouthGroup);

  // Thick knitted Red & Green Snowflake Scarf wrapping snugly beneath the mouth
  const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.135, 16, 32), scarfMat);
  scarfCollar.rotation.x = Math.PI / 2 + 0.05;
  scarfCollar.position.set(0, 1.38, 0.08);
  scarfCollar.scale.set(1.06, 0.92, 0.96);
  scarfCollar.castShadow = assets.castShadow;
  bodyGroup.add(scarfCollar);

  // Scarf knot & animated tail draping gracefully down the VIEWER'S RIGHT shoulder (past the F.E.S patch!)
  const scarfKnot = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), scarfMat);
  scarfKnot.position.set(0.48, 1.32, 0.44);
  scarfKnot.scale.set(1.12, 0.88, 0.92);
  bodyGroup.add(scarfKnot);

  const scarfSegments: THREE.Mesh[] = [];
  let prevAnchor: THREE.Object3D = bodyGroup;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.24 - i * 0.012, 0.25, 0.082), scarfMat);
    if (i === 0) {
      seg.position.set(0.56, 1.24, 0.48);
      seg.rotation.set(-0.14, 0.22, -0.18);
    } else {
      seg.position.set(0.03, -0.22, 0.01);
    }
    seg.castShadow = assets.castShadow;
    prevAnchor.add(seg);
    scarfSegments.push(seg);
    prevAnchor = seg;
  }

  // Chunky crimson & green wool tassel fringe at the end of the scarf tail
  for (let t = -3; t <= 3; t++) {
    const tassel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.018, 0.14, 6),
      t % 2 === 0 ? santaRedMat : new THREE.MeshStandardMaterial({ color: 0x165232, roughness: 0.92 }),
    );
    tassel.position.set(t * 0.03, -0.18, 0);
    prevAnchor.add(tassel);
  }

  // Thick fluffy Red Santa Claus Hat tilted toward the viewer's RIGHT with large white pom-pom!
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.04, 0.16, -0.02);
  hatGroup.rotation.z = -0.18;
  hatGroup.rotation.x = -0.1;
  headGroup.add(hatGroup);

  // Thick snow-white fluffy faux-fur brim curving cleanly across the upper brow
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.61, 0.155, 16, 32), fluffyWhiteMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.scale.set(1.06, 0.96, 0.98);
  hatBrim.castShadow = assets.castShadow;
  hatGroup.add(hatBrim);

  // Plush crimson velvet dome + curved drooping tail
  const hatBaseDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.61, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
    santaRedMat,
  );
  hatBaseDome.scale.set(1.04, 1.02, 0.96);
  hatBaseDome.position.set(0, 0.03, 0);
  hatBaseDome.castShadow = assets.castShadow;
  hatGroup.add(hatBaseDome);

  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.16, 0),
    new THREE.Vector3(0.18, 0.56, -0.04),
    new THREE.Vector3(0.56, 0.52, -0.06),
    new THREE.Vector3(0.84, 0.14, 0.06),
  ]);
  const hatTail = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 22, 0.22, 14, false), santaRedMat);
  hatTail.castShadow = assets.castShadow;
  hatGroup.add(hatTail);

  const hatTipCap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 14), santaRedMat);
  hatTipCap.position.set(0.86, 0.08, 0.08);
  hatTipCap.rotation.z = -2.45;
  hatGroup.add(hatTipCap);

  const pomPomPivot = new THREE.Group();
  pomPomPivot.position.set(0.88, -0.04, 0.12);
  const pomPom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), fluffyWhiteMat);
  pomPom.castShadow = assets.castShadow;
  pomPomPivot.add(pomPom);
  hatGroup.add(pomPomPivot);

  return {
    group,
    bodyGroup,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    rightForearmPivot,
    leftLegPivot,
    rightLegPivot,
    scarfSegments,
    pomPomPivot,
    vestLightBulbs,
    vestFrontMaterial: vestFrontMat,
    dispose: () => {
      vestPatchMap.dispose();
      vestPatchEmissive.dispose();
      vestPatchBump.dispose();
      scarfMap.dispose();
      scarfBump.dispose();
    },
  };
}

/**
 * Builds either the sleek metallic deep-blue sporty SUV (left) or the bold pearl-white
 * pickup truck (right) matching the official reference artwork, complete with bright
 * icy-white LED headlights, snow dusting, alloy/off-road tires, and a big red bow!
 */
export function createChristmasCar(
  paintColor: number,
  assets: SharedSceneAssets,
  bowColor = 0xcf1526,
  style: VehicleStyle = 'suv',
): THREE.Group {
  const car = new THREE.Group();
  const isTruck = style === 'truck';

  addContactShadow(car, isTruck ? 2.55 : 2.3, 1.25, assets.shadowTexture, 0.62);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: isTruck ? 0.35 : 0.78,
    roughness: isTruck ? 0.24 : 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091324,
    metalness: 0.42,
    roughness: 0.06,
    clearcoat: 1.0,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x13161d,
    roughness: 0.9,
    metalness: 0.04,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: isTruck ? 0x1b1f27 : 0xd0d9e6,
    roughness: 0.26,
    metalness: 0.88,
  });

  const trimDarkMat = new THREE.MeshStandardMaterial({
    color: 0x151820,
    roughness: 0.45,
    metalness: 0.5,
  });

  // Bright icy-white LED headlights matching the dramatic blue-white headlight bounce in the reference!
  const headlightLedMat = new THREE.MeshStandardMaterial({
    color: 0xf4fbff,
    emissive: new THREE.Color(0xaee2ff),
    emissiveIntensity: 2.8,
    roughness: 0.1,
  });

  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xedf4fc,
    roughness: 0.94,
    metalness: 0.0,
  });

  if (isTruck) {
    // Bold Pearl-White Pickup Truck (taller stance, chunky tires, wide LED lightbar, hood bow!)
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.96, 2.02), paintMat);
    lowerBody.position.y = 0.98;
    lowerBody.castShadow = assets.castShadow;
    lowerBody.receiveShadow = true;
    car.add(lowerBody);

    // Tall squared crew cab greenhouse
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.88, 1.88), paintMat);
    cab.position.set(0.05, 1.86, 0);
    cab.castShadow = assets.castShadow;
    car.add(cab);

    // Dark tinted windshield + side windows
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.7, 1.72), glassMat);
    windshield.position.set(1.1, 1.86, 0);
    windshield.rotation.z = -0.22;
    car.add(windshield);

    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.56, 1.92), glassMat);
    sideWin.position.set(0.05, 1.88, 0);
    car.add(sideWin);

    // Roof snow cap
    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 1.62), snowCapMat);
    roofSnow.position.set(0.05, 2.32, 0);
    car.add(roofSnow);

    // Hood snow patch
    const hoodSnow = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.06, 1.62), snowCapMat);
    hoodSnow.position.set(1.52, 1.48, 0);
    car.add(hoodSnow);

    // Bold dark front grille + rugged bumper
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 1.38), trimDarkMat);
    grille.position.set(2.22, 1.04, 0);
    car.add(grille);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 2.08), trimDarkMat);
    bumper.position.set(2.24, 0.62, 0);
    car.add(bumper);

    // Iconic icy-white horizontal LED headlights
    for (const side of [-0.72, 0.72]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.44), headlightLedMat);
      led.position.set(2.22, 1.12, side);
      car.add(led);
    }

    // Rugged knobby oversized pickup tires resting flush on y = 0
    const tireGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.4, 22);
    const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12);
    const wheelCoords: Array<[number, number]> = [
      [1.42, 0.96],
      [1.42, -0.96],
      [-1.42, 0.96],
      [-1.42, -0.96],
    ];
    wheelCoords.forEach(([wx, wz]) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wx, 0.54, wz);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = assets.castShadow;
      wGroup.add(tire);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      wGroup.add(rim);
      car.add(wGroup);
    });

    // Big glossy crimson red Christmas bow mounted snugly on the front hood/grille edge!
    const bow = createRibbonBow(bowColor, 1.25);
    bow.position.set(1.88, 1.56, 0);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -0.05;
    car.add(bow);

    const ribbonBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.06, 1.88),
      new THREE.MeshPhysicalMaterial({ color: bowColor, roughness: 0.28, clearcoat: 0.7 }),
    );
    ribbonBand.position.set(1.66, 1.47, 0);
    car.add(ribbonBand);
  } else {
    // Sleek Metallic Deep-Blue Sporty Coupe SUV (matching left vehicle in the reference!)
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.72, 1.8), paintMat);
    lowerBody.position.y = 0.68;
    lowerBody.castShadow = assets.castShadow;
    lowerBody.receiveShadow = true;
    car.add(lowerBody);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 1.66), paintMat);
    hood.position.set(1.26, 1.04, 0);
    hood.rotation.z = -0.09;
    car.add(hood);

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.35, 0);
    cabinShape.lineTo(0.95, 0);
    cabinShape.lineTo(0.32, 0.66);
    cabinShape.lineTo(-0.98, 0.58);
    cabinShape.closePath();

    const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
      depth: 1.54,
      bevelEnabled: true,
      bevelSegments: 3,
      bevelSize: 0.07,
      bevelThickness: 0.07,
    });
    cabinGeo.center();
    const cabin = new THREE.Mesh(cabinGeo, glassMat);
    cabin.position.set(-0.26, 1.32, 0);
    cabin.castShadow = assets.castShadow;
    car.add(cabin);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 1.52), paintMat);
    roofCap.position.set(-0.34, 1.68, 0);
    car.add(roofCap);

    // Light snow dusting across hood & roof
    const hoodSnow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 1.36), snowCapMat);
    hoodSnow.position.set(1.3, 1.16, 0);
    hoodSnow.rotation.z = -0.09;
    car.add(hoodSnow);

    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.055, 1.24), snowCapMat);
    roofSnow.position.set(-0.34, 1.75, 0);
    car.add(roofSnow);

    // Dark sporty front grille + splitter
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.92), trimDarkMat);
    grille.position.set(2.0, 0.62, 0);
    car.add(grille);

    // Sharp icy-white LED headlights
    for (const side of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.42), headlightLedMat);
      hl.position.set(1.98, 0.82, side);
      car.add(hl);
    }

    // 4 sleek multi-spoke alloy wheels resting flush on y = 0
    const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.28, 22);
    const rimGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.3, 12);
    const wheelCoords: Array<[number, number]> = [
      [1.28, 0.89],
      [1.28, -0.89],
      [-1.28, 0.89],
      [-1.28, -0.89],
    ];
    wheelCoords.forEach(([wx, wz]) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wx, 0.4, wz);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.castShadow = assets.castShadow;
      wGroup.add(tire);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      wGroup.add(rim);
      car.add(wGroup);
    });

    // Big glossy crimson Christmas bow right on the front hood!
    const bow = createRibbonBow(bowColor, 1.38);
    bow.position.set(1.36, 1.28, 0);
    bow.rotation.y = Math.PI / 2;
    bow.rotation.z = -0.09;
    car.add(bow);
  }

  return car;
}

/**
 * Builds the towering illuminated golden Christmas tree behind the blue SUV with a blazing 5-point star.
 */
export function createChristmasTree(assets: SharedSceneAssets): TreeRig {
  const group = new THREE.Group();
  group.name = 'ChristmasTree';

  addContactShadow(group, 2.7, 2.7, assets.shadowTexture, 0.56);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3f2616, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.15, 12), trunkMat);
  trunk.position.y = 0.57;
  group.add(trunk);

  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x0e3d23,
    roughness: 0.86,
    metalness: 0.02,
  });

  const tiers = [
    { y: 1.85, r: 2.38, h: 1.9 },
    { y: 2.88, r: 2.0, h: 1.75 },
    { y: 3.82, r: 1.62, h: 1.6 },
    { y: 4.65, r: 1.26, h: 1.44 },
    { y: 5.4, r: 0.92, h: 1.26 },
    { y: 6.1, r: 0.58, h: 1.04 },
  ];
  tiers.forEach((tier, idx) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 16), pineMat);
    cone.position.y = tier.y;
    cone.rotation.y = idx * 0.35;
    cone.castShadow = assets.castShadow;
    cone.receiveShadow = true;
    group.add(cone);
  });

  // Warm golden glowing spiral garland lights matching the bokeh glow in the reference
  const garlandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 70; i++) {
    const t = i / 70;
    const angle = t * Math.PI * 10;
    const y = 1.15 + t * 5.05;
    const radius = 2.22 * (1 - t * 0.78);
    garlandPts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 110, 0.045, 6, false),
    new THREE.MeshStandardMaterial({
      color: 0xffd166,
      roughness: 0.25,
      metalness: 0.85,
      emissive: new THREE.Color(0xffae26),
      emissiveIntensity: 0.85,
    }),
  );
  group.add(garland);

  // Abundant warm golden & amber fairy bulbs echoing the luminous reference tree
  const bulbColors = [0xffe184, 0xffba42, 0xfff3cb];
  const bulbMaterials = bulbColors.map(
    (c) =>
      new THREE.MeshStandardMaterial({
        color: c,
        emissive: new THREE.Color(c),
        emissiveIntensity: 2.35,
        roughness: 0.14,
      }),
  );
  const bulbGeo = new THREE.SphereGeometry(0.088, 10, 8);
  for (let i = 0; i < 62; i++) {
    const t = 0.04 + (i / 62) * 0.92;
    const angle = i * 1.38;
    const y = 1.15 + t * 5.05;
    const radius = 2.26 * (1 - t * 0.78);
    const bulb = new THREE.Mesh(bulbGeo, bulbMaterials[i % bulbMaterials.length]);
    bulb.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    group.add(bulb);
  }

  // Radiant glowing 5-point golden star topper
  const starGroup = new THREE.Group();
  starGroup.position.y = 6.95;
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.68 : 0.28;
    const sx = Math.cos(angle) * r;
    const sy = -Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  starGeo.center();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffeba0,
    emissive: new THREE.Color(0xffbe38),
    emissiveIntensity: 2.8,
    roughness: 0.18,
    metalness: 0.6,
  });
  starGroup.add(new THREE.Mesh(starGeo, starMat));
  group.add(starGroup);

  const treeLight = new THREE.PointLight(0xffcb66, 18, 20, 1.4);
  treeLight.position.set(0, 4.8, 1.4);
  group.add(treeLight);

  return { group, starGroup, bulbMaterials, treeLight };
}

/**
 * Builds the charming 3-ball Snowman with black top hat + crimson band, red/green scarf,
 * orange carrot nose, coal eyes/smile/buttons, and branched stick arms.
 */
export function createSnowman(assets: SharedSceneAssets): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Snowman';

  const { map: scarfMap, bumpMap: scarfBump } = createScarfTexture(assets.maxAnisotropy);
  addContactShadow(group, 0.9, 0.9, assets.shadowTexture, 0.5);

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6fd,
    roughness: 0.9,
    metalness: 0.0,
  });
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x101318,
    roughness: 0.35,
    metalness: 0.15,
  });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf26b1d, roughness: 0.62 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.78 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc81c2c, roughness: 0.5 });
  const stickMat = new THREE.MeshStandardMaterial({ color: 0x52341f, roughness: 0.92 });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: scarfMap,
    bumpMap: scarfBump,
    bumpScale: 0.028,
    roughness: 0.92,
  });

  const base = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), snowMat);
  base.position.y = 0.58;
  base.scale.set(1.06, 0.9, 1.04);
  base.castShadow = assets.castShadow;
  group.add(base);

  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.49, 20, 16), snowMat);
  mid.position.y = 1.42;
  mid.castShadow = assets.castShadow;
  group.add(mid);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), snowMat);
  head.position.y = 2.08;
  head.castShadow = assets.castShadow;
  group.add(head);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 12, 24), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.78;
  group.add(scarf);

  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.068), scarfMat);
  scarfTail.position.set(0.22, 1.52, 0.34);
  scarfTail.rotation.set(-0.22, 0.15, -0.18);
  group.add(scarfTail);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.055, 20), hatMat);
  hatBrim.position.y = 2.38;
  hatBrim.rotation.z = 0.08;
  hatBrim.castShadow = assets.castShadow;
  group.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.5, 20), hatMat);
  hatCrown.position.set(-0.02, 2.64, 0);
  hatCrown.rotation.z = 0.08;
  hatCrown.castShadow = assets.castShadow;
  group.add(hatCrown);

  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.288, 0.288, 0.085, 20), ribbonMat);
  hatBand.position.set(-0.004, 2.45, 0);
  hatBand.rotation.z = 0.08;
  group.add(hatBand);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.36, 12), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 2.08, 0.47);
  group.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), coalMat);
    eye.position.set(side * 0.125, 2.18, 0.315);
    group.add(eye);
  }
  for (let i = -2; i <= 2; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), coalMat);
    dot.position.set(i * 0.068, 1.94 + Math.abs(i) * 0.018, 0.325);
    group.add(dot);
  }

  for (const by of [1.56, 1.38, 1.18]) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), coalMat);
    btn.position.set(0, by, 0.47);
    group.add(btn);
  }

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.82, 8), stickMat);
    arm.position.set(side * 0.7, 1.56, 0);
    arm.rotation.z = side * -1.05;
    arm.castShadow = assets.castShadow;
    group.add(arm);

    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.28, 6), stickMat);
    twig.position.set(side * 0.92, 1.74, 0.02);
    twig.rotation.z = side * -0.4;
    group.add(twig);
  }

  return group;
}

/**
 * Builds a snowflake-patterned Christmas gift box wrapped in red or dark green paper
 * with glossy crimson satin bows and light snow dusting on the lid.
 */
export function createGiftBox(
  w: number,
  h: number,
  d: number,
  wrapTexture: THREE.CanvasTexture,
  ribbonColor: number,
  assets: SharedSceneAssets,
): THREE.Group {
  const gift = new THREE.Group();
  addContactShadow(gift, Math.max(w, d) * 0.72, Math.max(w, d) * 0.72, assets.shadowTexture, 0.44);

  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: wrapTexture,
    roughness: 0.62,
    metalness: 0.08,
  });
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: ribbonColor,
    roughness: 0.25,
    metalness: 0.14,
    clearcoat: 0.72,
  });
  const snowDustMat = new THREE.MeshStandardMaterial({
    color: 0xf2f7fe,
    roughness: 0.94,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paperMat);
  base.position.y = h / 2;
  base.castShadow = assets.castShadow;
  base.receiveShadow = true;
  gift.add(base);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.07, h * 0.22, d * 1.07), paperMat);
  lid.position.y = h - h * 0.06;
  lid.castShadow = assets.castShadow;
  gift.add(lid);

  // Subtle soft snow rim patches resting on the gift lid
  const snowPatch = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 0.032, d * 0.35), snowDustMat);
  snowPatch.position.set(w * 0.14, h + 0.055, d * 0.26);
  gift.add(snowPatch);

  const bandW = Math.min(w, d) * 0.17;
  const rX = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, h * 1.06, bandW), ribbonMat);
  rX.position.y = h * 0.52;
  gift.add(rX);

  const rZ = new THREE.Mesh(new THREE.BoxGeometry(bandW, h * 1.06, d * 1.08), ribbonMat);
  rZ.position.y = h * 0.52;
  gift.add(rZ);

  const bow = createRibbonBow(ribbonColor, Math.min(w, d) * 0.74);
  bow.position.y = h + 0.08;
  gift.add(bow);

  return gift;
}

/**
 * Vintage Christmas street lamp with warm glowing glass lantern and mini wreath/bow.
 */
export function createLampPost(assets: SharedSceneAssets): {
  group: THREE.Group;
  bulbMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  addContactShadow(group, 0.52, 0.52, assets.shadowTexture, 0.42);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1a202b,
    roughness: 0.38,
    metalness: 0.78,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 10), ironMat);
  base.position.y = 0.32;
  group.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 3.65, 10), ironMat);
  pole.position.y = 2.3;
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.12, 10), ironMat);
  arm.position.y = 4.15;
  group.add(arm);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: new THREE.Color(0xffbd4f),
    emissiveIntensity: 2.0,
    roughness: 0.18,
  });
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.48, 8), bulbMat);
  lantern.position.y = 4.44;
  group.add(lantern);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 8), ironMat);
  cap.position.y = 4.8;
  group.add(cap);

  const wreath = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x145230, roughness: 0.85 }),
  );
  wreath.position.set(0, 3.18, 0.11);
  group.add(wreath);

  const miniBow = createRibbonBow(0xc92030, 0.34);
  miniBow.position.set(0, 3.04, 0.16);
  group.add(miniBow);

  return { group, bulbMat };
}

/**
 * Helper bundle to produce reusable snowflake red & green gift wrap textures.
 */
export function createGiftWrapLibrary(maxAnisotropy: number): {
  redWrap: THREE.CanvasTexture;
  greenWrap: THREE.CanvasTexture;
  dispose: () => void;
} {
  const redWrap = createGiftWrapTexture('#a81726', maxAnisotropy);
  const greenWrap = createGiftWrapTexture('#134d2e', maxAnisotropy);
  return {
    redWrap,
    greenWrap,
    dispose: () => {
      redWrap.dispose();
      greenWrap.dispose();
    },
  };
}

/**
 * Builds the deep snowy winter courtyard, chunky snowbanks flanking the vehicles & gifts,
 * multi-tier dark emerald alpine pine forest ring, cozy cabins, and overhead string lights.
 */
export function createCourtyardEnvironment(assets: SharedSceneAssets): {
  group: THREE.Group;
  stringLightBulbs: THREE.Mesh[];
  dispose: () => void;
} {
  const group = new THREE.Group();

  const snowMaps = createSnowGroundMaps(assets.maxAnisotropy);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: snowMaps.map,
    bumpMap: snowMaps.bumpMap,
    bumpScale: 0.14,
    roughnessMap: snowMaps.roughnessMap,
    roughness: 0.9,
    metalness: 0.04,
  });

  const ground = new THREE.Mesh(new THREE.CircleGeometry(78, 48), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Sculpted lumpy foreground & mid snowdrifts giving authentic deep-winter texture
  const snowDriftMat = new THREE.MeshStandardMaterial({
    color: 0xd9e5f5,
    bumpMap: snowMaps.bumpMap,
    bumpScale: 0.12,
    roughness: 0.94,
  });
  const driftCoords: Array<[number, number, number, number, number]> = [
    [-4.8, -0.3, 1.9, 0.36, 1.2],
    [-2.4, -0.8, 1.2, 0.25, 0.9],
    [3.8, -0.1, 1.8, 0.34, 1.15],
    [5.6, -0.8, 2.0, 0.42, 1.3],
    [-6.2, -3.2, 2.4, 0.45, 1.5],
    [6.4, -3.6, 2.4, 0.48, 1.6],
  ];
  const driftGeo = new THREE.SphereGeometry(1, 16, 12);
  driftCoords.forEach(([dx, dz, sx, sy, sz]) => {
    const mound = new THREE.Mesh(driftGeo, snowDriftMat);
    mound.position.set(dx, -0.05, dz);
    mound.scale.set(sx, sy, sz);
    mound.receiveShadow = true;
    group.add(mound);
  });

  // Perimeter lush multi-tier pine forest ring fading cleanly into night-blue horizon fog
  const treeCount = 58;
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1.3, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x332014, roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

  const tierLowGeo = new THREE.ConeGeometry(1.65, 2.5, 9);
  const tierMidGeo = new THREE.ConeGeometry(1.28, 2.35, 9);
  const tierTopGeo = new THREE.ConeGeometry(0.82, 2.0, 9);
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });
  const tierLow = new THREE.InstancedMesh(tierLowGeo, foliageMat, treeCount);
  const tierMid = new THREE.InstancedMesh(tierMidGeo, foliageMat, treeCount);
  const tierTop = new THREE.InstancedMesh(tierTopGeo, foliageMat, treeCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const pineColors = [0x092818, 0x0c3320, 0x0f3d26, 0x072013];

  for (let i = 0; i < treeCount; i++) {
    const angle = (i / treeCount) * Math.PI * 2 + ((i % 3) - 1) * 0.04;
    const frontGap = Math.cos(angle - Math.PI / 2) > 0.72;
    const radius = frontGap ? 36 + (i % 5) * 3 : 17.5 + (i % 6) * 3.5;
    const scale = 0.85 + ((i * 37) % 100) / 140;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;

    dummy.position.set(tx, 0.65 * scale, tz);
    dummy.scale.set(scale, scale, scale);
    dummy.rotation.y = i * 0.7;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    color.setHex(pineColors[i % pineColors.length]);
    dummy.position.set(tx, 1.9 * scale, tz);
    dummy.updateMatrix();
    tierLow.setMatrixAt(i, dummy.matrix);
    tierLow.setColorAt(i, color);

    dummy.position.set(tx, 3.25 * scale, tz);
    dummy.updateMatrix();
    tierMid.setMatrixAt(i, dummy.matrix);
    tierMid.setColorAt(i, color);

    dummy.position.set(tx, 4.55 * scale, tz);
    dummy.updateMatrix();
    tierTop.setMatrixAt(i, dummy.matrix);
    tierTop.setColorAt(i, color);
  }
  [trunks, tierLow, tierMid, tierTop].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  });

  // Subtle snow hills around perimeter for seamless horizon blending
  const hillGeo = new THREE.SphereGeometry(9, 18, 12);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0xaec4e0, roughness: 0.94 });
  const hillPlacements: Array<[number, number, number, number]> = [
    [-22, -18, 1.5, 0.35],
    [24, -19, 1.7, 0.4],
    [0, -28, 2.2, 0.42],
    [-28, 4, 1.2, 0.25],
    [28, 5, 1.3, 0.28],
  ];
  hillPlacements.forEach(([hx, hz, sx, sy]) => {
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(hx, -1.6, hz);
    hill.scale.set(sx, sy, 1.0);
    group.add(hill);
  });

  // Distant overhead festive string lights draped softly above the horizon
  const stringLightBulbs: THREE.Mesh[] = [];
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x101520 });
  const stringBulbColors = [0xffcf56, 0xff4d5e, 0xfff0c2, 0x35c98e];
  const spans: Array<[THREE.Vector3, THREE.Vector3]> = [
    [new THREE.Vector3(-6.8, 4.5, 1.8), new THREE.Vector3(6.8, 4.5, 1.8)],
    [new THREE.Vector3(-6.8, 4.5, -5.2), new THREE.Vector3(6.8, 4.5, -5.2)],
  ];
  const bulbGeo = new THREE.SphereGeometry(0.082, 8, 8);

  spans.forEach(([start, end], sIdx) => {
    const mid = start.clone().lerp(end, 0.5);
    mid.y -= 0.72;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.014, 5, false), wireMat);
    group.add(wire);

    const bulbsOnSpan = 9;
    for (let i = 1; i < bulbsOnSpan; i++) {
      const pt = curve.getPoint(i / bulbsOnSpan);
      const col = stringBulbColors[(i + sIdx) % stringBulbColors.length];
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: new THREE.Color(col),
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const bulb = new THREE.Mesh(bulbGeo, mat);
      bulb.position.copy(pt);
      bulb.position.y -= 0.07;
      group.add(bulb);
      stringLightBulbs.push(bulb);
    }
  });

  return {
    group,
    stringLightBulbs,
    dispose: () => {
      snowMaps.map.dispose();
      snowMaps.bumpMap.dispose();
      snowMaps.roughnessMap.dispose();
    },
  };
}
