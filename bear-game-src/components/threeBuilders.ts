import * as THREE from 'three';
import { Player } from '../types';

// --- Detailed 3D Environment Props ---

export function buildPineTree(scale = 1, color = 0x15803d): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * scale, 0.1 * scale, 0.36 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
  );
  trunk.position.y = 0.18 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 });
  const layers = [
    { r: 0.36, h: 0.42, y: 0.42 },
    { r: 0.28, h: 0.38, y: 0.64 },
    { r: 0.19, h: 0.34, y: 0.85 },
  ];
  layers.forEach((l) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(l.r * scale, l.h * scale, 10), leafMat);
    cone.position.y = l.y * scale;
    cone.castShadow = true;
    g.add(cone);
  });
  return g;
}

export function buildRoundTree(scale = 1, color = 0x65a30d): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055 * scale, 0.085 * scale, 0.36 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
  );
  trunk.position.y = 0.18 * scale;
  trunk.castShadow = true;
  const puff1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.27 * scale, 12, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  );
  puff1.position.y = 0.48 * scale;
  puff1.castShadow = true;
  const puff2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.18 * scale, 10, 10),
    new THREE.MeshStandardMaterial({ color, roughness: 0.7 })
  );
  puff2.position.set(0.12 * scale, 0.56 * scale, 0.08 * scale);
  puff2.castShadow = true;
  g.add(trunk, puff1, puff2);
  return g;
}

export function buildAppleTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085 * scale, 0.13 * scale, 0.48 * scale, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.9 })
  );
  trunk.position.y = 0.24 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.72 });
  const cMain = new THREE.Mesh(new THREE.SphereGeometry(0.38 * scale, 12, 12), canopyMat);
  cMain.position.y = 0.66 * scale;
  cMain.castShadow = true;
  const cSub = new THREE.Mesh(new THREE.SphereGeometry(0.26 * scale, 10, 10), canopyMat);
  cSub.position.set(0.22 * scale, 0.56 * scale, 0.14 * scale);
  cSub.castShadow = true;
  const cTop = new THREE.Mesh(new THREE.SphereGeometry(0.22 * scale, 10, 10), canopyMat);
  cTop.position.set(-0.14 * scale, 0.84 * scale, -0.08 * scale);
  cTop.castShadow = true;
  g.add(cMain, cSub, cTop);

  const appleMat = new THREE.MeshStandardMaterial({
    color: 0xff2424,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  [
    [0.28, 0.68, 0.24],
    [-0.28, 0.7, 0.2],
    [0.06, 0.88, -0.22],
    [-0.18, 0.55, -0.28],
    [0.22, 0.52, -0.18],
    [0.02, 0.64, 0.34],
    [-0.08, 0.84, 0.18],
  ].forEach(([ax, ay, az]) => {
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 10, 10), appleMat);
    apple.position.set(ax * scale, ay * scale, az * scale);
    g.add(apple);
  });

  return g;
}

export function buildOrchardCluster(): THREE.Group {
  const g = new THREE.Group();
  const mainTree = buildAppleTree(1.18);
  mainTree.position.set(-0.24, 0, -0.18);
  const sideTree = buildAppleTree(0.86);
  sideTree.position.set(0.32, 0, 0.24);
  g.add(mainTree, sideTree);

  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.15, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 })
  );
  crate.position.set(0.14, 0.075, -0.26);
  crate.castShadow = true;
  g.add(crate);

  const appleMat = new THREE.MeshStandardMaterial({
    color: 0xff2424,
    emissive: 0x991b1b,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  [
    [0.09, 0.17, -0.24],
    [0.19, 0.17, -0.28],
    [0.14, 0.22, -0.26],
  ].forEach(([x, y, z]) => {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), appleMat);
    a.position.set(x, y, z);
    g.add(a);
  });

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.76, 0.84, 6),
    new THREE.MeshBasicMaterial({ color: 0xf87171, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.rotation.z = Math.PI / 6;
  ring.position.y = 0.015;
  g.add(ring);

  return g;
}

export function buildMountainProp(seed: number): THREE.Group {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, flatShading: true });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 });

  const h1 = 1.05 + (seed % 3) * 0.2;
  const peak1 = new THREE.Mesh(new THREE.ConeGeometry(0.54, h1, 8), rockMat);
  peak1.position.set(0, h1 / 2, 0);
  peak1.rotation.y = seed;
  peak1.castShadow = true;
  const cap1 = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 10), snowMat);
  cap1.scale.set(1, 1.15, 1);
  cap1.position.set(0, h1 * 0.78, 0);
  g.add(peak1, cap1);

  const peak2 = new THREE.Mesh(new THREE.ConeGeometry(0.37, h1 * 0.64, 7), rockMat);
  peak2.position.set(-0.34, (h1 * 0.64) / 2, 0.22);
  peak2.castShadow = true;
  const cap2 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), snowMat);
  cap2.position.set(-0.34, h1 * 0.52, 0.22);
  g.add(peak2, cap2);

  return g;
}

export function buildWaterfall(): THREE.Group {
  const g = new THREE.Group();
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.86,
    roughness: 0.15,
  });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.74, 2.2, 0.14), waterMat);
  sheet.position.set(0, -1.05, 0.78);
  g.add(sheet);

  const foamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
  for (let i = 0; i < 5; i++) {
    const foam = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 2) * 0.05, 8, 8), foamMat);
    foam.position.set((i - 2) * 0.17, -2.1, 0.82);
    g.add(foam);
  }
  return g;
}

