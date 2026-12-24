import { useEffect, useRef, useState } from 'react';
import type { AmbientWeatherCue, DayPhase } from '../hooks/useSmartAmbientWindow';

export interface AmbientCritterContext {
  dayPhase: DayPhase;
  weatherCue: AmbientWeatherCue;
  isStormy: boolean;
  ambientEnabled: boolean;
  reducedMotion: boolean;
}

type TopBirdSpecies = 'bird_blue' | 'bird_sparrow' | 'bird_goldfinch';
type GroundPetSpecies =
  | 'dog_golden'
  | 'dog_corgi'
  | 'dog_sleeping_pup'
  | 'cat_tabby'
  | 'cat_calico'
  | 'cat_tuxedo'
  | 'bunny_white'
  | 'bunny_caramel';

type GroundPetBehavior = 'walk' | 'pause' | 'sit_blink' | 'sleep' | 'hop' | 'wiggle' | 'happy';

interface TopBirdSpec {
  id: string;
  species: TopBirdSpecies;
  baseSpeed: number; // % of viewport width per second
  baseY: number; // px from top of viewport (strictly inside top header sky 8..34px)
  waveAmp: number;
}

type TopBirdFlightState = 'flap' | 'glide' | 'perch';

interface TopBirdRuntime {
  xPct: number;
  dir: 1 | -1;
  yPx: number;
  vy: number;
  phase: number;
  flightState: TopBirdFlightState;
  gliding: boolean;
  perched: boolean;
  perchX: number | null;
  targetY: number;
  stateEndsAt: number;
  tiltDeg: number;
}

