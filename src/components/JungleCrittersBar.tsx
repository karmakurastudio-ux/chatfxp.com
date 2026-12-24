import { useEffect, useRef, useState } from 'react';
import type { AmbientWeatherCue, DayPhase } from '../hooks/useSmartAmbientWindow';

export interface AmbientCritterContext {
  dayPhase: DayPhase;
  weatherCue: AmbientWeatherCue;
  isStormy: boolean;
  ambientEnabled: boolean;
  reducedMotion: boolean;
}

type TopBirdSpecies = 'bird_blue' | 'bird_goldfinch';
type GroundPetSpecies = 'dog_golden' | 'dog_sleeping_pup' | 'cat_calico' | 'cat_tuxedo';
type GroundPetBehavior = 'walk' | 'pause' | 'sit_blink' | 'sleep' | 'happy';

interface PerchTarget {
  id: string;
  xPx: number;
  yPx: number;
}

interface CalmBirdSpec {
  id: string;
  species: TopBirdSpecies;
  initialOffsetMs: number;
}

interface CalmBirdRuntime {
  xPx: number;
  yPx: number;
  dir: 1 | -1;
  phase: number;
  mode: 'perch' | 'glide';
  perchId: string | null;
  stateEndsAt: number;
  glideStartAt: number;
  glideDurationMs: number;
  fromX: number;
  fromY: number;
  ctrlX: number;
  ctrlY: number;
  toX: number;
  toY: number;
  tiltDeg: number;
}

interface GroundPetSpec {
  id: string;
  species: GroundPetSpecies;
  group: 'dog' | 'cat';
  nameHe: string;
  defaultBehavior: GroundPetBehavior;
  anchorX: number;
  baseSpeed: number;
  mostlyStationary?: boolean;
}

interface GroundPetRuntime {
  xPct: number;
  dir: 1 | -1;
  behavior: GroundPetBehavior;
  stateEndsAt: number;
  phase: number;
  hopY: number;
  vy: number;
}

const GROUND_GRAVITY = 260;

// ── Strictly 1–2 Calm Perching Birds (Slow Glides, 15–30s Perches on UI Buttons & Edges) ──
const CALM_PERCHING_BIRDS: readonly CalmBirdSpec[] = [
  { id: 'sky-bluebird', species: 'bird_blue', initialOffsetMs: 17000 },
  { id: 'sky-goldfinch', species: 'bird_goldfinch', initialOffsetMs: 25500 },
];

// ── Calm Emotional Support Pets Resting Flush ON TOP of the Docked Bottom Bar's Upper Edge ──
const BOTTOM_GROUND_PETS: readonly GroundPetSpec[] = [
  {
    id: 'pet-dog-golden',
    species: 'dog_golden',
    group: 'dog',
    nameHe: 'גולדי · גור גולדן',
    defaultBehavior: 'pause',
    anchorX: 16,
    baseSpeed: 0.78,
  },
  {
    id: 'pet-dog-sleep',
    species: 'dog_sleeping_pup',
    group: 'dog',
    nameHe: 'חלומי · גור ישנוני',
    defaultBehavior: 'sleep',
    anchorX: 30,
    baseSpeed: 0,
    mostlyStationary: true,
  },
  {
    id: 'pet-cat-calico',
    species: 'cat_calico',
    group: 'cat',
    nameHe: 'לולה · חתולת טריקולור',
    defaultBehavior: 'sit_blink',
    anchorX: 68,
    baseSpeed: 0,
    mostlyStationary: true,
  },
  {
    id: 'pet-cat-tuxedo-sleep',
    species: 'cat_tuxedo',
    group: 'cat',
    nameHe: 'טוקסי · חתול נמנם',
    defaultBehavior: 'sleep',
    anchorX: 84,
    baseSpeed: 0,
    mostlyStationary: true,
  },
];