export function buildShelterTower(): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xcbc5bd, roughness: 0.9, flatShading: true });
  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.95 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, flatShading: true });
  const glowMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.2 });

  // Circular low stone wall around tower (matching hand-drawn map!)
  const wallSegments = 12;
  for (let i = 0; i < wallSegments; i++) {
    if (i === 3) continue; // Gate opening
    const a = (i / wallSegments) * Math.PI * 2;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.24, 0.13), darkStoneMat);
    block.position.set(Math.cos(a) * 0.74, 0.12, Math.sin(a) * 0.74);
    block.rotation.y = -a + Math.PI / 2;
    block.castShadow = true;
    g.add(block);
  }

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.7, 8), stoneMat);
  base.position.y = 0.35;
  base.castShadow = true;
  g.add(base);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.06), woodMat);
  door.position.set(0, 0.16, 0.41);
  g.add(door);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.35, 0.54, 8), stoneMat);
  shaft.position.y = 0.94;
  shaft.castShadow = true;
  g.add(shaft);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.05), glowMat);
    win.position.set(Math.sin(a) * 0.33, 0.96, Math.cos(a) * 0.33);
    win.rotation.y = a;
    g.add(win);
  }

  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.42, 0.065), woodMat);
    post.position.set(Math.cos(angle) * 0.23, 1.4, Math.sin(angle) * 0.23);
    g.add(post);
  }

  const bell = new THREE.Mesh(
    new THREE.ConeGeometry(0.15, 0.22, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.78, roughness: 0.22 })
  );
  bell.position.y = 1.42;
  bell.name = 'shelter-bell';
  g.add(bell);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.52, 8), roofMat);
  roof.position.y = 1.86;
  roof.castShadow = true;
  g.add(roof);

  const light = new THREE.PointLight(0xfde68a, 1.3, 5);
  light.position.set(0, 1.45, 0);
  g.add(light);

  return g;
}

export function buildBearCave(): THREE.Group {
  const g = new THREE.Group();
  // Position Skull Mountain toward the back of the hex so the bear stands clearly in front
  g.position.set(0, 0, -0.28);

  const skullBoneMat = new THREE.MeshStandardMaterial({ color: 0xc8bfb0, roughness: 0.86, flatShading: true });
  const rockRidgeMat = new THREE.MeshStandardMaterial({ color: 0x91887a, roughness: 0.94, flatShading: true });
  const hollowDarkMat = new THREE.MeshStandardMaterial({ color: 0x090807, roughness: 1 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.35 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.88, flatShading: true });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.88, flatShading: true });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    roughness: 0.15,
    transparent: true,
    opacity: 0.9,
  });
  const foamMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.45 });

  // 1. Hollowed-out Mountain Base: Left flank, Right flank, and Back wall (NO solid center!)
  [-0.36, 0.36].forEach((sx, idx) => {
    const flank = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 6), rockRidgeMat);
    flank.scale.set(1.05, 1.0, 1.35);
    flank.position.set(sx, 0.31, -0.02);
    flank.rotation.y = idx === 0 ? 0.3 : -0.3;
    flank.castShadow = true;
    flank.receiveShadow = true;
    g.add(flank);

    const outerRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), rockRidgeMat);
    outerRock.position.set(sx * 1.45, 0.14, 0.08);
    outerRock.castShadow = true;
    g.add(outerRock);
  });

  // Back wall behind the hollow mouth (creates deep cave shadow without blocking the mouth opening)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.16), rockRidgeMat);
  backWall.position.set(0, 0.28, -0.32);
  backWall.castShadow = true;
  g.add(backWall);

  const innerShadowWall = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), hollowDarkMat);
  innerShadowWall.position.set(0, 0.26, -0.23);
  g.add(innerShadowWall);

  // Dark cave floor inside the hollow mouth
  const caveFloor = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), hollowDarkMat);
  caveFloor.rotation.x = -Math.PI / 2;
  caveFloor.position.set(0, 0.025, -0.02);
  g.add(caveFloor);

  // 2. Rounded Skull Cranium perched above the hollow mouth
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), skullBoneMat);
  cranium.scale.set(1.08, 0.94, 0.96);
  cranium.position.set(0, 0.74, -0.04);
  cranium.castShadow = true;
  g.add(cranium);

  // Temple / Cheekbone arches framing the hollow mouth
  [-0.24, 0.24].forEach((cx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.26), skullBoneMat);
    cheek.position.set(cx, 0.56, 0.14);
    cheek.castShadow = true;
    g.add(cheek);
  });

  // Brow ridge
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.16), skullBoneMat);
  brow.position.set(0, 0.72, 0.29);
  g.add(brow);

  // Upper Jaw Arch (overhanging the hollow mouth!)
  const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.22), skullBoneMat);
  upperJaw.position.set(0, 0.48, 0.22);
  upperJaw.castShadow = true;
  g.add(upperJaw);

  // Deep Recessed Eye Sockets
  [-0.14, 0.14].forEach((ex) => {
    const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.12, 12), hollowDarkMat);
    socket.rotation.x = Math.PI / 2;
    socket.position.set(ex, 0.62, 0.30);
    g.add(socket);
  });

  // Nasal Cavity (dark upside-down triangle)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 3), hollowDarkMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.53, 0.33);
  g.add(nose);

  // Lower Jaw Pillars (left & right of the hollow mouth opening)
  [-0.22, 0.22].forEach((jx) => {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.22), skullBoneMat);
    jaw.position.set(jx, 0.28, 0.18);
    jaw.castShadow = true;
    g.add(jaw);
  });

  // Upper Teeth Row hanging over the hollow mouth void
  [-0.14, -0.084, -0.028, 0.028, 0.084, 0.14].forEach((tx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.07, 0.045), toothMat);
    tooth.position.set(tx, 0.405, 0.31);
    g.add(tooth);
  });

  // Lower Teeth flanking the waterfall
  [-0.14, 0.14].forEach((tx) => {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.06, 0.045), toothMat);
    tooth.position.set(tx, 0.22, 0.28);
    g.add(tooth);
  });

  // 3. Waterfall pouring straight out of the hollowed mouth!
  const waterStreamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.23, -0.06),
    new THREE.Vector3(0, 0.22, 0.22),
    new THREE.Vector3(0, 0.14, 0.36),
    new THREE.Vector3(0, 0.03, 0.42),
  ]);
  const waterRibbon = new THREE.Mesh(
    new THREE.TubeGeometry(waterStreamCurve, 12, 0.11, 6, false),
    waterMat
  );
  waterRibbon.scale.set(1.35, 0.55, 1.0);
  g.add(waterRibbon);

  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.32, 16), waterMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, 0.025, 0.48);
  g.add(pool);

  [-0.1, -0.03, 0.04, 0.1].forEach((fx, i) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 2) * 0.018, 7, 7), foamMat);
    puff.position.set(fx, 0.055, 0.43 + (i % 2) * 0.035);
    g.add(puff);
  });

  // 4. Moss & Green Bushes on Skull Cranium and Mountain Flanks
  const bushSpots: Array<[number, number, number, number]> = [
    [-0.31, 0.96, -0.06, 0.11],
    [0.26, 0.98, -0.1, 0.1],
    [0.04, 1.08, -0.12, 0.09],
    [-0.52, 0.36, 0.02, 0.13],
    [0.52, 0.32, 0.04, 0.12],
    [-0.44, 0.1, 0.28, 0.1],
    [0.44, 0.1, 0.26, 0.1],
  ];
  bushSpots.forEach(([bx, by, bz, br], i) => {
    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(br, 0),
      i % 2 === 0 ? mossMat : bushMat
    );
    bush.position.set(bx, by, bz);
    bush.castShadow = true;
    g.add(bush);
  });

  return g;
}