interface GroundPetSpec {
  id: string;
  species: GroundPetSpecies;
  group: 'dog' | 'cat' | 'bunny';
  nameHe: string;
  defaultBehavior: GroundPetBehavior;
  anchorX: number; // starting xPct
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

const OUTER_TOP_PERCHES: readonly number[] = [4.5, 9.5, 90.5, 95.5];
const BRANCH_PERCH_Y = 26;
const GROUND_GRAVITY = 280; // px/s^2 for realistic hop landings

// ── Strictly Top-Bar Sky Birds (outer sky band, completely click-through, never cover reading cards) ──
const TOP_SKY_BIRDS: readonly TopBirdSpec[] = [
  { id: 'sky-bluebird', species: 'bird_blue', baseSpeed: 3.1, baseY: 10, waveAmp: 3.0 },
  { id: 'sky-sparrow', species: 'bird_sparrow', baseSpeed: 2.5, baseY: 22, waveAmp: 2.6 },
  { id: 'sky-goldfinch', species: 'bird_goldfinch', baseSpeed: 2.8, baseY: 15, waveAmp: 2.8 },
];

// ── Cozy Ground Pets Anchored Along Top Rim of Permanent Bottom Bar ──
const BOTTOM_GROUND_PETS: readonly GroundPetSpec[] = [
  {
    id: 'pet-dog-golden',
    species: 'dog_golden',
    group: 'dog',
    nameHe: 'גולדי · גור גולדן',
    defaultBehavior: 'walk',
    anchorX: 14,
    baseSpeed: 1.9,
  },
  {
    id: 'pet-dog-sleep',
    species: 'dog_sleeping_pup',
    group: 'dog',
    nameHe: 'חלומי · גור ישנוני',
    defaultBehavior: 'sleep',
    anchorX: 28,
    baseSpeed: 0,
    mostlyStationary: true,
  },
  {
    id: 'pet-dog-corgi',
    species: 'dog_corgi',
    group: 'dog',
    nameHe: 'ביסקוויט · קורגי ננסי',
    defaultBehavior: 'walk',
    anchorX: 74,
    baseSpeed: 1.7,
  },
  {
    id: 'pet-cat-tabby',
    species: 'cat_tabby',
    group: 'cat',
    nameHe: 'ג׳ינג׳י · חתול מטייל',
    defaultBehavior: 'walk',
    anchorX: 54,
    baseSpeed: 1.35,
  },
  {
    id: 'pet-cat-calico',
    species: 'cat_calico',
    group: 'cat',
    nameHe: 'לולה · חתולת טריקולור',
    defaultBehavior: 'sit_blink',
    anchorX: 41,
    baseSpeed: 0,
    mostlyStationary: true,
  },
  {
    id: 'pet-cat-tuxedo-sleep',
    species: 'cat_tuxedo',
    group: 'cat',
    nameHe: 'טוקסי · חתול נמנם',
    defaultBehavior: 'sleep',
    anchorX: 86,
    baseSpeed: 0,
    mostlyStationary: true,
  },
  {
    id: 'pet-bunny-white',
    species: 'bunny_white',
    group: 'bunny',
    nameHe: 'שלג · ארנבון לבן',
    defaultBehavior: 'wiggle',
    anchorX: 63,
    baseSpeed: 1.8,
  },
  {
    id: 'pet-bunny-caramel',
    species: 'bunny_caramel',
    group: 'bunny',
    nameHe: 'קינמון · ארנבון קרמל',
    defaultBehavior: 'sleep',
    anchorX: 9,
    baseSpeed: 1.5,
  },
];

function createInitialBirds(): Record<string, TopBirdRuntime> {
  const now = performance.now();
  const map: Record<string, TopBirdRuntime> = {};
  TOP_SKY_BIRDS.forEach((b, idx) => {
    const startPerched = idx === 1;
    const perchX = OUTER_TOP_PERCHES[idx % OUTER_TOP_PERCHES.length];
    map[b.id] = {
      xPct: startPerched ? perchX : 12 + idx * 32,
      dir: idx % 2 === 0 ? 1 : -1,
      yPx: startPerched ? BRANCH_PERCH_Y : b.baseY,
      vy: 0,
      phase: idx * 2.1,
      flightState: startPerched ? 'perch' : idx === 2 ? 'glide' : 'flap',
      gliding: idx === 2,
      perched: startPerched,
      perchX: startPerched ? perchX : null,
      targetY: b.baseY,
      stateEndsAt: now + 3500 + idx * 1800,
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
      stateEndsAt: now + 3500 + idx * 1200,
      phase: idx * 1.4,
      hopY: 0,
      vy: 0,
    };
  });
  return map;
}

function FloatingZzz({ phase, offsetX = 16, offsetY = 3 }: { phase: number; offsetX?: number; offsetY?: number }) {
  const t1 = (phase * 0.24) % 1;
  const t2 = (phase * 0.24 + 0.5) % 1;
  const y1 = offsetY - t1 * 8;
  const x1 = offsetX + Math.sin(t1 * Math.PI * 2) * 1.4;
  const o1 = Math.sin(t1 * Math.PI) * 0.85;

  const y2 = offsetY - 1.5 - t2 * 9;
  const x2 = offsetX + 2.4 + Math.cos(t2 * Math.PI * 2) * 1.4;
  const o2 = Math.sin(t2 * Math.PI) * 0.72;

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
  const wingFlap = perched ? -3.2 : gliding ? -1.1 : Math.sin(phase * 1.65) * 5.8;
  const farWing = perched ? -2.6 : gliding ? -0.7 : Math.sin(phase * 1.65 + 0.35) * 4.9;
  const headBob = perched ? Math.sin(phase * 0.9) * 0.55 : 0;

  const palette =
    species === 'bird_blue'
      ? { body: '#0EA5E9', belly: '#E0F2FE', wing: '#0369A1', far: '#0284C7', head: '#38BDF8', accent: '#7DD3FC' }
      : species === 'bird_goldfinch'
        ? { body: '#EAB308', belly: '#FEF9C3', wing: '#854D0E', far: '#A16207', head: '#FACC15', accent: '#FEF08A' }
        : { body: '#B45309', belly: '#FEF3C7', wing: '#78350F', far: '#92400E', head: '#92400E', accent: '#FDE68A' };

  return (
    <svg width="22" height="18" viewBox="0 0 28 24" fill="none" aria-hidden="true">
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
  const legA = isWalking ? Math.sin(phase) * 2 : 0;
  const legB = isWalking ? Math.sin(phase + Math.PI) * 2 : 0;
  const tailWag = Math.sin(phase * 1.4) * (behavior === 'happy' ? 3 : 1.5);
  const headBob = isWalking ? Math.abs(Math.sin(phase)) * 0.75 : 0;
  const breathScale = isSleeping ? 1 + Math.sin(phase * 0.9) * 0.045 : 1;
  // Periodic soft blink for sitting cat (~0.25s blink every ~4s)
  const isBlinking = behavior === 'sit_blink' && Math.sin(phase * 0.8) > 0.93;
  // Nose & ear wiggle for bunnies
  const noseWiggle = behavior === 'wiggle' ? Math.sin(phase * 6.5) * 0.55 : 0;
  const earTwitch = behavior === 'wiggle' ? Math.sin(phase * 3.8) * 3.2 : 0;

  // ── Curled-Up Sleeping Puppy (with breathing + floating Zzz) ──
  if (species === 'dog_sleeping_pup' || (species === 'dog_corgi' && isSleeping)) {
    const furMain = species === 'dog_corgi' ? '#EA580C' : '#D97706';
    const furLight = species === 'dog_corgi' ? '#FFFBEB' : '#FCD34D';
    const earColor = species === 'dog_corgi' ? '#9A3412' : '#92400E';
    return (
      <svg width="28" height="24" viewBox="0 0 28 24" fill="none" aria-hidden="true">
        <FloatingZzz phase={phase} offsetX={18} offsetY={8} />
        <g transform={`translate(14, 18.5) scale(${breathScale.toFixed(3)}, ${(2 - breathScale).toFixed(3)}) translate(-14, -18.5)`}>
          {/* Soft shadow cushion */}
          <ellipse cx="13.5" cy="20.6" rx="9.2" ry="1.5" fill="#0F172A" opacity="0.14" />
          {/* Curled-up warm dog body */}
          <ellipse cx="13" cy="17.3" rx="7.6" ry="3.7" fill={furMain} />
          <ellipse cx="12.5" cy="18.3" rx="5" ry="2" fill={furLight} opacity="0.7" />
          {/* Tail tucked smoothly around paws */}
          <path d="M5.8 18.4 Q8 20.6 12.2 19.8" stroke={earColor} strokeWidth="2.1" strokeLinecap="round" />
          {/* Resting head on front paws */}
          <circle cx="18.2" cy="17.2" r="3.2" fill={furMain} />
          <ellipse cx="20.8" cy="18.1" rx="1.6" ry="1.1" fill={furLight} />
          {/* Droopy sleeping ear */}
          <ellipse cx="16.5" cy="17.9" rx="1.3" ry="2.2" fill={earColor} />
          {/* Closed peaceful sleeping eye */}
          <path d="M18.4 16.9 Q19.3 17.6 20.2 16.9" stroke="#1C1917" strokeWidth="0.8" strokeLinecap="round" />
          <circle cx="22.1" cy="18" r="0.65" fill="#1C1917" />
          {/* Tucked little paw */}
          <ellipse cx="19.6" cy="19.7" rx="1.5" ry="0.9" fill={furLight} />
        </g>
      </svg>
    );
  }

  // ── Gently Walking Golden Puppy ──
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

  // ── Walking Corgi ──
  if (species === 'dog_corgi') {
    return (
      <svg width="26" height="20" viewBox="0 0 28 21" fill="none" aria-hidden="true">
        <circle cx={5.5} cy={12 + tailWag * 0.2} r="1.6" fill="#FFFBEB" />
        <rect x="6.5" y="10.8" width="12.4" height="5.6" rx="2.8" fill="#EA580C" />
        <rect x="8.5" y="13.8" width="8.8" height="2.4" rx="1.2" fill="#FFFBEB" />
        <line x1="8.5" y1="16" x2={8.5 + legA * 0.75} y2="19.5" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="11" y1="16" x2={11 + legB * 0.75} y2="19.5" stroke="#FED7AA" strokeWidth="1.7" strokeLinecap="round" />
        <line x1="15.5" y1="16" x2={15.5 + legB * 0.75} y2="19.5" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
        <line x1="17.6" y1="16" x2={17.6 + legA * 0.75} y2="19.5" stroke="#FED7AA" strokeWidth="1.7" strokeLinecap="round" />
        <g transform={`translate(0, ${-headBob})`}>
          <path d="M17.5 8.5 L16.2 4 L19.6 7.4 Z" fill="#C2410C" />
          <path d="M20.3 7.8 L22.2 4 L22.5 8.5 Z" fill="#EA580C" />
          <circle cx="20.4" cy="9.6" r="3.3" fill="#F97316" />
          <ellipse cx="22.8" cy="10.4" rx="1.9" ry="1.4" fill="#FFFBEB" />
          <circle cx="21.4" cy="9" r="0.6" fill="#1C1917" />
          <circle cx="24.1" cy="10.1" r="0.6" fill="#1C1917" />
        </g>
      </svg>
    );
  }

  // ── Slow-Walking Tabby Cat ──
  if (species === 'cat_tabby') {
    return (
      <svg width="24" height="20" viewBox="0 0 26 22" fill="none" aria-hidden="true">
        <path
          d={`M6.5 13 C3.2 12 2.8 ${6.8 + tailWag * 0.25} ${5.5 + tailWag * 0.3} 5.4`}
          stroke="#D97706"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <ellipse cx="12.5" cy="14" rx="5.7" ry="3.2" fill="#F97316" />
        <path d="M10.5 11.2 L10.2 13.4 M12.8 11 L12.5 13.5 M15 11.3 L14.7 13.3" stroke="#9A3412" strokeWidth="1.05" strokeLinecap="round" />
        <line x1="9" y1="16.5" x2={8.8 + legA * 0.85} y2="20.5" stroke="#EA580C" strokeWidth="1.45" strokeLinecap="round" />
        <line x1="11" y1="16.7" x2={11 + legB * 0.85} y2="20.5" stroke="#C2410C" strokeWidth="1.45" strokeLinecap="round" />
        <line x1="14.8" y1="16.7" x2={14.8 + legB * 0.85} y2="20.5" stroke="#EA580C" strokeWidth="1.45" strokeLinecap="round" />
        <line x1="16.7" y1="16.5" x2={16.9 + legA * 0.85} y2="20.5" stroke="#C2410C" strokeWidth="1.45" strokeLinecap="round" />
        <g transform={`translate(0, ${-headBob * 0.65})`}>
          <path d="M16.8 8.3 L16 4.8 L18.8 7.5 Z" fill="#EA580C" />
          <path d="M19.8 7.7 L21.7 4.8 L21.6 8.5 Z" fill="#F97316" />
          <circle cx="19.2" cy="9.8" r="3" fill="#FB923C" />
          <circle cx="20.4" cy="9.4" r="0.6" fill="#064E3B" />
          <circle cx="21.8" cy="10.4" r="0.5" fill="#F43F5E" />
        </g>
      </svg>
    );
  }

  // ── Sitting & Blinking Calico Cat ──
  if (species === 'cat_calico') {
    const tailSweep = Math.sin(phase * 1.1) * 1.4;
    return (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <ellipse cx="12" cy="21.4" rx="6.5" ry="1.2" fill="#0F172A" opacity="0.14" />
        {/* Curled tail around sitting feet */}
        <path
          d={`M6.8 19.6 C3.2 19.2 3 ${15.2 + tailSweep * 0.4} ${5.2 + tailSweep * 0.35} 14`}
          stroke="#1E293B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Upright sitting calico body */}
        <ellipse cx="12" cy="16.4" rx="4.7" ry="4.9" fill="#FFFBEB" />
        {/* Calico orange & dark patches */}
        <path d="M8.5 14.2 Q11.2 13 11.6 16.2 Q9.4 17.5 8 15.6 Z" fill="#F97316" />
        <path d="M14 15.5 Q16.3 15.8 15.8 18.8 Q13.8 18.8 13.5 17 Z" fill="#334155" />
        {/* Little front paws */}
        <ellipse cx="10.6" cy="20.6" rx="1.2" ry="0.85" fill="#FFFBEB" />
        <ellipse cx="13.4" cy="20.6" rx="1.2" ry="0.85" fill="#FFFBEB" />
        {/* Head + Ears */}
        <path d="M8.8 9.2 L8 5.4 L11.1 7.8 Z" fill="#F97316" />
        <path d="M13 7.8 L15.8 5.4 L15.3 9.2 Z" fill="#334155" />
        <circle cx="12" cy="10.2" r="3.4" fill="#FFFBEB" />
        <path d="M9.4 8.2 Q11.4 7.4 11.6 9.5 Q9.8 10.2 9.1 9.1 Z" fill="#F97316" opacity="0.9" />
        {/* Blinking Eyes */}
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

  // ── Curled-Up Sleeping Tuxedo Cat (with slow breathing + Zzz) ──
  if (species === 'cat_tuxedo') {
    return (
      <svg width="26" height="23" viewBox="0 0 26 23" fill="none" aria-hidden="true">
        <FloatingZzz phase={phase + 1.8} offsetX={16} offsetY={8} />
        <g transform={`translate(13, 18) scale(${breathScale.toFixed(3)}, ${(2 - breathScale).toFixed(3)}) translate(-13, -18)`}>
          <ellipse cx="13" cy="20.4" rx="8.2" ry="1.3" fill="#0F172A" opacity="0.16" />
          {/* Curled-up dark tuxedo ball */}
          <ellipse cx="12.5" cy="17.2" rx="6.8" ry="3.4" fill="#0F172A" />
          <ellipse cx="14.5" cy="18.2" rx="2.5" ry="1.4" fill="#F8FAFC" />
          {/* Tail wrapped gently across front */}
          <path d="M6.2 18 Q9.5 20.4 14.5 19.6" stroke="#1E293B" strokeWidth="1.9" strokeLinecap="round" />
          {/* Tucked Cat Head & Pointy Ears */}
          <path d="M15.4 14.2 L14.9 11.4 L17.3 13.4 Z" fill="#0F172A" />
          <path d="M17.8 13.4 L19.8 11.5 L19.6 14.4 Z" fill="#1E293B" />
          <circle cx="17.4" cy="16.2" r="2.9" fill="#0F172A" />
          <ellipse cx="18.6" cy="17.1" rx="1.2" ry="0.85" fill="#F8FAFC" />
          {/* Peaceful closed sleeping eye */}
          <path d="M17.2 15.9 Q18 16.5 18.8 15.9" stroke="#FACC15" strokeWidth="0.75" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  // ── Cute Small Bunnies (White & Caramel): Hopping, Nose-Wiggling, or Napping ──
  const isCaramel = species === 'bunny_caramel';
  const bodyColor = isCaramel ? '#D6A46D' : '#F8FAFC';
  const shadowColor = isCaramel ? '#B6814B' : '#E2E8F0';
  const earInner = isCaramel ? '#FDE2C8' : '#FDA4AF';

  if (isSleeping) {
    return (
      <svg width="24" height="22" viewBox="0 0 26 22" fill="none" aria-hidden="true">
        <FloatingZzz phase={phase + 0.9} offsetX={15} offsetY={8} />
        <g transform={`translate(13, 17.5) scale(${breathScale.toFixed(3)}, ${(2 - breathScale).toFixed(3)}) translate(-13, -17.5)`}>
          <ellipse cx="12.5" cy="19.8" rx="7.2" ry="1.2" fill="#0F172A" opacity="0.13" />
          {/* Cotton tail */}
          <circle cx="6.2" cy="17.5" r="1.9" fill="#FFFFFF" stroke={shadowColor} strokeWidth="0.5" />
          {/* Loafed resting bunny body */}
          <ellipse cx="12.4" cy="16.8" rx="5.8" ry="3.4" fill={bodyColor} stroke={shadowColor} strokeWidth="0.6" />
          {/* Relaxed folded-back long ears */}
          <ellipse cx="13.4" cy="13.8" rx="3.4" ry="1.15" transform="rotate(-14 13.4 13.8)" fill={bodyColor} stroke={shadowColor} strokeWidth="0.5" />
          <ellipse cx="13.6" cy="13.9" rx="2.2" ry="0.55" transform="rotate(-14 13.6 13.9)" fill={earInner} />
          {/* Head */}
          <circle cx="17.8" cy="16.2" r="2.7" fill={bodyColor} stroke={shadowColor} strokeWidth="0.5" />
          {/* Closed napping eye */}
          <path d="M17.8 15.9 Q18.5 16.5 19.2 15.9" stroke="#334155" strokeWidth="0.7" strokeLinecap="round" />
          <circle cx="20.4" cy="16.5" r="0.55" fill="#FB7185" />
        </g>
      </svg>
    );
  }

  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <ellipse cx="12" cy="21.4" rx="5.5" ry="1.1" fill="#0F172A" opacity="0.13" />
      {/* Fluffy cotton tail */}
      <circle cx="6.6" cy="17.2" r="1.9" fill="#FFFFFF" stroke={shadowColor} strokeWidth="0.5" />
      {/* Plump bunny body */}
      <ellipse cx="11.6" cy="16.8" rx="4.7" ry="3.6" fill={bodyColor} stroke={shadowColor} strokeWidth="0.6" />
      {/* Cute hopping back foot */}
      <ellipse cx={10.2 + (behavior === 'hop' ? -1.1 : 0)} cy="20.2" rx="2.4" ry="1" fill={bodyColor} stroke={shadowColor} strokeWidth="0.5" />
      <ellipse cx={15.2 + (behavior === 'hop' ? 0.8 : 0)} cy="20.1" rx="1.4" ry="0.9" fill={bodyColor} stroke={shadowColor} strokeWidth="0.5" />
      {/* Tall Perky Ears (with gentle twitch when nose-wiggling) */}
      <g transform={`rotate(${earTwitch.toFixed(1)} 14.5 12)`}>
        <ellipse cx="14.2" cy="7.5" rx="1.25" ry="4.1" transform="rotate(-10 14.2 7.5)" fill={bodyColor} stroke={shadowColor} strokeWidth="0.55" />
        <ellipse cx="14.2" cy="7.7" rx="0.6" ry="2.7" transform="rotate(-10 14.2 7.7)" fill={earInner} />
      </g>
      <g transform={`rotate(${(-earTwitch * 0.7).toFixed(1)} 16.4 12)`}>
        <ellipse cx="16.6" cy="7.6" rx="1.25" ry="4" transform="rotate(8 16.6 7.6)" fill={bodyColor} stroke={shadowColor} strokeWidth="0.55" />
        <ellipse cx="16.6" cy="7.8" rx="0.6" ry="2.6" transform="rotate(8 16.6 7.8)" fill={earInner} />
      </g>
      {/* Head + Wiggling Pink Nose */}
      <circle cx="16.2" cy="13.4" r="3" fill={bodyColor} stroke={shadowColor} strokeWidth="0.55" />
      <circle cx="17.2" cy="12.8" r="0.65" fill="#1E293B" />
      <circle cx={19.2 + noseWiggle} cy={13.7 + noseWiggle * 0.3} r="0.65" fill="#FB7185" />
    </svg>
  );
}

/**
 * Cozy ambient wildlife overlay:
 * 1. Top Bar Sky Zone (`top: 0`, `height: 56px`): ONLY gentle horizontal flying birds, strictly out of reading cards.
 * 2. Bottom Bar Ground Rim: Mix of strolling & sleeping dogs (with Zzz), walking/blinking/sleeping cats,
 *    and hopping/nose-wiggling/napping bunnies. Strictly `pointer-events-none` so content & buttons are never blocked.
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
  const [birds, setBirds] = useState<Record<string, TopBirdRuntime>>(() => createInitialBirds());
  const [pets, setPets] = useState<Record<string, GroundPetRuntime>>(() => createInitialPets());
  const [reducedMotion, setReducedMotion] = useState(false);

  const birdsRef = useRef<Record<string, TopBirdRuntime>>(birds);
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

  // Gentle happy hop on bottom pets when user sends a treat
  useEffect(() => {
    if (!feedSignal || !visible) return;
    const activePets = BOTTOM_GROUND_PETS.filter((p) => !p.mostlyStationary);
    const chosen = activePets[feedSignal % activePets.length];
    if (!chosen) return;
    const runtime = petsRef.current[chosen.id];
    if (runtime) {
      runtime.behavior = chosen.group === 'bunny' ? 'hop' : 'happy';
      runtime.vy = Math.max(runtime.vy, 72);
      runtime.stateEndsAt = performance.now() + 2400;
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

      // 1) Update Top-Bar Sky Birds (curved flap/glide paths + brief outer-edge perching)
      const birdState = birdsRef.current;
      for (const spec of TOP_SKY_BIRDS) {
        const b = birdState[spec.id];
        if (!b) continue;

        if (now >= b.stateEndsAt) {
          if (b.flightState === 'perch') {
            // Take off gently along a curved upward arc
            b.flightState = Math.random() < 0.45 ? 'glide' : 'flap';
            b.perched = false;
            b.gliding = b.flightState === 'glide';
            b.perchX = null;
            b.targetY = spec.baseY;
            b.vy = -18;
            b.dir = b.xPct > 50 ? -1 : 1;
            b.stateEndsAt = now + (calmShelter ? 2200 : 3400) + Math.random() * 2800;
          } else {
            const perchChance = calmShelter ? 0.68 : 0.34;
            const r = Math.random();
            if (r < perchChance) {
              // Select nearest outer-edge perch (stays completely away from central UI)
              const nearest = OUTER_TOP_PERCHES.reduce((best, px) =>
                Math.abs(px - b.xPct) < Math.abs(best - b.xPct) ? px : best,
              );
              b.perchX = nearest;
              b.targetY = BRANCH_PERCH_Y;
              b.dir = nearest >= b.xPct ? 1 : -1;
              b.flightState = 'glide';
              b.gliding = true;
              b.perched = false;
              b.stateEndsAt = now + 5000;
            } else {
              b.flightState = Math.random() < 0.48 ? 'glide' : 'flap';
              b.gliding = b.flightState === 'glide';
              b.perched = false;
              b.perchX = null;
              b.targetY = Math.max(6, Math.min(28, spec.baseY + (Math.random() - 0.5) * 9));
              b.stateEndsAt = now + 3200 + Math.random() * 3800;
            }
          }
        }

        if (b.flightState === 'perch') {
          b.yPx += (BRANCH_PERCH_Y - b.yPx) * Math.min(1, dt * 6);
          b.vy = 0;
          b.tiltDeg += (0 - b.tiltDeg) * Math.min(1, dt * 7);
          b.phase += dt * 1.9;
          continue;
        }

        const speedMult = (b.gliding ? 1.08 : 0.96) * (calmShelter ? 0.65 : 1);
        b.xPct += b.dir * spec.baseSpeed * speedMult * dt;
        if (b.xPct <= 3) {
          b.xPct = 3;
          b.dir = 1;
        } else if (b.xPct >= 97) {
          b.xPct = 97;
          b.dir = -1;
        }

        // Check if bird arrived at its target outer-edge branch perch
        if (b.perchX !== null && Math.abs(b.xPct - b.perchX) <= 1.2) {
          b.xPct = b.perchX;
          b.yPx = BRANCH_PERCH_Y;
          b.vy = 0;
          b.flightState = 'perch';
          b.perched = true;
          b.gliding = false;
          b.tiltDeg = 0;
          b.stateEndsAt = now + (calmShelter ? 6200 : 2800) + Math.random() * (calmShelter ? 5200 : 2800);
          continue;
        }

        b.phase += dt * (b.gliding ? 2.4 : 8.2);
        const arcWave = Math.sin(b.phase * 0.42) * spec.waveAmp;
        const desiredY = Math.max(4, Math.min(34, b.targetY + arcWave));
        b.vy += (desiredY - b.yPx) * 8 * dt;
        b.vy *= Math.max(0.75, 1 - 4.2 * dt);
        const prevY = b.yPx;
        b.yPx = Math.max(4, Math.min(34, b.yPx + b.vy * dt));
        const dy = b.yPx - prevY;
        b.tiltDeg = Math.max(-7, Math.min(7, dy * 14));
      }

      // 2) Update Bottom-Bar Ground Pets (horizontal walk along bottom rim + gravity hops + weather shelter)
      const petState = petsRef.current;
      for (const spec of BOTTOM_GROUND_PETS) {
        const p = petState[spec.id];
        if (!p) continue;

        if (spec.mostlyStationary) {
          p.phase += dt * (p.behavior === 'sleep' ? 1.5 : 2.0);
          p.hopY = 0;
          p.vy = 0;
          continue;
        }

        if (now >= p.stateEndsAt) {
          const r = Math.random();
          if (calmShelter) {
            if (r < 0.62) {
              p.behavior = 'sleep';
              p.stateEndsAt = now + 6400 + Math.random() * 5200;
            } else if (r < 0.85) {
              p.behavior = 'pause';
              p.stateEndsAt = now + 3200 + Math.random() * 3200;
            } else {
              p.behavior = 'walk';
              if (Math.random() < 0.35) p.dir = p.dir === 1 ? -1 : 1;
              p.stateEndsAt = now + 2600 + Math.random() * 2400;
            }
          } else if (spec.group === 'bunny') {
            if (r < 0.38) {
              p.behavior = 'hop';
              if (Math.random() < 0.4) p.dir = p.dir === 1 ? -1 : 1;
              p.stateEndsAt = now + 2400 + Math.random() * 2400;
            } else if (r < 0.72) {
              p.behavior = 'wiggle';
              p.stateEndsAt = now + 2800 + Math.random() * 3200;
            } else {
              p.behavior = 'sleep';
              p.stateEndsAt = now + 4800 + Math.random() * 4500;
            }
          } else if (spec.species === 'dog_corgi') {
            if (r < 0.38) {
              p.behavior = 'sleep';
              p.stateEndsAt = now + 5200 + Math.random() * 4800;
            } else if (r < 0.62) {
              p.behavior = 'pause';
              p.stateEndsAt = now + 2200 + Math.random() * 2600;
            } else {
              p.behavior = 'walk';
              if (Math.random() < 0.35) p.dir = p.dir === 1 ? -1 : 1;
              p.stateEndsAt = now + 3800 + Math.random() * 4800;
            }
          } else {
            if (r < 0.34) {
              p.behavior = 'pause';
              p.stateEndsAt = now + 2400 + Math.random() * 3400;
            } else {
              p.behavior = 'walk';
              if (Math.random() < 0.35) p.dir = p.dir === 1 ? -1 : 1;
              p.stateEndsAt = now + 3800 + Math.random() * 5800;
            }
          }
        }

        // Apply simple vertical gravity physics so hops always land cleanly on the bottom rim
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
          if (p.xPct <= 4) {
            p.xPct = 4;
            p.dir = 1;
          } else if (p.xPct >= 95) {
            p.xPct = 95;
            p.dir = -1;
          }
          p.phase += dt * (calmShelter ? 5.2 : 7.6);
        } else if (p.behavior === 'hop') {
          if (p.hopY === 0 && Math.random() < dt * 2.1) {
            p.vy = 62 + Math.random() * 22;
          }
          if (p.hopY > 0.2) {
            p.xPct += p.dir * spec.baseSpeed * 1.25 * dt;
          }
          if (p.xPct <= 5) {
            p.xPct = 5;
            p.dir = 1;
          } else if (p.xPct >= 94) {
            p.xPct = 94;
            p.dir = -1;
          }
          p.phase += dt * 5.8;
        } else if (p.behavior === 'happy') {
          if (p.hopY === 0) p.vy = 78;
          p.phase += dt * 11;
        } else if (p.behavior === 'wiggle') {
          p.phase += dt * 3.1;
        } else {
          p.phase += dt * 1.7;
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
      {/* ── 1. TOP BAR SKY ZONE: Outer Corner Twigs + Curved Flight & Perching Birds (100% click-through) ── */}
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[48px] z-40 pointer-events-none select-none overflow-hidden"
      >
        <svg
          className="hidden md:block absolute left-0 bottom-0 w-[135px] h-[28px] opacity-55 dark:opacity-70"
          viewBox="0 0 135 28"
          fill="none"
        >
          <path d="M-4 22 Q40 20 88 15 Q112 13 128 14" stroke="#166534" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="44" cy="17" rx="7" ry="2.6" transform="rotate(-12 44 17)" fill="#15803d" opacity="0.6" />
          <ellipse cx="94" cy="13" rx="6" ry="2.2" transform="rotate(10 94 13)" fill="#16a34a" opacity="0.55" />
        </svg>
        <svg
          className="hidden md:block absolute right-0 bottom-0 w-[135px] h-[28px] -scale-x-100 opacity-55 dark:opacity-70"
          viewBox="0 0 135 28"
          fill="none"
        >
          <path d="M-4 22 Q40 20 88 15 Q112 13 128 14" stroke="#166534" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="44" cy="17" rx="7" ry="2.6" transform="rotate(-12 44 17)" fill="#15803d" opacity="0.6" />
          <ellipse cx="94" cy="13" rx="6" ry="2.2" transform="rotate(10 94 13)" fill="#16a34a" opacity="0.55" />
        </svg>
        {TOP_SKY_BIRDS.map((spec) => {
          const b = birds[spec.id];
          if (!b) return null;
          return (
            <div
              key={spec.id}
              style={{
                left: `${b.xPct.toFixed(2)}%`,
                top: `${b.yPx.toFixed(1)}px`,
                transform: `translateX(-50%) scaleX(${b.dir}) rotate(${b.tiltDeg.toFixed(1)}deg)`,
              }}
              className="absolute opacity-85 dark:opacity-95 drop-shadow-[0_1px_2px_rgba(15,23,42,0.2)]"
            >
              <TopSkyBirdSvg
                species={spec.species}
                phase={b.phase}
                gliding={b.gliding}
                perched={b.perched}
              />
            </div>
          );
        })}
      </div>

      {/* ── 2. BOTTOM BAR GROUND RIM: Cozy Dogs, Cats, & Bunnies Perched on Rim (100% click-through) ── */}
      <div
        aria-hidden="true"
        className="fixed bottom-[64px] md:bottom-[37px] inset-x-0 h-[32px] z-[25] pointer-events-none select-none overflow-visible"
      >
        {BOTTOM_GROUND_PETS.map((spec, idx) => {
          const p = pets[spec.id];
          if (!p) return null;
          const hideOnSmallMobile = idx === 2 || idx === 4 || idx === 7;
          return (
            <div
              key={spec.id}
              style={{
                left: `${p.xPct.toFixed(2)}%`,
                transform: `translate(-50%, ${-p.hopY.toFixed(1)}px) scaleX(${p.behavior === 'sleep' || p.behavior === 'sit_blink' ? 1 : p.dir})`,
              }}
              className={`absolute bottom-0 opacity-85 dark:opacity-92 drop-shadow-[0_1px_2px_rgba(15,23,42,0.14)] ${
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
