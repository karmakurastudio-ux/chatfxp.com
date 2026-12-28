import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { emitSocialStorageUpdate } from '../utils/profileLookup';

import type { AmbientCritterContext } from './JungleCrittersBar';

export type NanoAnimalAction = 'pet' | 'feed';

interface NanoMicro3DAnimalsLayerProps {
  visible?: boolean;
  feedSignal?: number;
  ambientContext?: AmbientCritterContext;
  onAnimalInteract?: (animalNameHe: string, action: NanoAnimalAction, xpAmount: number) => void;
}

interface PerchTarget {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  label: string;
}

type AnimalKind = 'frog' | 'gecko' | 'hummingbird' | 'fennec' | 'tamarin' | 'glider';
type AnimalPhase = 'perched' | 'crouch' | 'jumping' | 'landing' | 'edge_walk';

interface AnimalSpec {
  id: string;
  kind: AnimalKind;
  nameHe: string;
  factHe: string;
  treatNameHe: string;
  treatEmoji: string;
  treatColor: number;
  sideBias: 'left' | 'right' | 'either';
}

const ANIMAL_SPECS: AnimalSpec[] = [
  {
    id: 'nano-frog',
    kind: 'frog',
    nameHe: 'צפרדע עץ טרופית',
    factHe: 'קופצת עד פי 20 מגובה גופה בין הברים!',
    treatNameHe: 'זבובון דבש',
    treatEmoji: '🫐',
    treatColor: 0x38bdf8,
    sideBias: 'right',
  },
  {
    id: 'nano-gecko',
    kind: 'gecko',
    nameHe: 'שממית זהב ננסית',
    factHe: 'אוהבת לשבת על פינות כרטיסים ולצפות בשיחה.',
    treatNameHe: 'מנגו בשל',
    treatEmoji: '🥭',
    treatColor: 0xf59e0b,
    sideBias: 'left',
  },
  {
    id: 'nano-bird',
    kind: 'hummingbird',
    nameHe: 'יונק דבש אזמרגד',
    factHe: 'מנפנף בכנפיים 50 פעם בשנייה ומדלג בין סרגלים.',
    treatNameHe: 'טיפת צוף',
    treatEmoji: '🌺',
    treatColor: 0xf43f5e,
    sideBias: 'right',
  },
  {
    id: 'nano-fennec',
    kind: 'fennec',
    nameHe: 'שועל פנק ננסי',
    factHe: 'האוזניים הענקיות שומעות כל מבזק חדש באתר!',
    treatNameHe: 'תמר מדברי',
    treatEmoji: '🌴',
    treatColor: 0xd97706,
    sideBias: 'left',
  },
  {
    id: 'nano-tamarin',
    kind: 'tamarin',
    nameHe: 'טמרין זהוב זעיר',
    factHe: 'קופיף חברותי במיוחד שאוהב מוזיקת ג׳ונגל.',
    treatNameHe: 'פלח אננס',
    treatEmoji: '🍍',
    treatColor: 0xeab308,
    sideBias: 'right',
  },
  {
    id: 'nano-glider',
    kind: 'glider',
    nameHe: 'דאון סוכר זעיר',
    factHe: 'פורש כנפי דאייה בקפיצה ממסגרת למסגרת.',
    treatNameHe: 'גרגר פטל',
    treatEmoji: '🍓',
    treatColor: 0xec4899,
    sideBias: 'left',
  },
];

const BOND_STORAGE_KEY = 'chatfxp-nano-animals-bond-v1';

function loadAnimalBonds(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(BOND_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

function saveAnimalBonds(map: Record<string, number>): void {
  try {
    window.localStorage.setItem(BOND_STORAGE_KEY, JSON.stringify(map));
    emitSocialStorageUpdate();
  } catch {
    // ignore quota
  }
}

/** Procedural soft Web Audio chirp/sparkle chime on pet or feed (zero external audio files). */
function playAnimalChime(action: NanoAnimalAction): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = action === 'feed' ? [587.33, 783.99, 1046.5] : [659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = action === 'feed' ? 'triangle' : 'sine';
      const start = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, start + 0.12);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.18);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 450);
  } catch {
    // ignore blocked autoplay
  }
}

interface RiggedAnimal {
  spec: AnimalSpec;
  root: THREE.Group;
  body: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  tail?: THREE.Object3D;
  head?: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  facing: number; // +1 right, -1 left
  phase: AnimalPhase;
  phaseTimer: number;
  phaseDuration: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  perchMinX: number;
  perchMaxX: number;
  walkDir: number;
  flipTimer: number;
  happyHopTimer: number;
  bobPhase: number;
  seekingTreatId: number | null;
}

interface SparkleParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  scale: number;
  rotSpeed: number;
  colorHex: number;
}

interface ActiveTreat {
  id: number;
  mesh: THREE.Group;
  x: number;
  y: number;
  targetY: number;
  vy: number;
  age: number;
  eaten: boolean;
  animalId: string;
}

const SPARKLE_POOL_SIZE = 48;
const SPARKLE_PALETTE = [0xfbbf24, 0x34d399, 0xf472b6, 0x38bdf8, 0xfef08a];
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function createMat(
  color: number,
  roughness = 0.45,
  metalness = 0.08,
  emissive = 0x000000,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive,
    emissiveIntensity: emissive ? 0.25 : 0,
  });
}

function buildTreatMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const berry = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 12, 10),
    createMat(colorHex, 0.32, 0.12, colorHex),
  );
  berry.scale.set(1.05, 0.92, 1.05);
  g.add(berry);

  const leaf = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 4.2, 6),
    createMat(0x22c55e, 0.55, 0.05),
  );
  leaf.position.set(1.2, 4.5, 0);
  leaf.rotation.z = -0.45;
  g.add(leaf);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.55, 6, 18),
    createMat(0xfde047, 0.2, 0.4, 0xfbbf24),
  );
  halo.rotation.x = Math.PI / 2;
  g.add(halo);
  return g;
}