export function buildStartCamp(isPrimary: boolean): THREE.Group {
  const g = new THREE.Group();
  const orangeTentMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.85, flatShading: true });
  const greyTentMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.85, flatShading: true });

  const tent1 = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.5, 4), isPrimary ? orangeTentMat : greyTentMat);
  tent1.position.set(-0.22, 0.25, -0.14);
  tent1.rotation.y = Math.PI / 4;
  tent1.castShadow = true;
  g.add(tent1);

  if (isPrimary) {
    const logMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.3, 6), logMat);
      log.position.set(0.28, 0.04, 0.2);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i * Math.PI) / 3;
      g.add(log);
    }

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.26, 6),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 2 })
    );
    flame.position.set(0.28, 0.17, 0.2);
    flame.name = 'campfire-flame';
    g.add(flame);

    const fireLight = new THREE.PointLight(0xf97316, 1.3, 4.5);
    fireLight.position.set(0.28, 0.35, 0.2);
    g.add(fireLight);

    // Wooden Signpost
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.44, 5), logMat);
    post.position.set(-0.34, 0.22, 0.35);
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.11, 0.035),
      new THREE.MeshStandardMaterial({ color: 0x92400e })
    );
    sign.position.set(-0.34, 0.36, 0.35);
    g.add(post, sign);
  }

  return g;
}

export function buildTreasureChest(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    metalness: 0.85,
    roughness: 0.2,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
  });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.32, 0.42), woodMat);
  body.position.y = 0.16;
  body.castShadow = true;
  g.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.4), woodMat);
  lid.position.set(0, 0.4, -0.22);
  lid.rotation.x = -0.9;
  g.add(lid);

  const goldPile = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 0), goldMat);
  goldPile.scale.set(1.2, 0.65, 0.9);
  goldPile.position.set(0, 0.3, 0.02);
  g.add(goldPile);

  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 8), goldMat);
    const a = (i / 6) * Math.PI * 2;
    coin.position.set(Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.34 + 0.1);
    g.add(coin);
  }

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 1.4 })
  );
  gem.position.y = 0.74;
  gem.name = 'treasure-gem';
  g.add(gem);

  const light = new THREE.PointLight(0xfacc15, 1.5, 4.5);
  light.position.y = 0.75;
  g.add(light);

  return g;
}

export function buildBridgeProp(isBroken: boolean): THREE.Group {
  const g = new THREE.Group();
  const plankMat = new THREE.MeshStandardMaterial({
    color: isBroken ? 0x292524 : 0x92400e,
    roughness: 0.9,
  });
  const postMat = new THREE.MeshStandardMaterial({
    color: isBroken ? 0x1c1917 : 0x78350f,
    roughness: 0.92,
  });

  if (!isBroken) {
    // Horizontal bridge spanning East-West (along X) to connect both riverbanks
    for (let i = -4; i <= 4; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.78), plankMat);
      plank.position.set(i * 0.21, 0.2, 0);
      plank.castShadow = true;
      g.add(plank);
    }
    // Side handrails spanning X
    const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.07, 0.06), plankMat);
    railFront.position.set(0, 0.39, 0.37);
    const railBack = railFront.clone();
    railBack.position.z = -0.37;
    g.add(railFront, railBack);

    // Support pilings reaching down into the flowing river
    [-0.86, 0, 0.86].forEach((px) => {
      [-0.37, 0.37].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.44, 6), postMat);
        post.position.set(px, 0.18, pz);
        post.castShadow = true;
        g.add(post);
      });
    });
  } else {
    const leftHalf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.74), plankMat);
    leftHalf.position.set(-0.62, 0.12, 0);
    leftHalf.rotation.z = -0.36;
    const rightHalf = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.74), plankMat);
    rightHalf.position.set(0.62, 0.12, 0);
    rightHalf.rotation.z = 0.36;
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 2 })
    );
    ember.position.set(0, 0.14, 0);
    g.add(leftHalf, rightHalf, ember);
  }
  return g;
}

// --- Detailed 3D Character & Bear Miniatures (Matching Reference Art) ---

