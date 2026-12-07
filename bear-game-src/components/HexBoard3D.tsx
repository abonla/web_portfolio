import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  HexCoordinate,
  TerrainType,
  Entity,
  Player,
  VisualEffect,
  LootDrop,
} from '../types';
import { coordToString, areHexesEqual } from '../utils';
import { MAP_DATA, TERRAIN_PROPERTIES, BEAR_SPAWN_POINT, SPAWN_POINT } from '../constants';
import { Compass, Eye, LocateFixed, Sparkles } from 'lucide-react';
import { buildPineTree, buildRoundTree, buildOrchardCluster, buildMountainProp, buildWaterfall, buildShelterTower, buildBearCave, buildStartCamp, buildTreasureChest, buildBridgeProp, buildPlayerMesh, buildBearMesh, buildLaputaUnderside, buildCloudCluster, buildAirplane, createWaterFlowTexture } from './threeBuilders';

interface HexBoard3DProps {
  players: Player[];
  bears: Entity[];
  reachableHexes: HexCoordinate[];
  onHexClick: (hex: HexCoordinate) => void;
  currentPlayer: Player | null;
  visualEffects: VisualEffect[];
  loot: LootDrop[];
  brokenBridges: HexCoordinate[];
  autoRotate?: boolean;
  turnCount?: number;
  bellVictory?: { ringerId: string; winnerId: string } | null;
}

const HEX_RADIUS = 1.05;

function hexToWorld(hex: HexCoordinate): THREE.Vector3 {
  const x = HEX_RADIUS * 1.5 * hex.q;
  const z = HEX_RADIUS * Math.sqrt(3) * (hex.r + hex.q / 2);
  return new THREE.Vector3(x, 0, z);
}

const TERRAIN_NAMES: Record<TerrainType, string> = {
  [TerrainType.GRASS]: '翠綠草地',
  [TerrainType.PLAINS]: '陽光平原',
  [TerrainType.FOREST]: '松木深林',
  [TerrainType.RIVER]: '清澈溪流',
  [TerrainType.MOUNTAIN]: '險峻雪崖',
  [TerrainType.BRIDGE]: '木造吊橋',
  [TerrainType.ORCHARD]: '豐收果園',
  [TerrainType.SHELTER]: '石牆鐘樓',
  [TerrainType.TREASURE]: '皇家寶藏崖',
  [TerrainType.START]: '冒險者營地',
};

const TERRAIN_HEIGHT: Record<TerrainType, number> = {
  [TerrainType.RIVER]: 0.14,
  [TerrainType.PLAINS]: 0.34,
  [TerrainType.GRASS]: 0.36,
  [TerrainType.BRIDGE]: 0.14,
  [TerrainType.ORCHARD]: 0.38,
  [TerrainType.START]: 0.38,
  [TerrainType.FOREST]: 0.4,
  [TerrainType.SHELTER]: 0.48,
  [TerrainType.TREASURE]: 0.5,
  [TerrainType.MOUNTAIN]: 0.56,
};

// Vibrant sunlit storybook diorama palette matching floating island references
const TERRAIN_COLORS: Record<TerrainType, { top: number; side: number }> = {
  [TerrainType.GRASS]: { top: 0x84cc16, side: 0x57534e },
  [TerrainType.PLAINS]: { top: 0xa3e635, side: 0x57534e },
  [TerrainType.FOREST]: { top: 0x4d7c0f, side: 0x44403c },
  [TerrainType.RIVER]: { top: 0x38bdf8, side: 0x0284c7 },
  [TerrainType.BRIDGE]: { top: 0xa16207, side: 0x0284c7 },
  [TerrainType.ORCHARD]: { top: 0x65a30d, side: 0x57534e },
  [TerrainType.SHELTER]: { top: 0xd6d3d1, side: 0x57534e },
  [TerrainType.TREASURE]: { top: 0xa8a29e, side: 0x44403c },
  [TerrainType.START]: { top: 0x99b83c, side: 0x57534e },
  [TerrainType.MOUNTAIN]: { top: 0x94a3b8, side: 0x475569 },
};