function buildNanoAnimalMesh(kind: AnimalKind): {
  root: THREE.Group;
  body: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  tail?: THREE.Object3D;
  head?: THREE.Object3D;
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const eyeWhiteMat = createMat(0xfffbeb, 0.28, 0.05);
  const pupilMat = createMat(0x0f172a, 0.25, 0.15);

  const addEyes = (parent: THREE.Object3D, x: number, y: number, zSpread: number, radius = 1.7) => {
    const eyeGeo = new THREE.SphereGeometry(radius, 10, 8);
    const pupilGeo = new THREE.SphereGeometry(radius * 0.56, 8, 8);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeWhiteMat);
      eye.position.set(x, y, s * zSpread);
      parent.add(eye);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(x + radius * 0.65, y, s * zSpread);
      parent.add(pupil);
    }
  };

  if (kind === 'frog') {
    const green = createMat(0x22c55e, 0.42, 0.06);
    const belly = createMat(0xd9f99d, 0.72, 0.02);
    const goldEye = createMat(0xf59e0b, 0.28, 0.15);
    const orangeFoot = createMat(0xf97316, 0.58, 0.05);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(7.2, 14, 12), green);
    torso.scale.set(1.15, 0.85, 0.95);
    torso.position.set(0, 6.5, 0);
    body.add(torso);

    const tummy = new THREE.Mesh(new THREE.SphereGeometry(5.5, 12, 10), belly);
    tummy.scale.set(1.05, 0.65, 0.85);
    tummy.position.set(1, 4.5, 0);
    body.add(tummy);

    const head = new THREE.Group();
    head.position.set(5.8, 9.6, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(4.6, 12, 10), green);
    headMesh.scale.set(1.1, 0.82, 1.05);
    head.add(headMesh);
    for (const s of [-1, 1]) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(2.1, 10, 8), goldEye);
      orb.position.set(1.4, 2.8, s * 2.6);
      head.add(orb);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), pupilMat);
      pup.position.set(2.8, 3.0, s * 2.6);
      head.add(pup);
    }
    body.add(head);

    const legGeo = new THREE.CapsuleGeometry(1.4, 4.2, 4, 8);
    const footGeo = new THREE.SphereGeometry(1.7, 8, 6);
    for (const s of [-1, 1]) {
      const hind = new THREE.Mesh(legGeo, green);
      hind.position.set(-4.5, 3.5, s * 5.2);
      hind.rotation.z = 0.55;
      body.add(hind);

      const foot = new THREE.Mesh(footGeo, orangeFoot);
      foot.scale.set(1.4, 0.45, 1.1);
      foot.position.set(-3.2, 1.1, s * 5.8);
      body.add(foot);

      const front = new THREE.Mesh(legGeo, green);
      front.scale.set(0.75, 0.72, 0.75);
      front.position.set(4.5, 2.8, s * 3.8);
      front.rotation.z = -0.35;
      body.add(front);
    }

    return { root, body, head };
  }

  if (kind === 'gecko') {
    const emerald = createMat(0x10b981, 0.36, 0.1);
    const goldSpot = createMat(0xfbbf24, 0.45, 0.14);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(3.5, 8.5, 6, 12), emerald);
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 4.4, 0);
    body.add(torso);

    for (let i = -1; i <= 1; i++) {
      const spot = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 8), goldSpot);
      spot.scale.set(1.2, 0.5, 1);
      spot.position.set(i * 3.2, 7.6, 0);
      body.add(spot);
    }

    const head = new THREE.Group();
    head.position.set(8.2, 5.4, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(3.7, 12, 10), emerald);
    headMesh.scale.set(1.25, 0.85, 0.95);
    head.add(headMesh);
    addEyes(head, 1.9, 1.3, 2.1, 1.5);
    body.add(head);

    const tail = new THREE.Group();
    tail.position.set(-6.5, 4.4, 0);
    const tailSeg1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 9.5, 10), emerald);
    tailSeg1.rotation.z = Math.PI / 2 + 0.25;
    tailSeg1.position.set(-4.2, 1.0, 0);
    tail.add(tailSeg1);
    body.add(tail);

    const legGeo = new THREE.CapsuleGeometry(1.0, 3.2, 4, 6);
    for (const sx of [-3.4, 3.8]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, goldSpot);
        leg.position.set(sx, 2.2, sz * 3.8);
        leg.rotation.x = sz * 0.55;
        body.add(leg);
      }
    }

    return { root, body, head, tail };
  }

  if (kind === 'hummingbird') {
    const teal = createMat(0x06b6d4, 0.3, 0.28);
    const ruby = createMat(0xf43f5e, 0.35, 0.2);
    const wingMat = createMat(0x67e8f9, 0.38, 0.15);
    const beakMat = createMat(0x1e293b, 0.35, 0.2);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(5.2, 12, 10), teal);
    torso.scale.set(1.25, 0.85, 0.85);
    torso.position.set(0, 9.5, 0);
    body.add(torso);

    const throat = new THREE.Mesh(new THREE.SphereGeometry(3.2, 10, 8), ruby);
    throat.position.set(3.8, 9.2, 0);
    body.add(throat);

    const head = new THREE.Group();
    head.position.set(5.8, 12.2, 0);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(3.3, 12, 10), teal);
    head.add(headMesh);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.7, 7.2, 8), beakMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(5.6, -0.3, 0);
    head.add(beak);
    addEyes(head, 1.5, 0.7, 2.0, 1.1);
    body.add(head);

    const wingGeo = new THREE.BoxGeometry(3.6, 0.7, 10.5);
    const leftWing = new THREE.Group();
    leftWing.position.set(0.5, 11.4, -3.5);
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.position.set(-0.5, 0, -4.8);
    leftWing.add(lwMesh);
    body.add(leftWing);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.5, 11.4, 3.5);
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rwMesh.position.set(-0.5, 0, 4.8);
    rightWing.add(rwMesh);
    body.add(rightWing);

    const tail = new THREE.Group();
    tail.position.set(-5.8, 8.6, 0);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6.5, 6), ruby);
    tailMesh.rotation.z = Math.PI / 2 + 0.3;
    tailMesh.position.set(-2.6, -0.6, 0);
    tail.add(tailMesh);
    body.add(tail);

    return { root, body, head, leftWing, rightWing, tail };
  }

  if (kind === 'fennec') {
    const sand = createMat(0xfbbf24, 0.78, 0.02);
    const cream = createMat(0xfef3c7, 0.85, 0.0);
    const roseEar = createMat(0xfda4af, 0.75, 0.0);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(4.0, 6.2, 6, 12), sand);
    torso.rotation.z = Math.PI / 2;
    torso.position.set(0, 6.0, 0);
    body.add(torso);

    const head = new THREE.Group();
    head.position.set(6.4, 9.6, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(4.1, 12, 10), sand);
    skull.scale.set(1.15, 0.92, 0.95);
    head.add(skull);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(1.7, 3.8, 8), cream);
    snout.rotation.z = -Math.PI / 2;
    snout.position.set(4.4, -0.6, 0);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), pupilMat);
    nose.position.set(6.2, -0.5, 0);
    head.add(nose);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(2.3, 7.6, 6), sand);
      ear.position.set(-0.5, 5.2, s * 2.6);
      ear.rotation.x = s * 0.38;
      ear.rotation.z = 0.12;
      head.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5.2, 6), roseEar);
      inner.position.set(0.3, 4.9, s * 2.6);
      inner.rotation.x = s * 0.38;
      head.add(inner);
    }
    addEyes(head, 2.4, 0.8, 2.0, 1.15);
    body.add(head);

    const tail = new THREE.Group();
    tail.position.set(-5.8, 6.4, 0);
    const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(2.1, 6.4, 6, 8), cream);
    tailMesh.rotation.z = 0.72;
    tailMesh.position.set(-3.2, 2.4, 0);
    tail.add(tailMesh);
    body.add(tail);

    const pawGeo = new THREE.CapsuleGeometry(1.05, 3.2, 4, 6);
    for (const sx of [-3.4, 3.2]) {
      for (const sz of [-2.2, 2.2]) {
        const paw = new THREE.Mesh(pawGeo, cream);
        paw.position.set(sx, 2.5, sz);
        body.add(paw);
      }
    }

    return { root, body, head, tail };
  }

  if (kind === 'tamarin') {
    const amber = createMat(0xd97706, 0.74, 0.04);
    const goldMane = createMat(0xf59e0b, 0.66, 0.08);
    const face = createMat(0x78350f, 0.55, 0.04);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(4.0, 5.8, 6, 10), amber);
    torso.position.set(0, 7.2, 0);
    body.add(torso);

    const head = new THREE.Group();
    head.position.set(1.6, 13.4, 0);
    const mane = new THREE.Mesh(new THREE.SphereGeometry(5.0, 12, 10), goldMane);
    mane.scale.set(0.92, 1.02, 1.08);
    head.add(mane);
    const faceMesh = new THREE.Mesh(new THREE.SphereGeometry(3.3, 10, 8), face);
    faceMesh.position.set(2.1, -0.2, 0);
    head.add(faceMesh);
    addEyes(head, 4.1, 0.8, 1.6, 1.05);
    body.add(head);

    const tail = new THREE.Group();
    tail.position.set(-3.4, 5.0, 0);
    const tailSeg = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.0, 8, 14, Math.PI * 1.15), amber);
    tailSeg.position.set(-3.6, 2.8, 0);
    tailSeg.rotation.z = 0.6;
    tail.add(tailSeg);
    body.add(tail);

    const limbGeo = new THREE.CapsuleGeometry(1.1, 3.4, 4, 6);
    for (const sz of [-2.8, 2.8]) {
      const leg = new THREE.Mesh(limbGeo, amber);
      leg.position.set(0.4, 2.6, sz);
      body.add(leg);
      const arm = new THREE.Mesh(limbGeo, goldMane);
      arm.position.set(2.8, 7.6, sz * 1.1);
      arm.rotation.z = -0.7;
      body.add(arm);
    }

    return { root, body, head, tail };
  }

  // Sugar Glider
  const silver = createMat(0x94a3b8, 0.72, 0.05);
  const slateStripe = createMat(0x334155, 0.68, 0.06);
  const creamWing = createMat(0xe2e8f0, 0.78, 0.02);

  const torso = new THREE.Mesh(new THREE.SphereGeometry(5.0, 12, 10), silver);
  torso.scale.set(1.2, 0.85, 0.95);
  torso.position.set(0, 5.6, 0);
  body.add(torso);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.2, 1.4, 1.8), slateStripe);
  stripe.position.set(0, 9.2, 0);
  body.add(stripe);

  const head = new THREE.Group();
  head.position.set(6.2, 7.4, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 10), silver);
  head.add(skull);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), slateStripe);
    ear.scale.set(0.5, 1.2, 0.9);
    ear.position.set(-0.6, 3.2, s * 2.2);
    head.add(ear);
  }
  addEyes(head, 2.3, 0.7, 1.9, 1.45);
  body.add(head);

  const leftWing = new THREE.Group();
  leftWing.position.set(0, 5.2, -3.5);
  const lPat = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.8, 4.6), creamWing);
  lPat.position.set(0, 0, -2.2);
  leftWing.add(lPat);
  body.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0, 5.2, 3.5);
  const rPat = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.8, 4.6), creamWing);
  rPat.position.set(0, 0, 2.2);
  rightWing.add(rPat);
  body.add(rightWing);

  const tail = new THREE.Group();
  tail.position.set(-5.6, 5.6, 0);
  const tailMesh = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 8.2, 6, 8), slateStripe);
  tailMesh.rotation.z = Math.PI / 2 + 0.28;
  tailMesh.position.set(-4.2, 1.4, 0);
  tail.add(tailMesh);
  body.add(tail);

  return { root, body, head, leftWing, rightWing, tail };
}