export function buildPlayerMesh(player: Player): THREE.Group {
  const g = new THREE.Group();
  const colorNum = new THREE.Color(player.color).getHex();

  // Base Pedestal & Color Ring
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.4, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: 0x1c1917, metalness: 0.35, roughness: 0.65 })
  );
  ped.position.y = 0.04;
  ped.castShadow = true;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.37, 0.032, 12, 32),
    new THREE.MeshStandardMaterial({ color: colorNum, emissive: colorNum, emissiveIntensity: 0.55 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ped, ring);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf7c595, roughness: 0.62 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.35 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x452815, roughness: 0.8 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b3e1b, roughness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.25 });
  const furTrimMat = new THREE.MeshStandardMaterial({ color: 0xe7d3b0, roughness: 0.85 });

  // Rounded Storybook Boots (Hunter gets fur cuffs matching original art)
  [-0.095, 0.095].forEach((bx) => {
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.12, 14), bootMat);
    bootShaft.position.set(bx, 0.14, 0.02);
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 12), bootMat);
    bootToe.scale.set(0.95, 0.72, 1.32);
    bootToe.position.set(bx, 0.105, 0.058);
    g.add(bootShaft, bootToe);
    if (player.id === 'p4') {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.022, 8, 14), furTrimMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(bx, 0.2, 0.02);
      g.add(cuff);
    }
  });

  // Arms & Hands (poses tailored to match each character's original art!)
  const armColor =
    player.id === 'p1' ? 0x2f3a3c :
    player.id === 'p2' ? 0x1d4ed8 :
    player.id === 'p3' ? 0x6b3818 :
    player.id === 'p4' ? 0x15803d : 0x60a5fa;
  const armMat = new THREE.MeshStandardMaterial({ color: armColor, roughness: 0.65 });
  const handMat = player.id === 'p4' ? leatherMat : skinMat;
  [-1, 1].forEach((side) => {
    const isTycoonRightFist = player.id === 'p2' && side === -1;
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12), armMat);
    shoulder.position.set(side * 0.2, 0.56, 0.01);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.25, 14), armMat);
    if (isTycoonRightFist) {
      // Tycoon raises right fist!
      arm.position.set(side * 0.27, 0.6, 0.1);
      arm.rotation.z = 0.65;
      arm.rotation.x = -0.5;
    } else {
      arm.position.set(side * 0.245, 0.45, 0.02);
      arm.rotation.z = -side * 0.28;
    }
    arm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 12), handMat);
    if (isTycoonRightFist) {
      hand.position.set(side * 0.34, 0.71, 0.18);
    } else {
      hand.position.set(side * 0.285, 0.33, 0.04);
    }
    g.add(shoulder, arm, hand);
  });

  // High-poly Head, Ears & Cheek Blush
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 28, 24), skinMat);
  head.position.y = 0.81;
  head.castShadow = true;
  g.add(head);

  // Cute ears (for Tycoon, Minister, Hunter, Mayor)
  if (player.id !== 'p1') {
    [-0.215, 0.215].forEach((ex) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), skinMat);
      ear.scale.set(0.6, 1.0, 0.8);
      ear.position.set(ex, 0.8, 0.01);
      g.add(ear);
    });
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), skinMat);
  nose.position.set(0, 0.785, 0.216);
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf4978e, roughness: 0.75 });
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), cheekMat);
  cheekL.scale.set(1.2, 0.75, 0.45);
  cheekL.position.set(-0.12, 0.755, 0.178);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.12;
  g.add(nose, cheekL, cheekR);

  // Eyes (sized & styled per character)
  const eyeScale = player.id === 'p1' ? 1.28 : player.id === 'p4' ? 1.15 : 0.92;
  [-0.075, 0.075].forEach((ex) => {
    if (player.id === 'p4') {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 12), whiteMat);
      sclera.scale.set(1.0, 1.12, 0.55);
      sclera.position.set(ex, 0.825, 0.192);
      g.add(sclera);
    }
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.028 * eyeScale, 14, 12), darkMat);
    iris.scale.set(0.92, 1.15, 0.7);
    iris.position.set(ex, 0.822, 0.202);
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.009 * eyeScale, 8, 8), whiteMat);
    catchlight.position.set(ex - 0.009, 0.834, 0.216);
    g.add(iris, catchlight);
  });

  // --- DISTINCT FACIAL EXPRESSIONS (Eyebrows + Mouth) matching original portraits! ---
  if (player.id === 'p1') {
    // 小紅帽: Fierce V-furrowed brown brows + determined little pout/frown
    const browMat = new THREE.MeshStandardMaterial({ color: 0x3b1f0b, roughness: 0.6 });
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.022), browMat);
      brow.position.set(side * 0.075, 0.872, 0.208);
      brow.rotation.z = -side * 0.28; // Furrowed inward V-angle!
      g.add(brow);
    });
    const pout = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.007, 8, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 })
    );
    pout.position.set(0, 0.728, 0.208); // Downward frown arch!
    g.add(pout);
  } else if (player.id === 'p2') {
    // 大富豪: Thick golden furrowed brows + wide-open shouting O-mouth!
    const goldBrowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.024), goldBrowMat);
      brow.position.set(side * 0.075, 0.875, 0.206);
      brow.rotation.z = -side * 0.3;
      g.add(brow);
    });
    const openMouth = new THREE.Mesh(
      new THREE.SphereGeometry(0.042, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })
    );
    openMouth.scale.set(0.95, 1.25, 0.55);
    openMouth.position.set(0, 0.728, 0.205);
    const tongue = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    tongue.position.set(0, 0.71, 0.214);
    g.add(openMouth, tongue);
  } else if (player.id === 'p3') {
    // 大臣: Heavy stern eyebrows + serious downward frown
    const sternBrowMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.6 });
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.028, 0.024), sternBrowMat);
      brow.position.set(side * 0.075, 0.872, 0.206);
      brow.rotation.z = -side * 0.26;
      g.add(brow);
    });
    const frown = new THREE.Mesh(
      new THREE.TorusGeometry(0.03, 0.008, 8, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x78350f })
    );
    frown.position.set(0, 0.725, 0.208);
    g.add(frown);
  } else if (player.id === 'p4') {
    // 獵人: Neat confident dark brows + warm hero smile
    const blackBrowMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5 });
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.024, 0.022), blackBrowMat);
      brow.position.set(side * 0.075, 0.882, 0.205);
      brow.rotation.z = side * 0.08;
      g.add(brow);
    });
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.04, 0.008, 8, 14, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x9a3412 })
    );
    smile.rotation.x = Math.PI;
    smile.position.set(0, 0.752, 0.206);
    g.add(smile);
  } else {
    // 村長: Gentle arched white brows + warm smile under fluffy mustache/beard
    const whiteBrowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.022, 0.022), whiteBrowMat);
      brow.position.set(side * 0.075, 0.88, 0.205);
      brow.rotation.z = side * 0.14;
      g.add(brow);
    });
  }

  if (player.id === 'p1') {
    // 小紅帽 (Matches redhood.jpg!): Charcoal dress, brown waist sash + bow, red hood & cape with neck tie, bob hair + bangs, woven basket
    const redFabric = new THREE.MeshStandardMaterial({ color: 0xc2331d, roughness: 0.62 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.65 });

    // Dark charcoal dress (no white apron, matches original illustration!)
    const dress = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.295, 0.52, 24),
      new THREE.MeshStandardMaterial({ color: 0x2f3a3c, roughness: 0.78 })
    );
    dress.position.y = 0.37;
    dress.castShadow = true;

    // Brown waist sash + front tied ribbon bow
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.195, 0.065, 22), leatherMat);
    belt.position.y = 0.43;
    [-0.04, 0.04].forEach((bx, idx) => {
      const bowLoop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), leatherMat);
      bowLoop.scale.set(1.3, 0.7, 0.6);
      bowLoop.position.set(bx, 0.43, 0.195);
      const ribbonTail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.018), leatherMat);
      ribbonTail.position.set(bx * 0.9, 0.36, 0.2);
      ribbonTail.rotation.z = idx === 0 ? 0.22 : -0.22;
      g.add(bowLoop, ribbonTail);
    });

    // Flowing red cape + red bow knot at collar
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 0.58, 24, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      new THREE.MeshStandardMaterial({ color: 0xc2331d, side: THREE.DoubleSide, roughness: 0.62 })
    );
    cape.position.set(0, 0.41, -0.04);
    cape.castShadow = true;

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.04, 12, 24), redFabric);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.62, -0.01);

    const neckKnot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), redFabric);
    neckKnot.position.set(0, 0.60, 0.18);
    [-0.055, 0.055].forEach((bx, idx) => {
      const tie = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 10), redFabric);
      tie.rotation.z = idx === 0 ? -1.1 : 1.1;
      tie.position.set(bx, 0.58, 0.175);
      g.add(tie);
    });

    // Red Hood covering top & back ONLY (skin face completely clear!)
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.265, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      redFabric
    );
    hood.position.set(0, 0.81, -0.055);
    hood.rotation.x = -0.62;
    hood.castShadow = true;

    // Bob-cut chestnut hair + jagged bangs framing cheeks (matching redhood.jpg!)
    const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.222, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.34), hairMat);
    bangs.position.set(0, 0.86, 0.02);
    bangs.rotation.x = 0.12;
    [-1, 1].forEach((side) => {
      const bobSide = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.22, 12), hairMat);
      bobSide.position.set(side * 0.172, 0.74, 0.04);
      bobSide.rotation.z = side * 0.12;
      g.add(bobSide);
    });

    // Woven Wicker Basket held in left hand (+X)
    const basket = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.095, 0.15, 16),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
    );
    basket.position.set(0.31, 0.25, 0.08);
    basket.castShadow = true;
    const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.018, 10, 18), leatherMat);
    basketRim.rotation.x = Math.PI / 2;
    basketRim.position.set(0.31, 0.325, 0.08);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.016, 8, 16, Math.PI), leatherMat);
    handle.position.set(0.31, 0.33, 0.08);
    g.add(dress, belt, cape, collar, neckKnot, hood, bangs, basket, basketRim, handle);
  } else if (player.id === 'p2') {
    // 大富豪 (Matches tycoon.jpg!): Blue coat with gold trim & buttons, red cape with gold collar clasp, blonde quiff, 3-prong gold crown, TRADING book
    const suit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.285, 0.52, 22),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 })
    );
    suit.position.y = 0.37;
    suit.castShadow = true;

    // Gold vertical placket & buttons
    const placket = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.44, 0.03), goldMat);
    placket.position.set(0, 0.36, 0.24);
    [0.52, 0.44].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), goldMat);
      btn.position.set(0.04, by, 0.245);
      g.add(btn);
    });

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.255, 0.075, 22), leatherMat);
    belt.position.y = 0.34;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.045), goldMat);
    buckle.position.set(0, 0.34, 0.25);

    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.56, 20, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.65 })
    );
    cape.position.set(0, 0.4, -0.05);
    const goldClasp = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 14, Math.PI), goldMat);
    goldClasp.rotation.x = Math.PI;
    goldClasp.position.set(0, 0.6, 0.2);

    // Blonde quiff hair
    const blondeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
    const quiff = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      blondeMat
    );
    quiff.position.set(0, 0.87, 0.03);
    quiff.rotation.x = -0.18;
    const waveFront = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), blondeMat);
    waveFront.scale.set(1.5, 0.72, 1.1);
    waveFront.position.set(-0.04, 0.96, 0.14);

    // 3-prong gold crown with gold ball tips
    const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.135, 0.12, 16), goldMat);
    crownBase.position.y = 1.05;
    [-0.105, 0, 0.105].forEach((px, idx) => {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.12, 10), goldMat);
      tip.position.set(px, 1.15, idx === 1 ? 0.05 : -0.02);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), goldMat);
      ball.position.set(px, 1.21, idx === 1 ? 0.05 : -0.02);
      g.add(tip, ball);
    });

    // TRADING book in left hand
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.25, 0.19), leatherMat);
    book.position.set(0.29, 0.4, 0.14);
    const bookGold = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.14), goldMat);
    bookGold.position.set(0.29, 0.43, 0.14);
    g.add(suit, placket, belt, buckle, cape, goldClasp, quiff, waveFront, crownBase, book, bookGold);
  } else if (player.id === 'p3') {
    // 大臣 (Matches minister.jpg!): Brown robe + dark sash, red cape with round gold clasp, tall gold cylindrical hat with top knob, golden scroll
    const robe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.285, 0.54, 22),
      new THREE.MeshStandardMaterial({ color: 0x6b3818, roughness: 0.74 })
    );
    robe.position.y = 0.37;
    robe.castShadow = true;
    const sash = new THREE.Mesh(
      new THREE.CylinderGeometry(0.215, 0.225, 0.075, 22),
      new THREE.MeshStandardMaterial({ color: 0x3b1f0b, roughness: 0.8 })
    );
    sash.position.y = 0.4;
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.56, 20, 1, true, Math.PI * 0.25, Math.PI * 1.5),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, side: THREE.DoubleSide, roughness: 0.65 })
    );
    cape.position.set(0, 0.4, -0.05);
    const clasp = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), goldMat);
    clasp.position.set(0, 0.59, 0.195);

    // Dark brown hair at sides/back + tall gold cylindrical hat
    const sideHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x3b1f0b, roughness: 0.7 })
    );
    sideHair.position.set(0, 0.82, -0.04);
    sideHair.rotation.x = -0.5;

    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.19, 0.22, 20),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })
    );
    hat.position.y = 1.03;
    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.022, 8, 22), goldMat);
    hatBand.rotation.x = Math.PI / 2;
    hatBand.position.y = 0.94;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 12), goldMat);
    knob.position.y = 1.17;
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.34, 12), goldMat);
    scroll.position.set(-0.28, 0.47, 0.15);
    scroll.rotation.z = 0.35;
    g.add(robe, sash, cape, clasp, sideHair, hat, hatBand, knob, scroll);
  } else if (player.id === 'p4') {
    // 獵人 (Matches hunter.jpg!): Green tunic + capelet, cross-straps with silver buckle, black messy hair, feathered hat, quiver, bow & silver dagger
    const tunic = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.27, 0.52, 22),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 })
    );
    tunic.position.y = 0.37;
    tunic.castShadow = true;

    // Cross-straps + waist belt with silver buckle
    [-0.55, 0.55].forEach((tilt) => {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.34, 0.36), leatherMat);
      strap.position.set(0, 0.49, 0.01);
      strap.rotation.z = tilt;
      g.add(strap);
    });
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.075, 22), leatherMat);
    belt.position.y = 0.35;
    const silverBuckle = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.07, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.2 })
    );
    silverBuckle.position.set(0, 0.35, 0.225);

    // Green cape
    const cape = new THREE.Mesh(
      new THREE.ConeGeometry(0.33, 0.54, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4),
      new THREE.MeshStandardMaterial({ color: 0x166534, side: THREE.DoubleSide, roughness: 0.7 })
    );
    cape.position.set(0, 0.4, -0.05);

    // Messy black hair peeking under hat
    const blackHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.225, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 })
    );
    blackHair.position.set(0, 0.86, 0.01);

    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.68 })
    );
    brim.position.y = 0.96;
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.24, 18),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.68 })
    );
    crown.position.y = 1.08;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 18), leatherMat);
    hatBand.position.y = 0.99;
    const feather = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
    );
    feather.position.set(0.17, 1.12, 0);
    feather.rotation.z = -0.5;

    const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.38, 12), leatherMat);
    quiver.position.set(-0.14, 0.6, -0.21);
    quiver.rotation.z = 0.35;
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.026, 10, 20, Math.PI), leatherMat);
    bow.position.set(0.28, 0.45, 0.12);
    bow.rotation.z = -Math.PI / 2;
    const dagger = new THREE.Mesh(
      new THREE.ConeGeometry(0.038, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.18 })
    );
    dagger.position.set(-0.28, 0.36, 0.14);
    dagger.rotation.x = Math.PI / 2;
    g.add(tunic, belt, silverBuckle, cape, blackHair, brim, crown, hatBand, feather, quiver, bow, dagger);
  } else {
    // 村長 (Hayao Miyazaki Prototype): Light-blue collared shirt, cream apron, sculpted white hair/mustache/beard, round black glasses, sketchbook & pencil
    const shirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.265, 0.52, 22),
      new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.72 })
    );
    shirt.position.y = 0.37;
    shirt.castShadow = true;
    const apron = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.25, 0.44, 16, 1, false, -0.65, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.8 })
    );
    apron.position.set(0, 0.34, 0.02);
    const whiteHair = new THREE.Mesh(
      new THREE.SphereGeometry(0.232, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 })
    );
    whiteHair.position.set(0, 0.83, -0.02);
    whiteHair.rotation.x = -0.25;
    const beard = new THREE.Mesh(
      new THREE.ConeGeometry(0.145, 0.25, 14),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.58 })
    );
    beard.rotation.x = Math.PI;
    beard.position.set(0, 0.64, 0.14);
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    const lensL = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.012, 10, 20), glassMat);
    lensL.position.set(-0.075, 0.82, 0.215);
    const lensR = lensL.clone();
    lensR.position.x = 0.075;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.015), glassMat);
    bridge.position.set(0, 0.82, 0.215);
    const sketchbook = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
    );
    sketchbook.position.set(-0.28, 0.44, 0.12);
    const pencil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.42, 10),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b })
    );
    pencil.position.set(0.29, 0.56, 0.14);
    pencil.rotation.z = -0.35;
    g.add(shirt, apron, whiteHair, beard, lensL, lensR, bridge, sketchbook, pencil);
  }

  return g;
}