function collectVisiblePerchTargets(): PerchTarget[] {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return [
      { id: 'fallback-left', xPx: 96, yPx: 36 },
      { id: 'fallback-right', xPx: 820, yPx: 36 },
    ];
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const found: PerchTarget[] = [];

  const nodes = document.querySelectorAll<HTMLElement>('[data-bird-perch]');
  nodes.forEach((el, idx) => {
    const rect = el.getBoundingClientRect();
    if (rect.width < 18 || rect.height < 14) return;
    if (rect.top < 26 || rect.top > vh - 16) return;
    if (rect.left < 16 || rect.right > vw - 16) return;

    const tag = el.getAttribute('data-bird-perch') || `node-${idx}`;
    // Sit gently right on the top edge of the button/card (bird feet rest at yPx)
    const xOffset = tag === 'composer' ? Math.min(rect.width - 36, Math.max(36, rect.width * 0.14)) : rect.width * 0.5;
    found.push({
      id: `${tag}-${idx}`,
      xPx: Math.max(28, Math.min(vw - 28, rect.left + xOffset)),
      yPx: Math.max(18, rect.top - 13),
    });

    if (tag === 'composer' && rect.width > 300) {
      found.push({
        id: `${tag}-far-${idx}`,
        xPx: Math.max(28, Math.min(vw - 28, rect.right - Math.min(48, rect.width * 0.14))),
        yPx: Math.max(18, rect.top - 13),
      });
    }
  });

  // Always include calm header-edge perches as gentle fallbacks so birds always have serene resting spots
  found.push(
    { id: 'header-edge-left', xPx: Math.max(42, Math.min(132, vw * 0.08)), yPx: 31 },
    { id: 'header-edge-right', xPx: Math.max(vw - 132, vw * 0.92), yPx: 31 },
  );

  return found;
}

function measureActiveBottomDockHeight(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 38;
  const docks = document.querySelectorAll<HTMLElement>('[data-bottom-dock]');
  for (const el of docks) {
    const rect = el.getBoundingClientRect();
    if (rect.height > 10 && rect.width > 10) {
      return Math.round(rect.height);
    }
  }
  return window.innerWidth < 768 ? 64 : 38;
}

function createInitialBirds(): Record<string, CalmBirdRuntime> {
  const now = performance.now();
  const targets = collectVisiblePerchTargets();
  const map: Record<string, CalmBirdRuntime> = {};
  CALM_PERCHING_BIRDS.forEach((spec, idx) => {
    const anchor = targets[idx % targets.length] || {
      id: `init-${idx}`,
      xPx: idx === 0 ? 96 : 240,
      yPx: 31,
    };
    map[spec.id] = {
      xPx: anchor.xPx,
      yPx: anchor.yPx,
      dir: idx % 2 === 0 ? 1 : -1,
      phase: idx * 2.3,
      mode: 'perch',
      perchId: anchor.id,
      stateEndsAt: now + spec.initialOffsetMs,
      glideStartAt: now,
      glideDurationMs: 4200,
      fromX: anchor.xPx,
      fromY: anchor.yPx,
      ctrlX: anchor.xPx,
      ctrlY: anchor.yPx,
      toX: anchor.xPx,
      toY: anchor.yPx,
      tiltDeg: 0,
    };
  });
  return map;
}

function createInitialPets(): Record<string, GroundPetRuntime> {
  const now = performance.now();
  const map: Record<string, GroundPetRuntime> = {};
  BOTTOM_GROUND_PETS.forEach((pet, idx) => {
    map[pet.id] = {
      xPct: pet.anchorX,
      dir: idx % 2 === 0 ? 1 : -1,
      behavior: pet.defaultBehavior,
      stateEndsAt: now + 9000 + idx * 3200,
      phase: idx * 1.6,
      hopY: 0,
      vy: 0,
    };
  });
  return map;
}