function scanSafePerchTargets(width: number, height: number): PerchTarget[] {
  const isMobile = width < 768;
  const bottomRimY = Math.max(120, height - (isMobile ? 74 : 66));
  const targets: PerchTarget[] = isMobile
    ? [
        // Mobile: strictly outer screen corners/edges so critters never block feed text or posts
        { x: 24, y: 26, minX: 16, maxX: 44, label: 'top_sky' },
        { x: Math.max(120, width - 24), y: 26, minX: Math.max(100, width - 44), maxX: Math.max(120, width - 16), label: 'top_sky' },
        { x: 22, y: bottomRimY, minX: 16, maxX: 42, label: 'bottom_rim' },
        { x: Math.max(120, width - 22), y: bottomRimY, minX: Math.max(100, width - 42), maxX: Math.max(120, width - 16), label: 'bottom_rim' },
      ]
    : [
        // Desktop: outer top-bar corner perches & bottom rim edges
        { x: Math.max(48, width * 0.08), y: 34, minX: 24, maxX: Math.max(120, width * 0.18), label: 'top_sky' },
        { x: Math.max(160, width * 0.92), y: 34, minX: Math.max(140, width * 0.82), maxX: Math.max(180, width - 24), label: 'top_sky' },
        { x: Math.max(48, width * 0.1), y: bottomRimY, minX: 28, maxX: Math.max(120, width * 0.24), label: 'bottom_rim' },
        { x: Math.max(160, width * 0.9), y: bottomRimY, minX: Math.max(140, width * 0.76), maxX: Math.max(180, width - 28), label: 'bottom_rim' },
      ];
  // On wide desktop screens, also scan outer aside top rims (strictly away from central reading feed)
  if (width >= 1280) {
    try {
      const asides = document.querySelectorAll('aside');
      asides.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 120 || rect.top < 72 || rect.top > height - 140) return;
        const isOuterEdge = rect.right < width * 0.32 || rect.left > width * 0.68;
        if (!isOuterEdge) return;
        targets.push({
          x: rect.left + rect.width * 0.5,
          y: Math.max(80, rect.top),
          minX: rect.left + 20,
          maxX: rect.right - 20,
          label: 'bottom_rim',
        });
      });
    } catch {
      // safe fallback to rim targets only
    }
  }
  return targets;
}

function isInteractiveDomTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('button, a, input, textarea, select, label, [role="button"], [data-nano-bubble="true"]'),
  );
}

interface AnimalBubbleState {
  animalId: string;
  nameHe: string;
  factHe: string;
  treatNameHe: string;
  treatEmoji: string;
  actionLabelHe: string;
  xpLabelHe: string;
  bondLevel: number;
  x: number;
  y: number;
}

function applyAmbientLighting(
  lights: {
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  },
  ctx?: AmbientCritterContext,
): void {
  if (!ctx || !ctx.ambientEnabled) {
    lights.hemi.color.setHex(0xfffbeb);
    lights.hemi.groundColor.setHex(0x064e3b);
    lights.hemi.intensity = 0.9;
    lights.key.color.setHex(0xffffff);
    lights.key.intensity = 1.35;
    lights.rim.color.setHex(0x34d399);
    lights.rim.intensity = 0.55;
    return;
  }

  if (ctx.weatherCue === 'rain') {
    lights.hemi.color.setHex(0xbae6fd);
    lights.hemi.groundColor.setHex(0x0f172a);
    lights.hemi.intensity = 0.72;
    lights.key.color.setHex(0xcbd5e1);
    lights.key.intensity = 0.85;
    lights.rim.color.setHex(0x38bdf8);
    lights.rim.intensity = 0.48;
  } else if (ctx.weatherCue === 'frost') {
    lights.hemi.color.setHex(0xe0f2fe);
    lights.hemi.groundColor.setHex(0x1e3a5f);
    lights.hemi.intensity = 0.95;
    lights.key.color.setHex(0xf0f9ff);
    lights.key.intensity = 1.15;
    lights.rim.color.setHex(0x7dd3fc);
    lights.rim.intensity = 0.65;
  } else if (ctx.weatherCue === 'heat') {
    lights.hemi.color.setHex(0xfef3c7);
    lights.hemi.groundColor.setHex(0x78350f);
    lights.hemi.intensity = 0.95;
    lights.key.color.setHex(0xfde68a);
    lights.key.intensity = 1.48;
    lights.rim.color.setHex(0xfb923c);
    lights.rim.intensity = 0.62;
  } else if (ctx.dayPhase === 'dawn') {
    lights.hemi.color.setHex(0xffedd5);
    lights.hemi.groundColor.setHex(0x14532d);
    lights.hemi.intensity = 0.88;
    lights.key.color.setHex(0xfed7aa);
    lights.key.intensity = 1.22;
    lights.rim.color.setHex(0xfb923c);
    lights.rim.intensity = 0.5;
  } else if (ctx.dayPhase === 'sunset') {
    lights.hemi.color.setHex(0xfde68a);
    lights.hemi.groundColor.setHex(0x451a03);
    lights.hemi.intensity = 0.82;
    lights.key.color.setHex(0xfdba74);
    lights.key.intensity = 1.18;
    lights.rim.color.setHex(0xf472b6);
    lights.rim.intensity = 0.52;
  } else if (ctx.dayPhase === 'night') {
    lights.hemi.color.setHex(0x93c5fd);
    lights.hemi.groundColor.setHex(0x020617);
    lights.hemi.intensity = 0.58;
    lights.key.color.setHex(0xbfdbfe);
    lights.key.intensity = 0.72;
    lights.rim.color.setHex(0x34d399);
    lights.rim.intensity = 0.42;
  } else {
    lights.hemi.color.setHex(0xfffbeb);
    lights.hemi.groundColor.setHex(0x064e3b);
    lights.hemi.intensity = 0.92;
    lights.key.color.setHex(0xffffff);
    lights.key.intensity = 1.38;
    lights.rim.color.setHex(0x34d399);
    lights.rim.intensity = 0.55;
  }
}