export function buildBearMesh(isBoss: boolean): THREE.Group {
  const g = new THREE.Group();
  const furColor = isBoss ? 0x6b3e26 : 0x854d0e;
  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.85, flatShading: true });
  const snoutMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: isBoss ? 0xef4444 : 0x111827,
    emissive: isBoss ? 0xdc2626 : 0x000000,
    emissiveIntensity: isBoss ? 2 : 0,
  });
  const clawMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.5 });

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.04, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.9 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  g.add(ring);

  const s = isBoss ? 1.22 : 1.0;

  // Legs
  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.13 * s, 0.28 * s, 8), furMat);
  legL.position.set(-0.18 * s, 0.14 * s, 0);
  const legR = legL.clone();
  legR.position.x = 0.18 * s;
  g.add(legL, legR);

  // Muscular / Chunky Torso
  const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36 * s, 1), furMat);
  body.scale.set(1.12, 1.22, 0.95);
  body.position.y = 0.5 * s;
  body.castShadow = true;
  g.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26 * s, 1), furMat);
  head.position.set(0, 0.98 * s, 0.06);
  head.castShadow = true;
  g.add(head);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.085 * s, 8, 8), furMat);
  earL.position.set(-0.21 * s, 1.19 * s, 0.04);
  const earR = earL.clone();
  earR.position.x = 0.21 * s;
  g.add(earL, earR);

  // Snout + Nose + White Fangs
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.19 * s, 0.15 * s, 0.15), snoutMat);
  snout.position.set(0, 0.92 * s, 0.27 * s);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 6, 6),
    new THREE.MeshStandardMaterial({ color: 0x1c1917 })
  );
  nose.position.set(0, 0.97 * s, 0.35 * s);
  const fangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const fangL = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.08, 5), fangMat);
  fangL.rotation.x = Math.PI;
  fangL.position.set(-0.05 * s, 0.85 * s, 0.34 * s);
  const fangR = fangL.clone();
  fangR.position.x = 0.05 * s;
  g.add(snout, nose, fangL, fangR);

  // Fierce Eyebrows + Eyes
  const browMat = new THREE.MeshStandardMaterial({ color: 0x1c1917 });
  const browL = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.028 * s, 0.03), browMat);
  browL.position.set(-0.095 * s, 1.07 * s, 0.27 * s);
  browL.rotation.z = -0.3;
  const browR = browL.clone();
  browR.position.x = 0.095 * s;
  browR.rotation.z = 0.3;
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.038, 6, 6), eyeMat);
  eyeL.position.set(-0.095 * s, 1.02 * s, 0.26 * s);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.095 * s;
  g.add(browL, browR, eyeL, eyeR);

  // Arms + Claws
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.15 * s, 0.4 * s, 0.15 * s), furMat);
  armL.position.set(-0.39 * s, isBoss ? 0.72 * s : 0.5, 0.12);
  armL.rotation.x = isBoss ? -1.1 : -0.4;
  armL.rotation.z = isBoss ? 0.7 : 0.2;
  const armR = armL.clone();
  armR.position.x = 0.39 * s;
  armR.rotation.z = isBoss ? -0.7 : -0.2;
  g.add(armL, armR);

  if (isBoss) {
    // Steam puffs from nostrils (matching Reference 2!)
    const steamMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    const puffL = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), steamMat);
    puffL.position.set(-0.14, 1.05 * s, 0.42 * s);
    const puffR = puffL.clone();
    puffR.position.x = 0.14;
    const clawL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), clawMat);
    clawL.position.set(-0.52 * s, 0.92 * s, 0.28);
    const clawR = clawL.clone();
    clawR.position.x = 0.52 * s;
    g.add(puffL, puffR, clawL, clawR);
  }

  return g;
}