export const HexBoard3D: React.FC<HexBoard3DProps> = ({
  players,
  bears,
  reachableHexes,
  onHexClick,
  currentPlayer,
  visualEffects,
  loot,
  brokenBridges,
  autoRotate = false,
  turnCount = 1,
  bellVictory = null,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredHex, setHoveredHex] = useState<{ coord: HexCoordinate; terrain: TerrainType } | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const propsRef = useRef({
    players,
    bears,
    reachableHexes,
    onHexClick,
    currentPlayer,
    loot,
    brokenBridges,
    autoRotate,
    turnCount,
    bellVictory,
  });
  propsRef.current = {
    players,
    bears,
    reachableHexes,
    onHexClick,
    currentPlayer,
    loot,
    brokenBridges,
    autoRotate,
    turnCount,
    bellVictory,
  };

  const cameraCtrlRef = useRef<{
    setView: (mode: 'iso' | 'top' | 'focus') => void;
    spawnEffect: (pos: HexCoordinate, type: VisualEffect['type']) => void;
  } | null>(null);

  const seenEffectsRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    visualEffects.forEach((eff) => {
      if (!seenEffectsRef.current.has(eff.id)) {
        seenEffectsRef.current.add(eff.id);
        cameraCtrlRef.current?.spawnEffect(eff.position, eff.type);
      }
    });
  }, [visualEffects]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // Bright pastel-mint sunlit sky backdrop (matching isometric floating island references)
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9ad1c2);
    scene.fog = new THREE.FogExp2(0x9ad1c2, 0.012);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const initialFocusHex = !autoRotate
      ? propsRef.current.currentPlayer?.position || SPAWN_POINT
      : null;
    const initialFocusWorld = initialFocusHex ? hexToWorld(initialFocusHex) : null;
    if (initialFocusWorld) {
      camera.position.set(initialFocusWorld.x, 8.2, initialFocusWorld.z + 8.2);
    } else {
      camera.position.set(0, 12.5, 13.5);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('您的瀏覽器或裝置目前不支援 WebGL 3D 渲染。');
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.72;
    controls.minPolarAngle = 0.15;
    controls.minDistance = 6;
    controls.maxDistance = 34;
    if (initialFocusWorld) {
      controls.target.set(initialFocusWorld.x, 0.4, initialFocusWorld.z);
    } else {
      controls.target.set(0, 0.2, 0);
    }
    controls.update();

    // Warm Golden Sunlight + Soft Mint Sky Hemisphere
    const hemiLight = new THREE.HemisphereLight(0xf0fdf4, 0x3f6212, 1.25);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.9);
    sunLight.position.set(9, 17, 11);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 36;
    const d = 13;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xfef08a, 0.4);
    rimLight.position.set(-10, 6, -8);
    scene.add(rimLight);

    // Visible Sun & Moon Orbs in the Sky
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    scene.add(sunOrb);

    const moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.9, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    scene.add(moonOrb);

    // Night Starfield Dome
    const starCount = 280;
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.58; // Upper sky dome
      const radius = 32 + Math.random() * 14;
      starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = radius * Math.cos(phi) + 1.5;
      starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      const tint = 0.8 + Math.random() * 0.2;
      starColors[i * 3] = tint;
      starColors[i * 3 + 1] = tint;
      starColors[i * 3 + 2] = 1.0;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    // Vintage Miyazaki-style Airplane that periodically flies across the sky
    const airplane = buildAirplane();
    airplane.visible = false;
    scene.add(airplane);
    const airplanePropeller = airplane.getObjectByName('airplane-propeller');

    // Drifting White Fluffy Miyazaki Clouds around & below the Floating Island
    const cloudsGroup = new THREE.Group();
    const upperCloudSpecs: Array<[number, number, number, number, number]> = [
      [-11, 3.4, -8, 1.35, 5],
      [11.5, 2.9, -7, 1.5, 6],
      [-10.5, 2.2, 8.5, 1.25, 5],
      [10.5, 3.7, 7.5, 1.4, 5],
      [0, 4.6, -13, 1.8, 6],
      [-15, 0.8, 1, 1.6, 6],
      [15.5, 1.4, 0.5, 1.45, 5],
      [2.5, 3.8, 13.5, 1.55, 6],
      [-5.5, 5.2, -11, 1.1, 4],
      [6.5, 4.9, -10.5, 1.2, 5],
      [-13.5, 4.2, -3.5, 1.15, 4],
      [13.5, 4.5, 4.5, 1.3, 5],
      [-6.5, 1.2, 13, 1.3, 5],
      [7, 0.9, -12.5, 1.4, 5],
    ];
    upperCloudSpecs.forEach(([cx, cy, cz, sc, puffs]) => {
      const c = buildCloudCluster(sc, puffs, 0.94);
      c.position.set(cx, cy, cz);
      c.rotation.y = Math.atan2(-cx, -cz) + Math.PI / 2;
      cloudsGroup.add(c);
    });
    scene.add(cloudsGroup);

    // Lower Sea of Clouds weaving around Laputa's long hanging tree roots
    const lowerCloudsGroup = new THREE.Group();
    const lowerCloudSpecs: Array<[number, number, number, number, number]> = [
      [-7.5, -5.2, -5.5, 1.9, 6],
      [8.0, -6.0, -4.5, 2.1, 6],
      [-6.5, -7.4, 6.5, 2.0, 6],
      [7.2, -5.6, 6.8, 1.85, 5],
      [0.5, -8.8, -9.5, 2.3, 6],
      [-11.5, -6.8, 1.0, 2.0, 6],
      [12.0, -7.2, 1.5, 1.9, 5],
      [0, -10.5, 8.5, 2.2, 6],
      [-4.0, -11.8, -3.5, 2.4, 6],
      [4.5, -12.2, 3.5, 2.3, 6],
      [0, -13.6, 0, 2.6, 7],
      [-9.0, -9.5, -8.5, 1.75, 5],
      [9.5, -9.8, -8.0, 1.8, 5],
      [8.5, -10.2, 9.0, 1.7, 5],
    ];
    lowerCloudSpecs.forEach(([cx, cy, cz, sc, puffs]) => {
      const c = buildCloudCluster(sc, puffs, 0.86);
      c.position.set(cx, cy, cz);
      c.rotation.y = Math.atan2(-cx, -cz);
      lowerCloudsGroup.add(c);
    });
    scene.add(lowerCloudsGroup);

    // Rocky Underbelly Cone Cluster (makes the hex island float in the sky!)
    const underbellyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.95, flatShading: true });

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    // Laputa Castle in the Sky: ancient stone dome, crystal core & long hanging tree roots
    const laputaUnderside = buildLaputaUnderside();
    boardGroup.add(laputaUnderside);

    const clickableMeshes: THREE.Mesh[] = [];
    const tileMap = new Map<
      string,
      {
        coord: HexCoordinate;
        terrain: TerrainType;
        topY: number;
        highlightRing: THREE.Mesh;
        highlightFill: THREE.Mesh;
        bridgeProp?: THREE.Group;
        wasBroken?: boolean;
      }
    >();

    const animatedProps: { obj: THREE.Object3D; kind: string; phase: number }[] = [];
    let treasureChestObj: THREE.Group | null = null;
    const waterFlowTexture = createWaterFlowTexture();
    const flowingWaterTopMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: waterFlowTexture,
      roughness: 0.14,
      metalness: 0.25,
    });

    MAP_DATA.forEach((terrain, key) => {
      const [q, r] = key.split(',').map(Number);
      const coord = { q, r };
      const worldPos = hexToWorld(coord);
      const heightVal = TERRAIN_HEIGHT[terrain];
      const colors = TERRAIN_COLORS[terrain];

      const hexGroup = new THREE.Group();
      hexGroup.position.set(worldPos.x, 0, worldPos.z);

      const cylGeo = new THREE.CylinderGeometry(HEX_RADIUS * 0.96, HEX_RADIUS * 0.98, heightVal, 6);
      const matSide = new THREE.MeshStandardMaterial({ color: colors.side, roughness: 0.9, flatShading: true });
      const matTop =
        terrain === TerrainType.RIVER || terrain === TerrainType.BRIDGE
          ? flowingWaterTopMat
          : new THREE.MeshStandardMaterial({
              color: colors.top,
              roughness: 0.85,
              metalness: 0.05,
              flatShading: true,
            });

      const tileMesh = new THREE.Mesh(cylGeo, [matSide, matTop, matSide]);
      tileMesh.position.y = heightVal / 2;
      tileMesh.rotation.y = Math.PI / 6;
      tileMesh.castShadow = true;
      tileMesh.receiveShadow = true;
      tileMesh.userData = { coord, terrain };
      hexGroup.add(tileMesh);
      clickableMeshes.push(tileMesh);

      // Rocky Floating Island Cliff Underside per hex
      const rockDepth = 1.2 + ((Math.abs(q * 3 + r * 5) % 4) * 0.45);
      const underCliff = new THREE.Mesh(
        new THREE.ConeGeometry(HEX_RADIUS * 0.92, rockDepth, 6),
        underbellyMat
      );
      underCliff.rotation.x = Math.PI;
      underCliff.rotation.y = Math.PI / 6;
      underCliff.position.y = -rockDepth / 2 + 0.02;
      hexGroup.add(underCliff);

      // Cascading Waterfall on bottom river edge hex (-2, 6)
      if (q === -2 && r === 6) {
        const wf = buildWaterfall();
        wf.position.y = heightVal;
        hexGroup.add(wf);
      }

      // Subtle hex grid outline (matching Image 7)
      const borderGeo = new THREE.RingGeometry(HEX_RADIUS * 0.92, HEX_RADIUS * 0.96, 6);
      const borderMat = new THREE.MeshBasicMaterial({
        color: terrain === TerrainType.RIVER ? 0x7dd3fc : 0x14532d,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.35,
      });
      const border = new THREE.Mesh(borderGeo, borderMat);
      border.rotation.x = -Math.PI / 2;
      border.rotation.z = Math.PI / 6;
      border.position.y = heightVal + 0.008;
      hexGroup.add(border);

      // Reachable Highlight Fill & Ring
      const fillGeo = new THREE.CylinderGeometry(HEX_RADIUS * 0.88, HEX_RADIUS * 0.88, 0.03, 6);
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.35,
      });
      const highlightFill = new THREE.Mesh(fillGeo, fillMat);
      highlightFill.position.y = heightVal + 0.025;
      highlightFill.rotation.y = Math.PI / 6;
      highlightFill.visible = false;
      hexGroup.add(highlightFill);

      const ringGeo = new THREE.RingGeometry(HEX_RADIUS * 0.78, HEX_RADIUS * 0.92, 6);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x86efac,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      });
      const highlightRing = new THREE.Mesh(ringGeo, ringMat);
      highlightRing.rotation.x = -Math.PI / 2;
      highlightRing.rotation.z = Math.PI / 6;
      highlightRing.position.y = heightVal + 0.045;
      highlightRing.visible = false;
      hexGroup.add(highlightRing);

      const propHolder = new THREE.Group();
      propHolder.position.y = heightVal;
      hexGroup.add(propHolder);

      let bridgeProp: THREE.Group | undefined;

      if (areHexesEqual(coord, BEAR_SPAWN_POINT)) {
        // Bear Cave at (-3, 3) + surrounding pines
        propHolder.add(buildBearCave());
        const t = buildPineTree(0.75, 0x244c1d);
        t.position.set(0.45, 0, -0.25);
        propHolder.add(t);
      } else if (terrain === TerrainType.FOREST) {
        const t1 = buildPineTree(0.95, 0x15803d);
        t1.position.set(-0.28, 0, -0.2);
        const t2 = buildRoundTree(0.85, 0x65a30d);
        t2.position.set(0.3, 0, 0.22);
        propHolder.add(t1, t2);
      } else if (terrain === TerrainType.ORCHARD) {
        propHolder.add(buildOrchardCluster());
      } else if (terrain === TerrainType.GRASS && (Math.abs(q + r) % 2 === 0)) {
        // Decorative stepping stones & rocks
        const stone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.16, 0.04, 7),
          new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 })
        );
        stone.position.set(0.25, 0.02, -0.2);
        propHolder.add(stone);
      } else if (terrain === TerrainType.MOUNTAIN) {
        propHolder.add(buildMountainProp(Math.abs(q * 7 + r * 13)));
      } else if (terrain === TerrainType.SHELTER) {
        const tower = buildShelterTower();
        propHolder.add(tower);
        const bell = tower.getObjectByName('shelter-bell');
        if (bell) animatedProps.push({ obj: bell, kind: 'bell', phase: 0 });
      } else if (terrain === TerrainType.START) {
        const isPrimary = areHexesEqual(coord, SPAWN_POINT);
        const camp = buildStartCamp(isPrimary);
        propHolder.add(camp);
        const flame = camp.getObjectByName('campfire-flame');
        if (flame) animatedProps.push({ obj: flame, kind: 'flame', phase: q + r });
      } else if (terrain === TerrainType.TREASURE) {
        const chest = buildTreasureChest();
        chest.visible = !!autoRotate;
        treasureChestObj = chest;
        propHolder.add(chest);
        const gem = chest.getObjectByName('treasure-gem');
        if (gem) animatedProps.push({ obj: gem, kind: 'gem', phase: 0 });
      } else if (terrain === TerrainType.BRIDGE) {
        bridgeProp = buildBridgeProp(false);
        propHolder.add(bridgeProp);
      } else if (terrain === TerrainType.PLAINS) {
        const flowerColors = [0xf472b6, 0xfacc15, 0xffffff];
        for (let i = 0; i < 3; i++) {
          const fl = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 6, 6),
            new THREE.MeshStandardMaterial({ color: flowerColors[(Math.abs(q + r) + i) % 3] })
          );
          fl.position.set((i - 1) * 0.28, 0.03, ((i % 2) - 0.5) * 0.35);
          propHolder.add(fl);
        }
      }

      boardGroup.add(hexGroup);
      tileMap.set(key, {
        coord,
        terrain,
        topY: heightVal,
        highlightRing,
        highlightFill,
        bridgeProp,
        wasBroken: false,
      });
    });

    // Ambient Fireflies
    const fireflyCount = 40;
    const fireflyGeo = new THREE.BufferGeometry();
    const fireflyPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      fireflyPos[i * 3] = (Math.random() - 0.5) * 16;
      fireflyPos[i * 3 + 1] = 0.7 + Math.random() * 2.2;
      fireflyPos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
    const fireflyMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.11,
      transparent: true,
      opacity: 0.75,
    });
    const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
    scene.add(fireflies);

    const entityMeshes = new Map<
      string,
      {
        group: THREE.Group;
        currentPos: THREE.Vector3;
        targetPos: THREE.Vector3;
        hopProgress: number;
        hitShake: number;
        lungeDir: THREE.Vector3;
        lungeTimer: number;
      }
    >();

    const activeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.6, 6),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    activeRing.rotation.x = -Math.PI / 2;
    activeRing.visible = false;
    scene.add(activeRing);

    const lootGroup = new THREE.Group();
    scene.add(lootGroup);
    const lootMeshes = new Map<string, THREE.Group>();

    const active3DEffects: {
      group: THREE.Group;
      age: number;
      maxAge: number;
      update: (dt: number, progress: number) => void;
    }[] = [];

    // Grand Bell-Ringing Finale Stage (visible only during curBellVictory)
    const bellFinaleGroup = new THREE.Group();
    bellFinaleGroup.visible = false;
    scene.add(bellFinaleGroup);

    const ropeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 1.32, 8),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.45 })
    );
    ropeMesh.position.set(0, 1.65, 0.42);
    ropeMesh.rotation.x = 0.28;
    bellFinaleGroup.add(ropeMesh);

    const bellWaves: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const wave = new THREE.Mesh(
        new THREE.TorusGeometry(0.55, 0.038, 8, 32),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xfacc15 : 0xf97316,
          transparent: true,
          opacity: 0.9,
        })
      );
      wave.rotation.x = Math.PI / 2;
      wave.position.set(0, 2.15, 0);
      bellFinaleGroup.add(wave);
      bellWaves.push(wave);
    }

    const confettiColors = [0xfacc15, 0xef4444, 0x38bdf8, 0x4ade80, 0xf472b6];
    const finaleSparks: { mesh: THREE.Mesh; angle: number; radius: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 32; i++) {
      const sp = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.065, 0),
        new THREE.MeshBasicMaterial({ color: confettiColors[i % confettiColors.length] })
      );
      bellFinaleGroup.add(sp);
      finaleSparks.push({
        mesh: sp,
        angle: (i / 32) * Math.PI * 2,
        radius: 0.75 + (i % 4) * 0.45,
        speed: 1.2 + (i % 5) * 0.35,
        phase: i * 0.4,
      });
    }

    const spawnEffect = (pos: HexCoordinate, type: VisualEffect['type']) => {
      const world = hexToWorld(pos);
      const terrain = MAP_DATA.get(coordToString(pos)) || TerrainType.GRASS;
      const topY = TERRAIN_HEIGHT[terrain];
      const g = new THREE.Group();
      g.position.set(world.x, topY + 0.55, world.z);

      const colorMap: Record<VisualEffect['type'], number> = {
        SLASH: 0xfef08a,
        CLAW: 0xef4444,
        GOLD: 0xfacc15,
        HEAL: 0x4ade80,
        EXPLOSION: 0xf97316,
      };
      const col = colorMap[type];

      // Trigger hit-recoil shake on targets at `pos` & lunge on current player
      if (type === 'SLASH' || type === 'CLAW') {
        const curP = propsRef.current.currentPlayer;
        const allEnts = [...propsRef.current.players, ...propsRef.current.bears];
        allEnts.forEach((ent) => {
          const entry = entityMeshes.get(ent.id);
          if (!entry) return;
          if (areHexesEqual(ent.position, pos)) {
            entry.hitShake = 1.0;
          } else if (type === 'SLASH' && curP && ent.id === curP.id) {
            const dir = new THREE.Vector3(world.x - entry.currentPos.x, 0, world.z - entry.currentPos.z);
            if (dir.lengthSq() > 0.01) dir.normalize();
            entry.lungeDir.copy(dir);
            entry.lungeTimer = 1.0;
          }
        });
      }

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.055, 10, 28),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 })
      );
      ring.rotation.x = Math.PI / 2;
      g.add(ring);

      // Extra dramatic Slash Arcs & Sword Plunge for SLASH
      const slashArcs: THREE.Mesh[] = [];
      let swordGroup: THREE.Group | null = null;
      if (type === 'SLASH') {
        [-0.55, 0.55].forEach((tilt, idx) => {
          const arc = new THREE.Mesh(
            new THREE.TorusGeometry(0.82, 0.055, 8, 24, Math.PI * 0.9),
            new THREE.MeshBasicMaterial({
              color: idx === 0 ? 0xfef08a : 0xef4444,
              transparent: true,
              opacity: 1,
            })
          );
          arc.rotation.x = Math.PI / 2 + tilt;
          arc.rotation.z = idx === 0 ? -0.4 : 0.4;
          g.add(arc);
          slashArcs.push(arc);
        });

        swordGroup = new THREE.Group();
        const blade = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.85, 6),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
        );
        blade.rotation.x = Math.PI;
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.05, 0.06),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 })
        );
        guard.position.y = 0.4;
        swordGroup.add(blade, guard);
        swordGroup.position.y = 1.2;
        g.add(swordGroup);
      } else if (type === 'CLAW') {
        [-0.22, 0, 0.22].forEach((offset) => {
          const clawBar = new THREE.Mesh(
            new THREE.BoxGeometry(1.15, 0.06, 0.04),
            new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 1 })
          );
          clawBar.position.set(0, offset, 0.2);
          clawBar.rotation.z = 0.65;
          g.add(clawBar);
          slashArcs.push(clawBar);
        });
      }

      const sparkCount = type === 'SLASH' || type === 'CLAW' || type === 'EXPLOSION' ? 18 : 10;
      const sparks: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
      for (let i = 0; i < sparkCount; i++) {
        const sp = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.085, 0),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? col : 0xef4444, transparent: true, opacity: 1 })
        );
        const angle = (i / sparkCount) * Math.PI * 2;
        const speed = type === 'SLASH' || type === 'CLAW' ? 2.6 : 1.8;
        const vel = new THREE.Vector3(Math.cos(angle) * speed, 1.8 + Math.random() * 1.8, Math.sin(angle) * speed);
        g.add(sp);
        sparks.push({ mesh: sp, vel });
      }

      scene.add(g);
      active3DEffects.push({
        group: g,
        age: 0,
        maxAge: type === 'SLASH' || type === 'CLAW' ? 0.95 : 0.85,
        update: (dt, p) => {
          ring.scale.setScalar(1 + p * 2.5);
          (ring.material as THREE.MeshBasicMaterial).opacity = 1 - p;

          slashArcs.forEach((arc, idx) => {
            if (type === 'SLASH') {
              arc.rotation.z += dt * (idx === 0 ? 11 : -11);
              arc.scale.setScalar(0.85 + p * 0.75);
            } else {
              arc.scale.set(1 + p * 0.6, 1 - p * 0.4, 1);
            }
            (arc.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p * 1.15);
          });

          if (swordGroup) {
            swordGroup.position.y = THREE.MathUtils.lerp(1.4, 0.05, Math.min(1, p * 2.4));
            swordGroup.rotation.y += dt * 16;
            const fade = p > 0.55 ? 1 - (p - 0.55) / 0.45 : 1;
            swordGroup.children.forEach((ch) => {
              ((ch as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = fade;
            });
          }

          sparks.forEach(({ mesh, vel }) => {
            mesh.position.addScaledVector(vel, dt);
            vel.y -= 4.5 * dt;
            (mesh.material as THREE.MeshBasicMaterial).opacity = 1 - p;
            mesh.scale.setScalar(1 - p * 0.7);
          });
        },
      });
    };

    cameraCtrlRef.current = {
      spawnEffect,
      setView: (mode) => {
        if (mode === 'iso') {
          camera.position.set(0, 12.5, 13.5);
          controls.target.set(0, 0.2, 0);
        } else if (mode === 'top') {
          camera.position.set(0, 18.5, 0.01);
          controls.target.set(0, 0, 0);
        } else if (mode === 'focus') {
          const cp = propsRef.current.currentPlayer;
          if (cp) {
            const w = hexToWorld(cp.position);
            controls.target.set(w.x, 0.5, w.z);
            camera.position.set(w.x, 7.5, w.z + 7.5);
          }
        }
      },
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let currentHoverKey: string | null = null;

    const getHitHex = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        return hits[0].object.userData as { coord: HexCoordinate; terrain: TerrainType };
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getHitHex(e.clientX, e.clientY);
      const newKey = hit ? coordToString(hit.coord) : null;
      if (newKey !== currentHoverKey) {
        currentHoverKey = newKey;
        setHoveredHex(hit);
      }
      const isReachable =
        hit && propsRef.current.reachableHexes.some((h) => areHexesEqual(h, hit.coord));
      renderer.domElement.style.cursor = isReachable ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const hit = getHitHex(e.clientX, e.clientY);
      if (hit) {
        const isReachable = propsRef.current.reachableHexes.some((h) =>
          areHexesEqual(h, hit.coord)
        );
        if (isReachable) {
          propsRef.current.onHexClick(hit.coord);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener('resize', handleResize);

    let animId = 0;
    const clock = new THREE.Clock();
    let currentDayProgress = ((propsRef.current.turnCount - 1) % 12) / 12;
    let bellVictoryElapsed = 0;

    const skyDayColor = new THREE.Color(0x9ad1c2);
    const skyDuskColor = new THREE.Color(0xfdba74);
    const skyNightColor = new THREE.Color(0x0b1120);
    const workingSkyColor = new THREE.Color();

    const sunDayColor = new THREE.Color(0xfffbeb);
    const sunDuskColor = new THREE.Color(0xfb923c);
    const moonLightColor = new THREE.Color(0x93c5fd);
    const hemiDaySky = new THREE.Color(0xf0fdf4);
    const hemiNightSky = new THREE.Color(0x334155);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const {
        players: curPlayers,
        bears: curBears,
        reachableHexes: curReachable,
        currentPlayer: curPlayer,
        loot: curLoot,
        brokenBridges: curBroken,
        autoRotate: shouldAutoRotate,
        turnCount: curTurnCount,
        bellVictory: curBellVictory,
      } = propsRef.current;

      // Dramatic Low-Angle Heroic Camera & Grand Bell Finale
      if (curBellVictory) {
        bellVictoryElapsed += dt;
        bellFinaleGroup.visible = true;

        const heroTarget = new THREE.Vector3(0, 1.48, 0.22);
        const camGoal = new THREE.Vector3(
          Math.sin(bellVictoryElapsed * 0.45) * 1.45,
          1.15 + Math.min(0.55, bellVictoryElapsed * 0.1),
          3.15
        );
        controls.target.lerp(heroTarget, Math.min(1, dt * 4.5));
        camera.position.lerp(camGoal, Math.min(1, dt * 3.6));

        // Bell rope pulling motion
        ropeMesh.position.y = 1.65 + Math.sin(elapsed * 14) * 0.14;

        // Expanding golden soundwaves from the belfry
        bellWaves.forEach((wave, idx) => {
          const wp = ((bellVictoryElapsed * 1.35 + idx * 0.33) % 1);
          wave.scale.setScalar(0.7 + wp * 3.4);
          wave.position.y = 2.15 + wp * 0.35;
          (wave.material as THREE.MeshBasicMaterial).opacity = (1 - wp) * 0.9;
        });

        // Grand rising celebration fireworks
        finaleSparks.forEach((s) => {
          const h = ((bellVictoryElapsed * s.speed + s.phase) % 3.2);
          const a = s.angle + bellVictoryElapsed * 0.9;
          s.mesh.position.set(
            Math.cos(a) * (s.radius + h * 0.22),
            0.7 + h * 1.15,
            Math.sin(a) * (s.radius + h * 0.22)
          );
          s.mesh.rotation.x += dt * 6;
          s.mesh.rotation.y += dt * 5;
        });
      } else {
        bellVictoryElapsed = 0;
        bellFinaleGroup.visible = false;
      }

      // 12-turn Day/Night Cycle & Moving Sun Shadows
      const targetProgress = ((curTurnCount - 1) % 12) / 12;
      let diff = targetProgress - (currentDayProgress % 1);
      if (diff < -0.5) diff += 1;
      if (diff > 0.5) diff -= 1;
      currentDayProgress += diff * Math.min(1, dt * 1.8);

      const sunAngle = currentDayProgress * Math.PI * 2 + 0.18;
      const sunElevation = Math.sin(sunAngle); // -1 (midnight) to +1 (noon)
      const sunX = Math.cos(sunAngle) * 20;
      const sunY = sunElevation * 20;
      const sunZ = 7.5;

      sunOrb.position.set(sunX, sunY, sunZ);
      sunOrb.visible = sunY > -2.5;
      moonOrb.position.set(-sunX, -sunY, -5);
      moonOrb.visible = -sunY > -2.5;

      // Sky & Fog Color Transitions
      if (sunElevation >= 0.25) {
        const t = Math.min(1, (sunElevation - 0.25) / 0.5);
        workingSkyColor.copy(skyDuskColor).lerp(skyDayColor, t);
      } else if (sunElevation >= -0.18) {
        const t = (sunElevation + 0.18) / 0.43;
        workingSkyColor.copy(skyNightColor).lerp(skyDuskColor, t);
      } else {
        workingSkyColor.copy(skyNightColor);
      }
      scene.background = workingSkyColor;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(workingSkyColor);
      }

      // Dynamic Sun / Moon Shadow Light
      if (sunElevation >= -0.05) {
        sunLight.position.set(sunX, Math.max(3.2, sunY), sunZ);
        const dayRatio = Math.min(1, Math.max(0, (sunElevation + 0.05) / 0.55));
        sunLight.color.copy(sunDuskColor).lerp(sunDayColor, dayRatio);
        sunLight.intensity = 1.05 + dayRatio * 0.95;
        hemiLight.color.copy(hemiNightSky).lerp(hemiDaySky, 0.45 + dayRatio * 0.55);
        hemiLight.intensity = 0.75 + dayRatio * 0.5;
      } else {
        const nightDepth = Math.min(1, (-sunElevation - 0.05) / 0.45);
        sunLight.position.set(-sunX * 0.65, Math.max(6.5, -sunY * 0.75), -5);
        sunLight.color.copy(moonLightColor);
        sunLight.intensity = 0.65 + nightDepth * 0.2;
        hemiLight.color.copy(hemiNightSky);
        hemiLight.intensity = 0.62;
      }

      // Night Stars Fade-in
      const nightFactor = Math.max(0, Math.min(1, (-sunElevation + 0.08) / 0.5));
      starMat.opacity = nightFactor * 0.95;
      starField.rotation.y = elapsed * 0.006;

      // Flowing river water animation
      waterFlowTexture.offset.y -= dt * 0.55;
      waterFlowTexture.offset.x = Math.sin(elapsed * 0.9) * 0.03;

      // Occasional Vintage Airplane Flying Across the Sky
      const flightCycle = (elapsed + 12) % 17;
      if (flightCycle < 8.5) {
        airplane.visible = true;
        const p = flightCycle / 8.5; // 0..1
        const ax = THREE.MathUtils.lerp(-23, 23, p);
        const ay = 7.4 + Math.sin(p * Math.PI) * 1.8;
        const az = THREE.MathUtils.lerp(8.5, -7.5, p);
        airplane.position.set(ax, ay, az);
        airplane.lookAt(23, 7.4, -7.5);
        airplane.rotateZ(-0.16);
        if (airplanePropeller) {
          airplanePropeller.rotation.z += dt * 32;
        }
      } else {
        airplane.visible = false;
      }

      tileMap.forEach((tile, key) => {
        const isReachable = curReachable.some((h) => areHexesEqual(h, tile.coord));
        const isHovered = currentHoverKey === key;
        const isTreasureTarget =
          tile.terrain === TerrainType.TREASURE &&
          !!curPlayer?.hasTreasureMap &&
          !curPlayer?.hasClaimedTreasure;
        const isShelterTarget =
          tile.terrain === TerrainType.SHELTER && !!curPlayer?.hasClaimedTreasure;

        tile.highlightFill.visible = isReachable;
        tile.highlightRing.visible = isReachable || isHovered || isTreasureTarget || isShelterTarget;
        if (isReachable) {
          const pulse = 0.25 + Math.sin(elapsed * 5) * 0.14;
          (tile.highlightFill.material as THREE.MeshBasicMaterial).opacity = isHovered ? 0.55 : pulse;
          (tile.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(
            isHovered ? 0xfef08a : 0x4ade80
          );
        } else if (isTreasureTarget) {
          (tile.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(0xc084fc);
        } else if (isShelterTarget) {
          (tile.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(0xfacc15);
        } else if (isHovered) {
          (tile.highlightRing.material as THREE.MeshBasicMaterial).color.setHex(0xfbbf24);
        }

        if (tile.terrain === TerrainType.BRIDGE && tile.bridgeProp) {
          const isBroken = curBroken.some((b) => areHexesEqual(b, tile.coord));
          if (isBroken !== tile.wasBroken) {
            tile.wasBroken = isBroken;
            const parent = tile.bridgeProp.parent;
            if (parent) {
              parent.remove(tile.bridgeProp);
              const nextBridge = buildBridgeProp(isBroken);
              parent.add(nextBridge);
              tile.bridgeProp = nextBridge;
            }
          }
        }
      });

      if (treasureChestObj) {
        const someoneHasMap = curPlayers.some((p) => p.hasTreasureMap);
        const someoneClaimed =
          curPlayers.some((p) => p.hasClaimedTreasure) ||
          curLoot.some((l) => l.hasTreasure);
        treasureChestObj.visible = !!shouldAutoRotate || (someoneHasMap && !someoneClaimed);
      }

      animatedProps.forEach((p) => {
        if (p.kind === 'gem') {
          p.obj.rotation.y = elapsed * 1.8;
          p.obj.position.y = 0.72 + Math.sin(elapsed * 2.5) * 0.08;
        } else if (p.kind === 'bell') {
          p.obj.rotation.z = curBellVictory
            ? Math.sin(elapsed * 16) * 0.58
            : Math.sin(elapsed * 2.2) * 0.14;
        } else if (p.kind === 'flame') {
          const s = 0.9 + Math.sin(elapsed * 12 + p.phase) * 0.18;
          p.obj.scale.set(1, s, 1);
        }
      });
      fireflies.rotation.y = elapsed * 0.04;
      cloudsGroup.rotation.y = elapsed * 0.025;
      lowerCloudsGroup.rotation.y = -elapsed * 0.018;

      const allLiving: { entity: Entity; isPlayer: boolean }[] = [
        ...curPlayers.filter((p) => !p.isDead).map((entity) => ({ entity, isPlayer: true })),
        ...curBears.filter((b) => !b.isDead).map((entity) => ({ entity, isPlayer: false })),
      ];

      const coordBuckets = new Map<string, string[]>();
      allLiving.forEach(({ entity }) => {
        const k = coordToString(entity.position);
        const list = coordBuckets.get(k) || [];
        list.push(entity.id);
        coordBuckets.set(k, list);
      });

      const activeIds = new Set(allLiving.map((x) => x.entity.id));
      entityMeshes.forEach((entry, id) => {
        if (!activeIds.has(id)) {
          scene.remove(entry.group);
          entityMeshes.delete(id);
        }
      });

      allLiving.forEach(({ entity, isPlayer }) => {
        const k = coordToString(entity.position);
        const bucket = coordBuckets.get(k) || [entity.id];
        const idxInBucket = bucket.indexOf(entity.id);
        const worldCenter = hexToWorld(entity.position);
        const terrain = MAP_DATA.get(k) || TerrainType.GRASS;
        const baseY = TERRAIN_HEIGHT[terrain];

        let offsetX = 0;
        let offsetZ = 0;
        if (curBellVictory && isPlayer && entity.id === curBellVictory.ringerId) {
          offsetX = 0;
          offsetZ = 0.56;
        } else if (bucket.length > 1) {
          const angle = (idxInBucket / bucket.length) * Math.PI * 2;
          const r = 0.36;
          offsetX = Math.cos(angle) * r;
          offsetZ = Math.sin(angle) * r;
        } else if (areHexesEqual(entity.position, BEAR_SPAWN_POINT)) {
          offsetZ = 0.38;
        }

        const desiredPos = new THREE.Vector3(worldCenter.x + offsetX, baseY, worldCenter.z + offsetZ);

        let entry = entityMeshes.get(entity.id);
        if (!entry) {
          const meshGroup = isPlayer
            ? buildPlayerMesh(entity as Player)
            : buildBearMesh(entity.id === 'b2');
          meshGroup.scale.setScalar(1.18);
          meshGroup.position.copy(desiredPos);
          scene.add(meshGroup);
          entry = {
            group: meshGroup,
            currentPos: desiredPos.clone(),
            targetPos: desiredPos.clone(),
            hopProgress: 1,
            hitShake: 0,
            lungeDir: new THREE.Vector3(),
            lungeTimer: 0,
          };
          entityMeshes.set(entity.id, entry);
        }

        if (entry.targetPos.distanceTo(desiredPos) > 0.05) {
          entry.targetPos.copy(desiredPos);
          entry.hopProgress = 0;
        }

        let extraX = 0;
        let extraY = 0;
        let extraZ = 0;
        if (entry.hitShake > 0) {
          entry.hitShake = Math.max(0, entry.hitShake - dt * 2.4);
          extraX = Math.sin(elapsed * 55) * 0.14 * entry.hitShake;
          extraZ = Math.cos(elapsed * 48) * 0.14 * entry.hitShake;
        }
        if (entry.lungeTimer > 0) {
          entry.lungeTimer = Math.max(0, entry.lungeTimer - dt * 2.6);
          const lungeAmt = Math.sin(entry.lungeTimer * Math.PI) * 0.55;
          extraX += entry.lungeDir.x * lungeAmt;
          extraY += Math.sin(entry.lungeTimer * Math.PI) * 0.22;
          extraZ += entry.lungeDir.z * lungeAmt;
        }

        if (entry.hopProgress < 1) {
          entry.hopProgress = Math.min(1, entry.hopProgress + dt * 3.5);
          entry.currentPos.lerp(entry.targetPos, Math.min(1, dt * 10));
          const hopY = Math.sin(entry.hopProgress * Math.PI) * 0.55;
          entry.group.position.set(entry.currentPos.x + extraX, entry.currentPos.y + hopY + extraY, entry.currentPos.z + extraZ);
        } else if (
          curBellVictory &&
          isPlayer &&
          (entity.id === curBellVictory.ringerId || entity.id === curBellVictory.winnerId)
        ) {
          // Ringing the bell rope & shouting "Bears are coming!" + victory cheer
          const pullJump = Math.abs(Math.sin(elapsed * 7.5 + entity.id.charCodeAt(1))) * 0.28;
          entry.group.position.set(entry.targetPos.x, entry.targetPos.y + pullJump, entry.targetPos.z);
          entry.group.rotation.x = Math.sin(elapsed * 14) * 0.18 - 0.14; // Lean back shouting & pulling rope
          entry.group.rotation.y = Math.sin(elapsed * 4.5) * 0.3;
        } else {
          const bob = Math.sin(elapsed * 3 + entity.id.charCodeAt(1)) * 0.025;
          entry.group.position.set(entry.targetPos.x + extraX, entry.targetPos.y + bob + extraY, entry.targetPos.z + extraZ);
          entry.group.rotation.x = 0;
          entry.group.rotation.y = 0;
        }

        if (isPlayer && curPlayer && curPlayer.id === entity.id) {
          activeRing.visible = true;
          activeRing.position.set(entry.group.position.x, baseY + 0.04, entry.group.position.z);
          activeRing.rotation.z = elapsed * 1.4;
          (activeRing.material as THREE.MeshBasicMaterial).color.set(
            (entity as Player).color || '#facc15'
          );
        }
      });

      if (!curPlayer || curPlayer.isDead) {
        activeRing.visible = false;
      }

      const activeLootIds = new Set(curLoot.map((l) => l.id));
      lootMeshes.forEach((m, id) => {
        if (!activeLootIds.has(id)) {
          lootGroup.remove(m);
          lootMeshes.delete(id);
        }
      });
      curLoot.forEach((l) => {
        let m = lootMeshes.get(l.id);
        const w = hexToWorld(l.position);
        const t = MAP_DATA.get(coordToString(l.position)) || TerrainType.GRASS;
        const y = TERRAIN_HEIGHT[t];
        if (!m) {
          m = new THREE.Group();
          const bag = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.18, 0),
            new THREE.MeshStandardMaterial({
              color: l.hasTreasure ? 0xfacc15 : 0xd97706,
              emissive: l.hasTreasure ? 0xca8a04 : 0x78350f,
              emissiveIntensity: 0.5,
            })
          );
          m.add(bag);
          lootGroup.add(m);
          lootMeshes.set(l.id, m);
        }
        m.position.set(w.x + 0.3, y + 0.22 + Math.sin(elapsed * 4) * 0.06, w.z + 0.25);
        m.rotation.y = elapsed * 1.5;
      });

      for (let i = active3DEffects.length - 1; i >= 0; i--) {
        const eff = active3DEffects[i];
        eff.age += dt;
        const p = Math.min(1, eff.age / eff.maxAge);
        eff.update(dt, p);
        if (eff.age >= eff.maxAge) {
          scene.remove(eff.group);
          active3DEffects.splice(i, 1);
        }
      }

      if (curBellVictory) {
        camera.lookAt(controls.target);
      } else {
        controls.autoRotate = !!shouldAutoRotate;
        controls.autoRotateSpeed = 0.85;
        controls.update();
      }
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const hoveredProps = hoveredHex ? TERRAIN_PROPERTIES[hoveredHex.terrain] : null;
  const hoveredBroken =
    hoveredHex &&
    hoveredHex.terrain === TerrainType.BRIDGE &&
    brokenBridges.some((b) => areHexesEqual(b, hoveredHex.coord));

  return (
    <div className="relative w-full h-[560px] lg:h-[680px] rounded-2xl overflow-hidden border-2 border-emerald-700/50 bg-[#9ad1c2] shadow-[0_0_50px_rgba(0,0,0,0.6)] select-none">
      <div ref={containerRef} className="w-full h-full" />
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-stone-950/90 text-amber-300 p-6 text-center z-30">
          <p className="text-sm font-bold">{webglError}</p>
        </div>
      )}

      <div className="absolute top-3 left-3 flex gap-2 z-20">
        <button
          onClick={() => cameraCtrlRef.current?.setView('iso')}
          className="px-3 py-1.5 rounded-lg bg-stone-950/80 hover:bg-stone-800/90 border border-amber-700/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-lg"
          title="等角 3D 視角"
        >
          <Compass size={14} /> 等角
        </button>
        <button
          onClick={() => cameraCtrlRef.current?.setView('top')}
          className="px-3 py-1.5 rounded-lg bg-stone-950/80 hover:bg-stone-800/90 border border-amber-700/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-lg"
          title="高空俯視"
        >
          <Eye size={14} /> 俯視
        </button>
        <button
          onClick={() => cameraCtrlRef.current?.setView('focus')}
          className="px-3 py-1.5 rounded-lg bg-stone-950/80 hover:bg-stone-800/90 border border-amber-700/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-lg"
          title="聚焦目前玩家"
        >
          <LocateFixed size={14} /> 追蹤角色
        </button>
      </div>

      <div className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-stone-950/75 border border-stone-700/50 text-stone-300 text-[11px] backdrop-blur-md pointer-events-none z-20 hidden sm:flex items-center gap-1.5">
        <Sparkles size={12} className="text-amber-400" />
        左鍵拖曳旋轉｜滾輪縮放｜點擊綠框移動
      </div>

      {hoveredHex && hoveredProps && (
        <div className="absolute bottom-3 left-3 max-w-xs px-4 py-2.5 rounded-xl bg-stone-950/85 border border-amber-700/50 backdrop-blur-md shadow-2xl z-20 pointer-events-none">
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-sm font-bold text-amber-300">
              {hoveredBroken ? '已燒毀的斷橋' : TERRAIN_NAMES[hoveredHex.terrain]}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-800 text-stone-400">
              ({hoveredHex.coord.q}, {hoveredHex.coord.r})
            </span>
          </div>
          <p className="text-xs text-stone-300 leading-snug">
            {hoveredBroken ? '橋樑已被燒毀，目前視同急流無法通行。' : hoveredProps.description}
          </p>
        </div>
      )}
    </div>
  );
};

export default HexBoard3D;