function FloatingZzz({ phase, offsetX = 16, offsetY = 3 }: { phase: number; offsetX?: number; offsetY?: number }) {
  const t1 = (phase * 0.2) % 1;
  const t2 = (phase * 0.2 + 0.5) % 1;
  const y1 = offsetY - t1 * 7.5;
  const x1 = offsetX + Math.sin(t1 * Math.PI * 2) * 1.2;
  const o1 = Math.sin(t1 * Math.PI) * 0.8;

  const y2 = offsetY - 1.5 - t2 * 8.5;
  const x2 = offsetX + 2.2 + Math.cos(t2 * Math.PI * 2) * 1.2;
  const o2 = Math.sin(t2 * Math.PI) * 0.68;

  return (
    <g aria-hidden="true">
      <text
        x={x1}
        y={y1}
        fontSize="5.2"
        fontWeight="700"
        fill="#64748B"
        opacity={o1.toFixed(2)}
        style={{ fontFamily: 'system-ui, sans-serif' }}
      >
        z
      </text>
      <text
        x={x2}
        y={y2}
        fontSize="6.4"
        fontWeight="700"
        fill="#475569"
        opacity={o2.toFixed(2)}
        style={{ fontFamily: 'system-ui, sans-serif' }}
      >
        Z
      </text>
    </g>
  );
}

function TopSkyBirdSvg({
  species,
  phase,
  gliding,
  perched = false,
}: {
  species: TopBirdSpecies;
  phase: number;
  gliding: boolean;
  perched?: boolean;
}) {
  const wingFlap = perched ? -3.4 : gliding ? Math.sin(phase * 1.2) * 2.1 - 0.6 : Math.sin(phase * 1.6) * 4.8;
  const farWing = perched ? -2.8 : gliding ? Math.sin(phase * 1.2 + 0.3) * 1.7 - 0.4 : Math.sin(phase * 1.6 + 0.35) * 4.1;
  const headBob = perched ? Math.sin(phase * 0.55) * 0.45 : 0;

  const palette =
    species === 'bird_blue'
      ? { body: '#0EA5E9', belly: '#E0F2FE', wing: '#0369A1', far: '#0284C7', head: '#38BDF8', accent: '#7DD3FC' }
      : { body: '#EAB308', belly: '#FEF9C3', wing: '#854D0E', far: '#A16207', head: '#FACC15', accent: '#FEF08A' };

  return (
    <svg width="21" height="18" viewBox="0 0 28 24" fill="none" aria-hidden="true">
      {perched && (
        <g stroke="#92400E" strokeWidth="1" strokeLinecap="round" opacity="0.85">
          <line x1="12.6" y1="15.4" x2="12.2" y2="19.5" />
          <line x1="15.2" y1="15.4" x2="15.4" y2="19.5" />
        </g>
      )}
      <path
        d={`M12 11.8 Q15.2 ${6 - farWing} 19 ${9.4 - farWing * 0.7} Q15.4 11.4 12 11.8 Z`}
        fill={palette.far}
        opacity="0.86"
      />
      <path d="M8 12.6 L1.8 10.4 L3.5 13.6 L2 15 L8.2 14 Z" fill={palette.wing} />
      <ellipse cx="13.5" cy="13" rx="5.5" ry="2.9" fill={palette.body} />
      <ellipse cx="14.5" cy="14.2" rx="3.4" ry="1.3" fill={palette.belly} />
      <path
        d={`M10.2 12.4 Q12.6 ${5.2 - wingFlap} 17.4 ${8.6 - wingFlap * 0.8} Q13.8 13.4 10.2 12.4 Z`}
        fill={palette.wing}
      />
      <path
        d={`M11.2 12.2 Q13.1 ${7 - wingFlap * 0.7} 16.3 ${9.4 - wingFlap * 0.6}`}
        stroke={palette.accent}
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <g transform={`translate(0, ${headBob.toFixed(2)})`}>
        <circle cx="19" cy="11.2" r="2.4" fill={palette.head} />
        <polygon points="21.2,10.7 24.8,11.4 21.2,12.2" fill="#F59E0B" />
        <circle cx="19.7" cy="10.8" r="0.6" fill="#0F172A" />
      </g>
    </svg>
  );
}