/**
 * Laputa (Castle in the Sky) floating island underside:
 * ancient stone hemisphere, glowing levitation crystal core, and long hanging tree roots.
 */
export function buildLaputaUnderside(): THREE.Group {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.94,
    flatShading: true,
  });
  const darkEarthMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f2f,
    roughness: 0.96,
    flatShading: true,
  });
  const rootBarkMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d2e,
    roughness: 0.92,
    flatShading: true,
  });
  const rootTipMat = new THREE.MeshStandardMaterial({
    color: 0x463022,
    roughness: 0.94,
    flatShading: true,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.9,
    flatShading: true,
  });
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });

  // 1. Sculpted Laputa stone-and-earth underside dome (sized for expanded island)
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(7.9, 18, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
    stoneMat
  );
  dome.scale.set(1.08, 0.52, 1.02);
  dome.position.y = -0.25;
  g.add(dome);

  // Ancient concentric stone ring & glowing Aetherium crystal core
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.24, 8, 24),
    darkEarthMat
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -3.1;
  g.add(ring);

  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalMat);
  coreCrystal.scale.set(0.9, 1.45, 0.9);
  coreCrystal.position.y = -3.75;
  g.add(coreCrystal);

  // 2. Long Primary Twisting Tree Roots hanging deep into the sky
  const primaryCount = 10;
  for (let i = 0; i < primaryCount; i++) {
    const angle = (i / primaryCount) * Math.PI * 2 + (i % 2) * 0.18;
    const startR = 1.6 + (i % 3) * 1.35;
    const sx = Math.cos(angle) * startR;
    const sz = Math.sin(angle) * startR;

    const length = 10.5 + (i % 4) * 1.6; // 10.5 to 15.3 units deep!
    const swayAngle = angle + (i % 2 === 0 ? 0.35 : -0.35);

    // Upper thick root segment
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, -1.1, sz),
      new THREE.Vector3(sx * 0.85 + Math.cos(swayAngle) * 0.6, -length * 0.22, sz * 0.85 + Math.sin(swayAngle) * 0.6),
      new THREE.Vector3(sx * 0.55 + Math.cos(angle + 0.5) * 0.7, -length * 0.5, sz * 0.55 + Math.sin(angle + 0.5) * 0.7),
    ]);
    const upperGeo = new THREE.TubeGeometry(upperCurve, 14, 0.36 - (i % 3) * 0.04, 7, false);
    const upperMesh = new THREE.Mesh(upperGeo, rootBarkMat);
    g.add(upperMesh);

    // Lower long tapering root segment reaching deep into the clouds
    const midPt = upperCurve.getPoint(1);
    const lowerCurve = new THREE.CatmullRomCurve3([
      midPt,
      new THREE.Vector3(midPt.x * 0.72 + Math.sin(i * 2.1) * 0.7, -length * 0.76, midPt.z * 0.72 + Math.cos(i * 2.1) * 0.7),
      new THREE.Vector3(midPt.x * 0.38 + Math.cos(i * 1.7) * 0.5, -length, midPt.z * 0.38 + Math.sin(i * 1.7) * 0.5),
    ]);
    const lowerGeo = new THREE.TubeGeometry(lowerCurve, 12, 0.16, 6, false);
    const lowerMesh = new THREE.Mesh(lowerGeo, rootTipMat);
    g.add(lowerMesh);

    // Mossy foliage patches clinging to upper roots
    const mossPt = upperCurve.getPoint(0.35);
    const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), mossMat);
    moss.position.copy(mossPt);
    moss.scale.set(1.2, 0.8, 1.1);
    g.add(moss);
  }

  // 3. Secondary Hanging Rootlets & Outer Rim Tendrils
  const tendrilCount = 16;
  for (let i = 0; i < tendrilCount; i++) {
    const angle = (i / tendrilCount) * Math.PI * 2 + 0.12;
    const r = 4.2 + (i % 4) * 0.85;
    const sx = Math.cos(angle) * r;
    const sz = Math.sin(angle) * r;
    const depth = 5.0 + (i % 5) * 1.35;

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, -0.45, sz),
      new THREE.Vector3(sx * 0.92 + Math.sin(i) * 0.45, -depth * 0.42, sz * 0.92 + Math.cos(i) * 0.45),
      new THREE.Vector3(sx * 0.72 - Math.cos(i) * 0.35, -depth * 0.78, sz * 0.72 - Math.sin(i) * 0.35),
      new THREE.Vector3(sx * 0.58, -depth, sz * 0.58),
    ]);
    const geo = new THREE.TubeGeometry(curve, 10, 0.085 + (i % 2) * 0.035, 5, false);
    g.add(new THREE.Mesh(geo, i % 3 === 0 ? mossMat : rootTipMat));
  }

  return g;
}