export function NanoMicro3DAnimalsLayer({
  visible = true,
  feedSignal = 0,
  ambientContext,
  onAnimalInteract,
}: NanoMicro3DAnimalsLayerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const interactRef = useRef(onAnimalInteract);
  interactRef.current = onAnimalInteract;
  const ambientRef = useRef<AmbientCritterContext | undefined>(ambientContext);
  ambientRef.current = ambientContext;
  const lightsRef = useRef<{
    hemi: THREE.HemisphereLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
  } | null>(null);

  const [bonds, setBonds] = useState<Record<string, number>>(() => loadAnimalBonds());
  const bondsRef = useRef(bonds);
  bondsRef.current = bonds;

  const [bubble, setBubble] = useState<AnimalBubbleState | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const bubbleHoverRef = useRef(false);

  // Bridge imperative pet/feed actions from React UI buttons into the live Three.js loop
  const engineApiRef = useRef<{
    petAnimalById: (animalId: string) => void;
    feedAnimalById: (animalId?: string) => void;
  } | null>(null);

  const scheduleBubbleDismiss = useCallback((ms = 4800) => {
    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    bubbleTimerRef.current = window.setTimeout(() => {
      if (!bubbleHoverRef.current) setBubble(null);
    }, ms);
  }, []);

  useEffect(() => {
    if (feedSignal > 0) {
      engineApiRef.current?.feedAnimalById();
    }
  }, [feedSignal]);

  // Dynamically tune 3D scene lighting for day/night & active weather glimpse
  useEffect(() => {
    if (lightsRef.current) {
      applyAmbientLighting(lightsRef.current, ambientContext);
    }
  }, [
    ambientContext?.dayPhase,
    ambientContext?.weatherCue,
    ambientContext?.ambientEnabled,
    ambientContext,
  ]);

  const prefersReduced =
    Boolean(ambientContext?.reducedMotion) ||
    (typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));

  useEffect(() => {
    if (!visible || prefersReduced) return;
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return;
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const rendererName = dbg
        ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
        : String(gl.getParameter(gl.RENDERER) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    } catch {
      return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    container.appendChild(canvas);

    const scene = new THREE.Scene();

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x064e3b, 0.9);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(140, 260, 280);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x34d399, 0.55);
    rimLight.position.set(-180, -120, 140);
    scene.add(rimLight);
    lightsRef.current = { hemi: hemiLight, key: keyLight, rim: rimLight };
    applyAmbientLighting(lightsRef.current, ambientRef.current);

    const camera = new THREE.OrthographicCamera(0, width, height, 0, -400, 400);
    camera.position.set(0, 0, 200);
    camera.lookAt(width / 2, height / 2, 0);

    // Pre-allocated 3D Sparkle Particle InstancedMesh (Zero GC in loop)
    const sparkleGeo = new THREE.OctahedronGeometry(2.4, 0);
    const sparkleMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfde047,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      metalness: 0.35,
    });
    const sparkleMesh = new THREE.InstancedMesh(sparkleGeo, sparkleMat, SPARKLE_POOL_SIZE);
    sparkleMesh.frustumCulled = false;
    sparkleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(sparkleMesh);

    const sparkles: SparkleParticle[] = Array.from({ length: SPARKLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 0.8,
      scale: 0,
      rotSpeed: 4,
      colorHex: 0xfbbf24,
    }));

    // Initialize all sparkle instances hidden at scale 0
    _dummy.scale.set(0, 0, 0);
    _dummy.updateMatrix();
    for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
      sparkleMesh.setMatrixAt(i, _dummy.matrix);
      sparkleMesh.setColorAt(i, _tmpColor.setHex(SPARKLE_PALETTE[i % SPARKLE_PALETTE.length]));
    }
    sparkleMesh.instanceMatrix.needsUpdate = true;
    if (sparkleMesh.instanceColor) sparkleMesh.instanceColor.needsUpdate = true;

    const spawnSparkleBurst = (screenX: number, screenY: number, count: number) => {
      let spawned = 0;
      for (let i = 0; i < SPARKLE_POOL_SIZE && spawned < count; i++) {
        const p = sparkles[i];
        if (!p.active) {
          const angle = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.4;
          const speed = 42 + Math.random() * 68;
          p.active = true;
          p.x = screenX;
          p.y = height - screenY + 12;
          p.z = 55 + Math.random() * 25;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed * 0.75 + 48;
          p.vz = (Math.random() - 0.5) * 30;
          p.age = 0;
          p.life = 0.65 + Math.random() * 0.45;
          p.scale = 0.9 + Math.random() * 0.95;
          p.rotSpeed = (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 6);
          p.colorHex = SPARKLE_PALETTE[(i + spawned) % SPARKLE_PALETTE.length];
          sparkleMesh.setColorAt(i, _tmpColor.setHex(p.colorHex));
          spawned++;
        }
      }
      if (sparkleMesh.instanceColor) sparkleMesh.instanceColor.needsUpdate = true;
    };

    let perches = scanSafePerchTargets(width, height);
    let nextTreatId = 1;
    const activeTreats: ActiveTreat[] = [];

    const activeSpecs = width < 640 ? ANIMAL_SPECS.slice(0, 3) : ANIMAL_SPECS;
    const animals: RiggedAnimal[] = activeSpecs.map((spec, idx) => {
      const built = buildNanoAnimalMesh(spec.kind);
      const baseScale =
        spec.kind === 'hummingbird'
          ? width < 640
            ? 1.25
            : 1.62
          : width < 640
            ? 1.15
            : 1.5;
      built.root.scale.setScalar(baseScale);
      scene.add(built.root);

      const zoneLabel = spec.kind === 'hummingbird' ? 'top_sky' : 'bottom_rim';
      const zonePerches = perches.filter((p) => p.label === zoneLabel);
      const initialPerch =
        zonePerches.find((p) =>
          spec.sideBias === 'right' ? p.x > width * 0.5 : p.x <= width * 0.5,
        ) || zonePerches[idx % Math.max(1, zonePerches.length)] || perches[0];

      const startX = initialPerch.x + (idx % 2 === 0 ? 10 : -10);
      const startY = initialPerch.y;

      return {
        spec,
        ...built,
        x: startX,
        y: startY,
        z: 10 + idx * 4,
        facing: spec.sideBias === 'right' ? -1 : 1,
        phase: 'perched',
        phaseTimer: Math.random() * 2.4,
        phaseDuration: 2.6 + Math.random() * 3.8,
        startX,
        startY,
        targetX: startX,
        targetY: startY,
        perchMinX: initialPerch.minX,
        perchMaxX: initialPerch.maxX,
        walkDir: idx % 2 === 0 ? 1 : -1,
        flipTimer: 0,
        happyHopTimer: 0,
        bobPhase: idx * 1.35,
        seekingTreatId: null,
      };
    });

    const bumpBond = (animalId: string, delta: number): number => {
      const nextVal = Math.min(99, (bondsRef.current[animalId] || 0) + delta);
      const nextMap = { ...bondsRef.current, [animalId]: nextVal };
      bondsRef.current = nextMap;
      setBonds(nextMap);
      saveAnimalBonds(nextMap);
      return nextVal;
    };

    const showBubbleForAnimal = (a: RiggedAnimal, action: NanoAnimalAction, bondLevel: number) => {
      setBubble({
        animalId: a.spec.id,
        nameHe: a.spec.nameHe,
        factHe: a.spec.factHe,
        treatNameHe: a.spec.treatNameHe,
        treatEmoji: a.spec.treatEmoji,
        actionLabelHe:
          action === 'feed'
            ? `נהנתה מ${a.spec.treatNameHe} ${a.spec.treatEmoji}`
            : 'קפצה משמחה על הליטוף! 🐾',
        xpLabelHe: action === 'feed' ? '+10 XP ✨' : '+5 XP ✨',
        bondLevel,
        x: Math.max(135, Math.min(window.innerWidth - 135, a.x)),
        y: Math.max(92, a.y - 34),
      });
      scheduleBubbleDismiss(5200);
    };

    const triggerPet = (a: RiggedAnimal) => {
      a.flipTimer = 0.78;
      a.happyHopTimer = 0.55;
      spawnSparkleBurst(a.x, a.y, 14);
      playAnimalChime('pet');
      const level = bumpBond(a.spec.id, 1);
      interactRef.current?.(a.spec.nameHe, 'pet', 5);
      showBubbleForAnimal(a, 'pet', level);
    };

    const triggerFeed = (targetAnimal?: RiggedAnimal) => {
      const chosen = targetAnimal || animals[Math.floor(Math.random() * animals.length)];
      if (!chosen) return;

      // Drop a 3D treat slightly ahead of the chosen animal on its current rim
      const offsetX = chosen.facing >= 0 ? 28 : -28;
      const treatX = Math.max(32, Math.min(width - 32, chosen.x + offsetX));
      const treatTargetY = chosen.y;
      const treatStartY = Math.max(44, treatTargetY - 90);

      const treatGroup = buildTreatMesh(chosen.spec.treatColor);
      treatGroup.position.set(treatX, height - treatStartY, chosen.z + 8);
      scene.add(treatGroup);

      const treatId = nextTreatId++;
      activeTreats.push({
        id: treatId,
        mesh: treatGroup,
        x: treatX,
        y: treatStartY,
        targetY: treatTargetY,
        vy: 0,
        age: 0,
        eaten: false,
        animalId: chosen.spec.id,
      });

      // Immediately make the chosen animal leap toward the treat
      chosen.seekingTreatId = treatId;
      chosen.phase = 'jumping';
      chosen.phaseTimer = 0;
      chosen.startX = chosen.x;
      chosen.startY = chosen.y;
      chosen.targetX = treatX;
      chosen.targetY = treatTargetY;
      chosen.facing = treatX >= chosen.x ? 1 : -1;
      chosen.phaseDuration = 0.52;

      spawnSparkleBurst(treatX, treatStartY + 12, 8);
      playAnimalChime('feed');
    };

    engineApiRef.current = {
      petAnimalById: (id) => {
        const found = animals.find((a) => a.spec.id === id);
        if (found) triggerPet(found);
      },
      feedAnimalById: (id) => {
        const found = id ? animals.find((a) => a.spec.id === id) : undefined;
        triggerFeed(found);
      },
    };

    const pickNextPerch = (animal: RiggedAnimal): PerchTarget => {
      const zoneLabel = animal.spec.kind === 'hummingbird' ? 'top_sky' : 'bottom_rim';
      const zonePool = perches.filter((p) => p.label === zoneLabel);
      if (zonePool.length === 0) {
        return {
          x: width - 48,
          y: zoneLabel === 'top_sky' ? 32 : Math.max(120, height - 42),
          minX: 28,
          maxX: width - 28,
          label: zoneLabel,
        };
      }
      const preferred = zonePool.filter((p) => Math.abs(p.x - animal.x) > 48);
      const pool = preferred.length > 0 ? preferred : zonePool;
      return pool[Math.floor(Math.random() * pool.length)];
    };

    // Non-blocking window click: petting any 3D animal triggers happy flip + 3D sparkles + XP
    const handleWindowClick = (e: MouseEvent) => {
      if (isInteractiveDomTarget(e.target)) return;
      for (const a of animals) {
        const dx = e.clientX - a.x;
        const dy = e.clientY - (a.y - 16);
        if (Math.hypot(dx, dy) <= 44) {
          triggerPet(a);
          break;
        }
      }
    };
    window.addEventListener('click', handleWindowClick, { passive: true });

    const refreshPerches = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      perches = scanSafePerchTargets(width, height);
    };

    const handleResize = () => {
      refreshPerches();
      renderer.setSize(width, height, false);
      camera.right = width;
      camera.top = height;
      camera.updateProjectionMatrix();
      camera.lookAt(width / 2, height / 2, 0);
    };
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('scroll', refreshPerches, { passive: true });
    const perchInterval = window.setInterval(refreshPerches, 2800);

    let rafId = 0;
    let timeoutId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDrawSw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            timeoutId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          }
        };
        timeoutId = window.setTimeout(poll, 5);
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    };

    const step = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      // 1. Update falling 3D treats
      for (let tIdx = activeTreats.length - 1; tIdx >= 0; tIdx--) {
        const treat = activeTreats[tIdx];
        treat.age += dt;
        if (!treat.eaten) {
          treat.vy += 380 * dt;
          treat.y = Math.min(treat.targetY, treat.y + treat.vy * dt);
          treat.mesh.position.set(treat.x, height - treat.y + 6, 48);
          treat.mesh.rotation.y += dt * 3.8;
          treat.mesh.rotation.z = Math.sin(treat.age * 8) * 0.16;
        }
        if (treat.eaten || treat.age > 6) {
          scene.remove(treat.mesh);
          treat.mesh.traverse((child) => {
            const m = child as THREE.Mesh;
            if (m.isMesh) {
              m.geometry?.dispose();
              if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
              else m.material?.dispose();
            }
          });
          activeTreats.splice(tIdx, 1);
        }
      }

      // 2. Update 3D animals
      for (let i = 0; i < animals.length; i++) {
        const a = animals[i];
        a.phaseTimer += dt;
        a.bobPhase += dt * 3.4;

        let arcZ = 0;
        let squashY = 1;
        let squashX = 1;
        let pitchZ = 0;

        if (a.phase === 'perched') {
          const ctx = ambientRef.current;
          const calmShelter = Boolean(
            ctx && ctx.ambientEnabled && (ctx.isStormy || ctx.dayPhase === 'night' || ctx.weatherCue === 'rain'),
          );
          squashY = 1 + Math.sin(a.bobPhase * (calmShelter ? 0.55 : 1)) * 0.04;
          if (a.phaseTimer >= a.phaseDuration) {
            a.phaseTimer = 0;
            const walkChance = calmShelter ? 0.16 : 0.36;
            if (Math.random() < walkChance && a.perchMaxX - a.perchMinX > 28) {
              a.phase = 'edge_walk';
              a.phaseDuration = 1.4 + Math.random() * 1.8;
              a.walkDir = a.x > (a.perchMinX + a.perchMaxX) / 2 ? -1 : 1;
              a.facing = a.walkDir;
            } else if (calmShelter && Math.random() < 0.62) {
              // Shelter quietly longer during storms or night
              a.phaseDuration = 4.6 + Math.random() * 4.2;
            } else {
              a.phase = 'crouch';
              a.phaseDuration = 0.34;
              const next = pickNextPerch(a);
              a.startX = a.x;
              a.startY = a.y;
              a.targetX = next.x;
              a.targetY = next.y;
              a.perchMinX = next.minX;
              a.perchMaxX = next.maxX;
              a.facing = a.targetX >= a.startX ? 1 : -1;
            }
          }
        } else if (a.phase === 'edge_walk') {
          const speed = a.spec.kind === 'gecko' ? 34 : 24;
          a.x += a.walkDir * speed * dt;
          if (a.x <= a.perchMinX) {
            a.x = a.perchMinX;
            a.walkDir = 1;
            a.facing = 1;
          } else if (a.x >= a.perchMaxX) {
            a.x = a.perchMaxX;
            a.walkDir = -1;
            a.facing = -1;
          }
          squashY = 1 + Math.abs(Math.sin(a.bobPhase * 3.2)) * 0.08;
          if (a.phaseTimer >= a.phaseDuration) {
            a.phase = 'perched';
            a.phaseTimer = 0;
            a.phaseDuration = 2.4 + Math.random() * 3.5;
          }
        } else if (a.phase === 'crouch') {
          const p = Math.min(1, a.phaseTimer / a.phaseDuration);
          squashY = 1 - p * 0.28;
          squashX = 1 + p * 0.18;
          if (p >= 1) {
            a.phase = 'jumping';
            a.phaseTimer = 0;
            const dist = Math.hypot(a.targetX - a.startX, a.targetY - a.startY);
            a.phaseDuration = Math.max(0.65, Math.min(1.55, 0.55 + dist / 460));
          }
        } else if (a.phase === 'jumping') {
          const t = Math.min(1, a.phaseTimer / a.phaseDuration);
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          // Keep top-bar bird strictly inside header sky & ground critters low along bottom rim
          const arcHeight = a.spec.kind === 'hummingbird' ? 8 : 22;
          const parabola = 4 * t * (1 - t);

          a.x = a.startX + (a.targetX - a.startX) * ease;
          a.y = a.startY + (a.targetY - a.startY) * ease - arcHeight * parabola;
          arcZ = (a.spec.kind === 'hummingbird' ? 12 : 18) * parabola;
          pitchZ = (0.5 - t) * 0.35;
          squashY = 1 + parabola * 0.1;

          if (t >= 1) {
            a.x = a.targetX;
            a.y = a.targetY;
            a.phase = 'landing';
            a.phaseTimer = 0;
            a.phaseDuration = 0.28;

            // Check if animal arrived at its dropped treat!
            if (a.seekingTreatId !== null) {
              const eatenTreat = activeTreats.find((tr) => tr.id === a.seekingTreatId);
              a.seekingTreatId = null;
              if (eatenTreat) {
                eatenTreat.eaten = true;
                a.flipTimer = 0.85;
                a.happyHopTimer = 0.65;
                spawnSparkleBurst(a.x, a.y, 20);
                const level = bumpBond(a.spec.id, 2);
                interactRef.current?.(a.spec.nameHe, 'feed', 10);
                showBubbleForAnimal(a, 'feed', level);
              }
            }
          }
        } else if (a.phase === 'landing') {
          const p = Math.min(1, a.phaseTimer / a.phaseDuration);
          const bounce = Math.sin(p * Math.PI);
          squashY = 1 - bounce * 0.24;
          squashX = 1 + bounce * 0.18;
          if (p >= 1) {
            a.phase = 'perched';
            a.phaseTimer = 0;
            a.phaseDuration = 2.8 + Math.random() * 4.2;
          }
        }

        // Joyful 360° backflip + celebratory double-hop on pet/feed
        let flipRot = 0;
        let flipLift = 0;
        if (a.flipTimer > 0) {
          a.flipTimer = Math.max(0, a.flipTimer - dt);
          const ft = 1 - a.flipTimer / 0.85;
          flipRot = ft * Math.PI * 2;
          flipLift = Math.sin(ft * Math.PI) * 44;
        }
        if (a.happyHopTimer > 0) {
          a.happyHopTimer = Math.max(0, a.happyHopTimer - dt);
          squashY += Math.sin(a.happyHopTimer * 24) * 0.12;
        }

        if (a.leftWing && a.rightWing) {
          if (a.spec.kind === 'hummingbird') {
            const flapSpeed = a.phase === 'jumping' || a.flipTimer > 0 ? 40 : 18;
            const amp = a.phase === 'jumping' || a.flipTimer > 0 ? 0.92 : 0.35;
            const ang = Math.sin(now * 0.001 * flapSpeed + i) * amp;
            a.leftWing.rotation.x = ang;
            a.rightWing.rotation.x = -ang;
          } else {
            const spread = a.phase === 'jumping' ? 0.1 : -0.55;
            a.leftWing.rotation.x += (spread - a.leftWing.rotation.x) * 0.15;
            a.rightWing.rotation.x += (-spread - a.rightWing.rotation.x) * 0.15;
          }
        }

        if (a.tail) {
          const wagFreq = a.happyHopTimer > 0 ? 5.2 : 1.7;
          a.tail.rotation.y = Math.sin(a.bobPhase * wagFreq) * 0.3;
        }
        if (a.head) {
          a.head.rotation.y = Math.sin(a.bobPhase * 0.65) * 0.24;
        }

        a.root.position.set(a.x, height - a.y + flipLift, a.z + arcZ);
        const targetRotY = a.facing >= 0 ? 0.24 : Math.PI - 0.24;
        a.root.rotation.y += (targetRotY - a.root.rotation.y) * 0.16;
        a.body.rotation.z = pitchZ + flipRot;
        a.body.scale.set(squashX, squashY, 1);
      }

      // 3. Update 3D sparkle burst pool (zero allocations)
      let anySparkleUpdated = false;
      for (let i = 0; i < SPARKLE_POOL_SIZE; i++) {
        const p = sparkles[i];
        if (!p.active) continue;
        anySparkleUpdated = true;
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          _dummy.position.set(0, 0, -500);
          _dummy.scale.set(0, 0, 0);
          _dummy.updateMatrix();
          sparkleMesh.setMatrixAt(i, _dummy.matrix);
          continue;
        }
        p.vy -= 120 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        const lifeT = 1 - p.age / p.life;
        const s = p.scale * lifeT;
        _dummy.position.set(p.x, p.y, p.z);
        _dummy.rotation.set(p.age * p.rotSpeed, p.age * p.rotSpeed * 1.3, 0);
        _dummy.scale.set(s, s, s);
        _dummy.updateMatrix();
        sparkleMesh.setMatrixAt(i, _dummy.matrix);
      }
      if (anySparkleUpdated) {
        sparkleMesh.instanceMatrix.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDrawSw(() => {
          if (!disposed) step(performance.now());
        });
      } else {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);

    return () => {
      disposed = true;
      engineApiRef.current = null;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
      window.clearInterval(perchInterval);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      window.removeEventListener('click', handleWindowClick);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', refreshPerches);

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
      lightsRef.current = null;
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [visible, prefersReduced, scheduleBubbleDismiss]);

  if (!visible || prefersReduced) return null;

  return (
    <>
      <div
        ref={mountRef}
        aria-hidden="true"
        className="fixed inset-0 z-[25] md:z-[31] pointer-events-none overflow-hidden"
      />
      {bubble && (
        <div
          data-nano-bubble="true"
          style={{ left: bubble.x, top: bubble.y }}
          onMouseEnter={() => {
            bubbleHoverRef.current = true;
            if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
          }}
          onMouseLeave={() => {
            bubbleHoverRef.current = false;
            scheduleBubbleDismiss(2200);
          }}
          className="hidden md:block fixed z-40 -translate-x-1/2 -translate-y-full pointer-events-auto"
        >
          <div
            dir="rtl"
            className="px-3.5 py-2.5 rounded-2xl bg-[#091c16] text-white border border-[#e2b35b]/60 shadow-2xl text-[11px] w-[245px] space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-[#e2b35b] truncate">{bubble.nameHe}</div>
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold shrink-0">
                {bubble.xpLabelHe}
              </span>
            </div>

            <div className="text-emerald-200 font-semibold leading-snug">
              {bubble.actionLabelHe}
            </div>

            <div className="text-slate-300 leading-snug text-[10.5px]">{bubble.factHe}</div>

            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <span className="text-[10px] text-rose-300 font-bold">
                {'❤️'.repeat(Math.min(5, Math.max(1, Math.ceil(bubble.bondLevel / 2))))}{' '}
                <span className="text-slate-400 font-mono">({bubble.bondLevel})</span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => engineApiRef.current?.petAnimalById(bubble.animalId)}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold transition-colors"
                >
                  לטף 🐾
                </button>
                <button
                  type="button"
                  onClick={() => engineApiRef.current?.feedAnimalById(bubble.animalId)}
                  className="px-2 py-1 rounded-lg bg-[#e2b35b] hover:bg-amber-300 text-[#071a13] text-[10px] font-extrabold transition-colors"
                >
                  פנק {bubble.treatEmoji}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