function GroundPetSvg({
  species,
  phase,
  behavior,
}: {
  species: GroundPetSpecies;
  phase: number;
  behavior: GroundPetBehavior;
}) {
  const isWalking = behavior === 'walk' || behavior === 'happy';
  const isSleeping = behavior === 'sleep';
  const legA = isWalking ? Math.sin(phase) * 1.7 : 0;
  const legB = isWalking ? Math.sin(phase + Math.PI) * 1.7 : 0;
  const tailWag = Math.sin(phase * 1.1) * (behavior === 'happy' ? 2.6 : 1.1);
  const headBob = isWalking ? Math.abs(Math.sin(phase)) * 0.55 : 0;
  const breathScale = isSleeping ? 1 + Math.sin(phase * 0.75) * 0.04 : 1;
  const isBlinking = behavior === 'sit_blink' && Math.sin(phase * 0.65) > 0.94;

  // ── Curled-Up Sleeping Puppy (breathing + gentle Zzz) ──
  if (species === 'dog_sleeping_pup' || (species === 'dog_golden' && isSleeping)) {
    return (
      <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
        <FloatingZzz phase={phase} offsetX={18} offsetY={8} />
        <g transform={`translate(14, 18.5) scale(${breathScale.toFixed(3)}, ${(2 - breathScale).toFixed(3)}) translate(-14, -18.5)`}>
          <ellipse cx="13.5" cy="20.6" rx="9.2" ry="1.5" fill="#0F172A" opacity="0.14" />
          <ellipse cx="13" cy="17.3" rx="7.6" ry="3.7" fill="#D97706" />
          <ellipse cx="12.5" cy="18.3" rx="5" ry="2" fill="#FCD34D" opacity="0.7" />
          <path d="M5.8 18.4 Q8 20.6 12.2 19.8" stroke="#92400E" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="18.2" cy="17.2" r="3.2" fill="#D97706" />
          <ellipse cx="20.8" cy="18.1" rx="1.6" ry="1.1" fill="#FCD34D" />
          <ellipse cx="16.5" cy="17.9" rx="1.3" ry="2.2" fill="#92400E" />
          <path d="M18.4 16.9 Q19.3 17.6 20.2 16.9" stroke="#1C1917" strokeWidth="0.8" strokeLinecap="round" />
          <circle cx="22.1" cy="18" r="0.65" fill="#1C1917" />
          <ellipse cx="19.6" cy="19.7" rx="1.5" ry="0.9" fill="#FCD34D" />
        </g>
      </svg>
    );
  }

  // ── Gently Strolling / Resting Golden Puppy ──
  if (species === 'dog_golden') {
    return (
      <svg width="26" height="21" viewBox="0 0 28 22" fill="none" aria-hidden="true">
        <path
          d={`M6 12 Q${2.8 + tailWag * 0.4} ${7.8 - Math.abs(tailWag) * 0.25} ${4.8 + tailWag * 0.55} 5.8`}
          stroke="#D97706"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <ellipse cx="13" cy="13.6" rx="6.4" ry="3.5" fill="#F59E0B" />
        <ellipse cx="13" cy="14.5" rx="4.3" ry="1.9" fill="#FCD34D" opacity="0.65" />
        <line x1={9 + legA * 0.4} y1="16" x2={8.6 + legA} y2="20.4" stroke="#B45309" strokeWidth="1.7" strokeLinecap="round" />
        <line x1={11 + legB * 0.4} y1="16.2" x2={11 + legB} y2="20.4" stroke="#D97706" strokeWidth="1.7" strokeLinecap="round" />
        <line x1={15.5 + legB * 0.4} y1="16.2" x2={15.5 + legB} y2="20.4" stroke="#B45309" strokeWidth="1.7" strokeLinecap="round" />
        <line x1={17.5 + legA * 0.4} y1="16" x2={18 + legA} y2="20.4" stroke="#D97706" strokeWidth="1.7" strokeLinecap="round" />
        <g transform={`translate(0, ${-headBob})`}>
          <circle cx="20" cy="9.6" r="3.5" fill="#F59E0B" />
          <ellipse cx="23.1" cy="10.3" rx="1.8" ry="1.3" fill="#FDE68A" />
          <ellipse cx="18.2" cy="10.3" rx="1.3" ry="2.3" fill="#B45309" />
          <circle cx="21.4" cy="9" r="0.65" fill="#1C1917" />
          <circle cx="24.4" cy="10" r="0.65" fill="#1C1917" />
          <path d="M17.3 12.2 Q19.5 13.3 21.2 12.2" stroke="#EF4444" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // ── Sitting & Slow-Blinking Calico Cat ──
  if (species === 'cat_calico') {
    const tailSweep = Math.sin(phase * 0.85) * 1.1;
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="21.4" rx="6.5" ry="1.2" fill="#0F172A" opacity="0.14" />
        <path
          d={`M6.8 19.6 C3.2 19.2 3 ${15.2 + tailSweep * 0.4} ${5.2 + tailSweep * 0.35} 14`}
          stroke="#1E293B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <ellipse cx="12" cy="16.4" rx="4.7" ry="4.9" fill="#FFFBEB" />
        <path d="M8.5 14.2 Q11.2 13 11.6 16.2 Q9.4 17.5 8 15.6 Z" fill="#F97316" />
        <path d="M14 15.5 Q16.3 15.8 15.8 18.8 Q13.8 18.8 13.5 17 Z" fill="#334155" />
        <ellipse cx="10.6" cy="20.6" rx="1.2" ry="0.85" fill="#FFFBEB" />
        <ellipse cx="13.4" cy="20.6" rx="1.2" ry="0.85" fill="#FFFBEB" />
        <path d="M8.8 9.2 L8 5.4 L11.1 7.8 Z" fill="#F97316" />
        <path d="M13 7.8 L15.8 5.4 L15.3 9.2 Z" fill="#334155" />
        <circle cx="12" cy="10.2" r="3.4" fill="#FFFBEB" />
        <path d="M9.4 8.2 Q11.4 7.4 11.6 9.5 Q9.8 10.2 9.1 9.1 Z" fill="#F97316" opacity="0.9" />
        {isBlinking ? (
          <>
            <path d="M10.1 10.2 Q10.7 10.8 11.3 10.2" stroke="#0F172A" strokeWidth="0.75" strokeLinecap="round" />
            <path d="M12.7 10.2 Q13.3 10.8 13.9 10.2" stroke="#0F172A" strokeWidth="0.75" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="10.7" cy="10.1" r="0.65" fill="#065F46" />
            <circle cx="13.3" cy="10.1" r="0.65" fill="#065F46" />
          </>
        )}
        <polygon points="11.6,11.1 12.4,11.1 12,11.6" fill="#FB7185" />
      </svg>
    );
  }

  // ── Curled-Up Sleeping Tuxedo Cat ──
  return (
    <svg width="26" height="23" viewBox="0 0 26 23" fill="none" aria-hidden="true">
      <FloatingZzz phase={phase + 1.8} offsetX={16} offsetY={8} />
      <g transform={`translate(13, 18) scale(${breathScale.toFixed(3)}, ${(2 - breathScale).toFixed(3)}) translate(-13, -18)`}>
        <ellipse cx="13" cy="20.4" rx="8.2" ry="1.3" fill="#0F172A" opacity="0.16" />
        <ellipse cx="12.5" cy="17.2" rx="6.8" ry="3.4" fill="#0F172A" />
        <ellipse cx="14.5" cy="18.2" rx="2.5" ry="1.4" fill="#F8FAFC" />
        <path d="M6.2 18 Q9.5 20.4 14.5 19.6" stroke="#1E293B" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M15.4 14.2 L14.9 11.4 L17.3 13.4 Z" fill="#0F172A" />
        <path d="M17.8 13.4 L19.8 11.5 L19.6 14.4 Z" fill="#1E293B" />
        <circle cx="17.4" cy="16.2" r="2.9" fill="#0F172A" />
        <ellipse cx="18.6" cy="17.1" rx="1.2" ry="0.85" fill="#F8FAFC" />
        <path d="M17.2 15.9 Q18 16.5 18.8 15.9" stroke="#FACC15" strokeWidth="0.75" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/**
 * Calm emotional support wildlife overlay:
 * 1. Resting & gently strolling dogs/cats sitting flush ON TOP of the docked bottom bar's upper edge (never hidden behind it).
 * 2. 2 gentle birds that glide slowly along curved paths and perch quietly on UI buttons/composer edges for 15–30 seconds.
 * Strictly `pointer-events-none` so clicks and reading are never obstructed.
 */
export function JungleCrittersBar({
  visible = true,
  feedSignal = 0,
  ambientContext,
}: {
  visible?: boolean;
  feedSignal?: number;
  ambientContext?: AmbientCritterContext;
  onAnimalInteract?: (animalNameHe: string, action: 'pet' | 'feed', xpAmount: number) => void;
}) {
  const [birds, setBirds] = useState<Record<string, CalmBirdRuntime>>(() => createInitialBirds());
  const [pets, setPets] = useState<Record<string, GroundPetRuntime>>(() => createInitialPets());
  const [dockHeight, setDockHeight] = useState<number>(() => measureActiveBottomDockHeight());
  const [reducedMotion, setReducedMotion] = useState(false);

  const birdsRef = useRef<Record<string, CalmBirdRuntime>>(birds);
  const petsRef = useRef<Record<string, GroundPetRuntime>>(pets);
  const ambientRef = useRef<AmbientCritterContext | undefined>(ambientContext);
  ambientRef.current = ambientContext;

  const isReducedMotion = reducedMotion || Boolean(ambientContext?.reducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Measure the active docked bottom bar dynamically so pets always rest cleanly ON TOP of its upper rim
  useEffect(() => {
    if (!visible || typeof window === 'undefined') return;
    const updateDock = () => setDockHeight(measureActiveBottomDockHeight());
    updateDock();
    window.addEventListener('resize', updateDock, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateDock);
      document.querySelectorAll<HTMLElement>('[data-bottom-dock]').forEach((el) => observer?.observe(el));
    }
    return () => {
      window.removeEventListener('resize', updateDock);
      observer?.disconnect();
    };
  }, [visible]);

  // Gentle happy hop on resting dog when user sends a treat
  useEffect(() => {
    if (!feedSignal || !visible) return;
    const runtime = petsRef.current['pet-dog-golden'];
    if (runtime) {
      runtime.behavior = 'happy';
      runtime.vy = Math.max(runtime.vy, 64);
      runtime.stateEndsAt = performance.now() + 2200;
    }
  }, [feedSignal, visible]);

  useEffect(() => {
    if (!visible || isReducedMotion) return;
    let rafId = 0;
    let lastTime = performance.now();
    let lastRender = lastTime;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const ctx = ambientRef.current;
      const calmShelter = Boolean(
        ctx && ctx.ambientEnabled && (ctx.isStormy || ctx.dayPhase === 'night' || ctx.weatherCue === 'rain'),
      );

      // 1) Calm Perching Birds: rest 15–30s on UI buttons/edges, then glide gently over 3.8–5.4s to another perch
      const birdState = birdsRef.current;
      const occupiedPerches = new Set<string>();
      for (const spec of CALM_PERCHING_BIRDS) {
        const b = birdState[spec.id];
        if (b?.perchId) occupiedPerches.add(b.perchId);
      }

      for (const spec of CALM_PERCHING_BIRDS) {
        const b = birdState[spec.id];
        if (!b) continue;

        if (b.mode === 'perch') {
          b.phase += dt * 1.4;
          b.tiltDeg += (0 - b.tiltDeg) * Math.min(1, dt * 6);

          if (now >= b.stateEndsAt) {
            const targets = collectVisiblePerchTargets();
            const candidates = targets.filter(
              (t) => t.id !== b.perchId && !occupiedPerches.has(t.id),
            );
            const pool = candidates.length > 0 ? candidates : targets;
            const nextTarget = pool[Math.floor(Math.random() * pool.length)];

            if (nextTarget) {
              if (b.perchId) occupiedPerches.delete(b.perchId);
              occupiedPerches.add(nextTarget.id);
              b.mode = 'glide';
              b.perchId = nextTarget.id;
              b.fromX = b.xPx;
              b.fromY = b.yPx;
              b.toX = nextTarget.xPx;
              b.toY = nextTarget.yPx;
              const midX = (b.fromX + b.toX) * 0.5;
              const lift = 36 + Math.min(64, Math.hypot(b.toX - b.fromX, b.toY - b.fromY) * 0.14);
              b.ctrlX = midX;
              b.ctrlY = Math.max(12, Math.min(b.fromY, b.toY) - lift);
              b.dir = b.toX >= b.fromX ? 1 : -1;
              b.glideStartAt = now;
              b.glideDurationMs = (calmShelter ? 4800 : 3800) + Math.random() * 1600;
              b.stateEndsAt = now + b.glideDurationMs;
            } else {
              b.stateEndsAt = now + 15000 + Math.random() * 15000;
            }
          }
          continue;
        }

        // Smooth quadratic Bézier glide with ease-in-out
        const rawT = Math.min(1, Math.max(0, (now - b.glideStartAt) / Math.max(1, b.glideDurationMs)));
        const t = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
        const inv = 1 - t;
        const nextX = inv * inv * b.fromX + 2 * inv * t * b.ctrlX + t * t * b.toX;
        const nextY = inv * inv * b.fromY + 2 * inv * t * b.ctrlY + t * t * b.toY;
        const dy = nextY - b.yPx;
        b.xPx = nextX;
        b.yPx = nextY;
        b.tiltDeg = Math.max(-7, Math.min(7, dy * 1.4));
        b.phase += dt * 3.1;

        if (rawT >= 1) {
          b.xPx = b.toX;
          b.yPx = b.toY;
          b.mode = 'perch';
          b.tiltDeg = 0;
          // Rest calmly for 15–30 seconds before gliding softly to another spot
          b.stateEndsAt = now + 15000 + Math.random() * 15000;
        }
      }

      // 2) Calm Docked Pets (gentle idle resting, napping, slow blink, occasional soft walk along bar ledge)
      const petState = petsRef.current;
      for (const spec of BOTTOM_GROUND_PETS) {
        const p = petState[spec.id];
        if (!p) continue;

        if (spec.mostlyStationary) {
          p.phase += dt * (p.behavior === 'sleep' ? 1.25 : 1.6);
          p.hopY = 0;
          p.vy = 0;
          continue;
        }

        if (now >= p.stateEndsAt) {
          const r = Math.random();
          if (calmShelter || r < 0.42) {
            p.behavior = 'sleep';
            p.stateEndsAt = now + 14000 + Math.random() * 10000;
          } else if (r < 0.72) {
            p.behavior = 'pause';
            p.stateEndsAt = now + 9000 + Math.random() * 7000;
          } else {
            p.behavior = 'walk';
            if (Math.random() < 0.4) p.dir = p.dir === 1 ? -1 : 1;
            p.stateEndsAt = now + 5000 + Math.random() * 4500;
          }
        }

        if (p.hopY > 0 || p.vy > 0) {
          p.vy -= GROUND_GRAVITY * dt;
          p.hopY += p.vy * dt;
          if (p.hopY <= 0) {
            p.hopY = 0;
            p.vy = 0;
          }
        }

        if (p.behavior === 'walk') {
          p.xPct += p.dir * spec.baseSpeed * (calmShelter ? 0.65 : 1) * dt;
          if (p.xPct <= 6) {
            p.xPct = 6;
            p.dir = 1;
          } else if (p.xPct >= 44) {
            p.xPct = 44;
            p.dir = -1;
          }
          p.phase += dt * 4.4;
        } else if (p.behavior === 'happy') {
          if (p.hopY === 0) p.vy = 62;
          p.phase += dt * 8.5;
        } else {
          p.phase += dt * 1.35;
        }
      }

      if (now - lastRender >= 46) {
        lastRender = now;
        setBirds({ ...birdState });
        setPets({ ...petState });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [visible, isReducedMotion]);

  if (!visible) return null;

  return (
    <>
      {/* ── 1. CALM PERCHING BIRDS (1–2 gentle birds gliding slowly & perching on UI edges/buttons) ── */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[36] pointer-events-none select-none overflow-hidden"
      >
        {CALM_PERCHING_BIRDS.map((spec) => {
          const b = birds[spec.id];
          if (!b) return null;
          return (
            <div
              key={spec.id}
              style={{
                left: `${b.xPx.toFixed(1)}px`,
                top: `${b.yPx.toFixed(1)}px`,
                transform: `translateX(-50%) scaleX(${b.dir}) rotate(${b.tiltDeg.toFixed(1)}deg)`,
              }}
              className="absolute opacity-88 dark:opacity-95 drop-shadow-[0_1px_2px_rgba(15,23,42,0.2)]"
            >
              <TopSkyBirdSvg
                species={spec.species}
                phase={b.phase}
                gliding={b.mode === 'glide'}
                perched={b.mode === 'perch'}
              />
            </div>
          );
        })}
      </div>

      {/* ── 2. CALM DOCKED PETS: Resting Flush ON TOP of the Docked Bottom Bar's Upper Edge ── */}
      <div
        aria-hidden="true"
        style={{ bottom: `${dockHeight}px` }}
        className="fixed left-0 right-0 h-[28px] z-[35] pointer-events-none select-none overflow-visible"
      >
        {BOTTOM_GROUND_PETS.map((spec, idx) => {
          const p = pets[spec.id];
          if (!p) return null;
          const hideOnSmallMobile = idx === 1 || idx === 2;
          return (
            <div
              key={spec.id}
              style={{
                left: `${p.xPct.toFixed(2)}%`,
                transform: `translate(-50%, ${-p.hopY.toFixed(1)}px) scaleX(${p.behavior === 'sleep' || p.behavior === 'sit_blink' ? 1 : p.dir})`,
              }}
              className={`absolute bottom-0 opacity-90 dark:opacity-95 drop-shadow-[0_1px_2px_rgba(15,23,42,0.16)] ${
                hideOnSmallMobile ? 'hidden md:block' : 'block'
              }`}
            >
              <GroundPetSvg species={spec.species} phase={p.phase} behavior={p.behavior} />
            </div>
          );
        })}
      </div>
    </>
  );
}

/**
 * Clean top-edge 2px reading progress line (Zero persistent floating buttons).
 */
export function InteractiveScrollEnhancer() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      setProgress(pct);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 h-[2.5px] z-50 pointer-events-none bg-transparent"
    >
      <div
        className="h-full transition-[width] duration-100 ease-out"
        style={{
          width: `${progress}%`,
          background:
            'linear-gradient(to left, var(--hub-trace-a, #0f5e43), var(--hub-trace-b, #c79236))',
          boxShadow: '0 0 8px var(--hub-trace-glow, rgba(15, 94, 67, 0.35))',
        }}
      />
    </div>
  );
}