/**
 * Fluffy Miyazaki-style cloud cluster
 */
export function buildCloudCluster(scale = 1, puffCount = 5, opacity = 0.92): THREE.Group {
  const c = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef9c3,
    emissiveIntensity: 0.08,
    roughness: 0.95,
    transparent: opacity < 1,
    opacity,
  });

  for (let i = 0; i < puffCount; i++) {
    const t = i / Math.max(1, puffCount - 1) - 0.5; // -0.5 .. 0.5
    const radius = (0.72 - Math.abs(t) * 0.42) * scale;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), cloudMat);
    puff.position.set(
      t * 1.45 * scale,
      (1 - Math.abs(t) * 2) * 0.22 * scale,
      ((i % 2) - 0.5) * 0.38 * scale
    );
    puff.scale.set(1.15, 0.82, 1.0);
    c.add(puff);
  }
  return c;
}

/**
 * Vintage Miyazaki-style biplane that occasionally flies past the floating island.
 * Nose points along +Z.
 */
export function buildAirplane(): THREE.Group {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.15 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.65 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });

  // Fuselage (oriented along Z)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.09, 1.05, 8), redMat);
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  // Engine cowling nose
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.18, 8), metalMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.56;
  g.add(nose);

  // Upper & lower biplane wings
  const topWing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.04, 0.34), creamMat);
  topWing.position.set(0, 0.24, 0.16);
  topWing.castShadow = true;
  const botWing = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.04, 0.3), redMat);
  botWing.position.set(0, -0.08, 0.14);
  botWing.castShadow = true;
  g.add(topWing, botWing);

  // Wing struts
  [-0.45, 0.45].forEach((sx) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.32, 5), metalMat);
    strut.position.set(sx, 0.08, 0.15);
    g.add(strut);
  });

  // Tail fin & horizontal stabilizer
  const tailH = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.03, 0.2), creamMat);
  tailH.position.set(0, 0.04, -0.46);
  const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.22), redMat);
  tailV.position.set(0, 0.14, -0.46);
  g.add(tailH, tailV);

  // Spinning nose propeller
  const propGroup = new THREE.Group();
  propGroup.name = 'airplane-propeller';
  propGroup.position.set(0, 0, 0.67);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.02), propMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.46, 0.02), propMat);
  const spinner = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), metalMat);
  propGroup.add(blade1, blade2, spinner);
  g.add(propGroup);

  // Subtle glowing wingtip nav lights (visible at dusk & night)
  const navLeft = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  navLeft.position.set(-0.77, 0.24, 0.16);
  const navRight = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  navRight.position.set(0.77, 0.24, 0.16);
  g.add(navLeft, navRight);

  return g;
}

/**
 * Generates a seamless repeating CanvasTexture for flowing river water.
 */
export function createWaterFlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, 0, 128, 128);

    // Subtle darker current bands
    ctx.fillStyle = 'rgba(14, 165, 233, 0.45)';
    ctx.fillRect(18, 0, 26, 128);
    ctx.fillRect(78, 0, 30, 128);

    // Flowing white/cyan ripple streaks (wrapped vertically for seamless scrolling)
    const streaks = [
      [24, 12, 5, 28],
      [62, 48, 6, 34],
      [98, 22, 4, 24],
      [42, 86, 5, 30],
      [84, 96, 6, 26],
      [14, 72, 4, 22],
      [110, 62, 4, 26],
    ];
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    streaks.forEach(([x, y, w, h]) => {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, w / 2);
      ctx.fill();
      if (y + h > 128) {
        ctx.beginPath();
        ctx.roundRect(x, y - 128, w, h, w / 2);
        ctx.fill();
      }
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  return tex;
}
