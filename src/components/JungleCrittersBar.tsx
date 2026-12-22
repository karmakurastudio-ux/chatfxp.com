import { useEffect, useRef, useState } from 'react';

type WalkingPetSpecies = 'dog_golden' | 'dog_corgi' | 'cat_tabby' | 'cat_tuxedo' | 'bird_blue' | 'bird_sparrow';
type WalkingPetBehavior = 'walk' | 'pause' | 'happy' | 'hop';

interface WalkingPetSpec {
  id: string;
  species: WalkingPetSpecies;
  group: 'dog' | 'cat' | 'bird';
  nameHe: string;
  factHe: string;
  soundHe: string;
  baseSpeed: number; // % of viewport width per second
}

interface WalkingPetRuntime {
  xPct: number;
  dir: 1 | -1;
  behavior: WalkingPetBehavior;
  stateEndsAt: number;
  phase: number;
  hopY: number;
}

const WALKING_PETS: readonly WalkingPetSpec[] = [
  {
    id: 'pet-golden',
    species: 'dog_golden',
    group: 'dog',
    nameHe: 'גולדי · גור גולדן',
    factHe: 'האו! מטייל לאורך הסרגל ומכשכש בזנב לכל גולש 🐶',
    soundHe: 'האו האו! 🐾',
    baseSpeed: 2.6,
  },
  {
    id: 'pet-corgi',
    species: 'dog_corgi',
    group: 'dog',
    nameHe: 'ביסקוויט · קורגי ננסי',
    factHe: 'רגליים קצרות, לב ענק — תמיד בודק מה חדש בפורומים 🐕',
    soundHe: 'וואף! 🦴',
    baseSpeed: 2.3,
  },
  {
    id: 'pet-tabby',
    species: 'cat_tabby',
    group: 'cat',
    nameHe: 'ג׳ינג׳י · חתול רחוב תל אביבי',
    factHe: 'מיאו! אוהב לעצור, להתמתח ולשמור על הפיד 🐱',
    soundHe: 'מיאו~ ✨',
    baseSpeed: 1.9,
  },
  {
    id: 'pet-tuxedo',
    species: 'cat_tuxedo',
    group: 'cat',
    nameHe: 'טוקסי · חתול טוקסידו',
    factHe: 'מטייל בשקט אלגנטי וצופה בכל הדיונים החמים 🐈‍⬛',
    soundHe: 'פוררר~ 💛',
    baseSpeed: 2.1,
  },
  {
    id: 'pet-bluebird',
    species: 'bird_blue',
    group: 'bird',
    nameHe: 'צופית · ציפור שיר כחולה',
    factHe: 'מדלגת ומרפרפת בכנפיים מקצה לקצה ומביאה חדשות 🐦',
    soundHe: 'ציוץ ציוץ! 🎵',
    baseSpeed: 3.3,
  },
  {
    id: 'pet-sparrow',
    species: 'bird_sparrow',
    group: 'bird',
    nameHe: 'דרור · ציפור זעירה',
    factHe: 'קופצנית במיוחד ואוהבת פירורים ליד החדשות 🐤',
    soundHe: 'צ׳ירפ! 🌿',
    baseSpeed: 3.0,
  },
];

function createInitialRuntime(): Record<string, WalkingPetRuntime> {
  const now = performance.now();
  const initial: Record<string, WalkingPetRuntime> = {};
  WALKING_PETS.forEach((pet, idx) => {
    const spread = 8 + ((idx * 16 + Math.random() * 7) % 82);
    initial[pet.id] = {
      xPct: spread,
      dir: idx % 2 === 0 ? 1 : -1,
      behavior: idx % 3 === 0 ? 'pause' : 'walk',
      stateEndsAt: now + 2200 + Math.random() * 4800,
      phase: Math.random() * Math.PI * 2,
      hopY: 0,
    };
  });
  return initial;
}

function MiniaturePetSvg({
  species,
  stride,
  behavior,
}: {
  species: WalkingPetSpecies;
  stride: number;
  behavior: WalkingPetBehavior;
}) {
  const isMoving = behavior === 'walk' || behavior === 'hop' || behavior === 'happy';
  const legA = isMoving ? Math.sin(stride) * 2.2 : 0;
  const legB = isMoving ? Math.sin(stride + Math.PI) * 2.2 : 0;
  const tailWag = Math.sin(stride * 1.4) * (behavior === 'happy' ? 3.2 : 1.8);
  const wingFlap = isMoving ? Math.sin(stride * 2.1) * 3.5 : Math.sin(stride * 0.4) * 0.8;
  const headBob = isMoving ? Math.abs(Math.sin(stride)) * 0.9 : 0;

  if (species === 'dog_golden') {
    return (
      <svg width="28" height="22" viewBox="0 0 28 22" fill="none" aria-hidden="true">
        {/* Wagging Golden Tail */}
        <path
          d={`M6 12 Q${2.5 + tailWag * 0.4} ${7.5 - Math.abs(tailWag) * 0.3} ${4.5 + tailWag * 0.6} 5.5`}
          stroke="#D97706"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        {/* Body */}
        <ellipse cx="13" cy="13.5" rx="6.5" ry="3.6" fill="#F59E0B" />
        <ellipse cx="13" cy="14.5" rx="4.5" ry="2" fill="#FCD34D" opacity="0.65" />
        {/* Legs */}
        <line x1={9 + legA * 0.45} y1="16" x2={8.5 + legA} y2="20.5" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={11 + legB * 0.45} y1="16.2" x2={11 + legB} y2="20.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={15.5 + legB * 0.45} y1="16.2" x2={15.5 + legB} y2="20.5" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={17.5 + legA * 0.45} y1="16" x2={18 + legA} y2="20.5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
        {/* Head & Floppy Ear */}
        <g transform={`translate(0, ${-headBob})`}>
          <circle cx="20" cy="9.5" r="3.6" fill="#F59E0B" />
          <ellipse cx="23.2" cy="10.2" rx="1.9" ry="1.4" fill="#FDE68A" />
          <ellipse cx="18.2" cy="10.2" rx="1.4" ry="2.4" fill="#B45309" />
          <circle cx="21.4" cy="8.9" r="0.65" fill="#1C1917" />
          <circle cx="24.5" cy="9.9" r="0.7" fill="#1C1917" />
          {/* Tiny red collar */}
          <path d="M17.3 12.2 Q19.5 13.4 21.2 12.2" stroke="#EF4444" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  if (species === 'dog_corgi') {
    return (
      <svg width="28" height="21" viewBox="0 0 28 21" fill="none" aria-hidden="true">
        {/* Fluffy Corgi nub tail */}
        <circle cx={5.5} cy={12 + tailWag * 0.25} r="1.7" fill="#FFFBEB" />
        {/* Long low Corgi body */}
        <rect x="6.5" y="10.8" width="12.5" height="5.8" rx="2.9" fill="#EA580C" />
        <rect x="8.5" y="13.8" width="9" height="2.6" rx="1.3" fill="#FFFBEB" />
        {/* Short cute legs */}
        <line x1={8.5} y1="16" x2={8.5 + legA * 0.8} y2="19.6" stroke="#FFFBEB" strokeWidth="1.9" strokeLinecap="round" />
        <line x1={11} y1="16" x2={11 + legB * 0.8} y2="19.6" stroke="#FED7AA" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={15.5} y1="16" x2={15.5 + legB * 0.8} y2="19.6" stroke="#FFFBEB" strokeWidth="1.9" strokeLinecap="round" />
        <line x1={17.6} y1="16" x2={17.6 + legA * 0.8} y2="19.6" stroke="#FED7AA" strokeWidth="1.8" strokeLinecap="round" />
        {/* Big pointy ears + head */}
        <g transform={`translate(0, ${-headBob})`}>
          <path d="M17.5 8.5 L16.2 3.8 L19.6 7.4 Z" fill="#C2410C" />
          <path d="M20.3 7.8 L22.2 3.8 L22.5 8.5 Z" fill="#EA580C" />
          <circle cx="20.4" cy="9.6" r="3.4" fill="#F97316" />
          <ellipse cx="22.8" cy="10.4" rx="2" ry="1.5" fill="#FFFBEB" />
          <circle cx="21.4" cy="9" r="0.65" fill="#1C1917" />
          <circle cx="24.2" cy="10.1" r="0.65" fill="#1C1917" />
        </g>
      </svg>
    );
  }

  if (species === 'cat_tabby') {
    return (
      <svg width="26" height="22" viewBox="0 0 26 22" fill="none" aria-hidden="true">
        {/* Curled S-tail */}
        <path
          d={`M6.5 13 C3 12 2.5 ${6.5 + tailWag * 0.3} ${5.5 + tailWag * 0.35} 5.2`}
          stroke="#D97706"
          strokeWidth="2"
          strokeLinecap="round"
        />
        {/* Sleek cat body */}
        <ellipse cx="12.5" cy="14" rx="5.8" ry="3.3" fill="#F97316" />
        {/* Tabby stripes */}
        <path d="M10.5 11.1 L10.2 13.4 M12.8 10.9 L12.5 13.5 M15 11.2 L14.7 13.3" stroke="#9A3412" strokeWidth="1.1" strokeLinecap="round" />
        {/* Legs */}
        <line x1="9" y1="16.5" x2={8.8 + legA * 0.9} y2="20.6" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="11" y1="16.7" x2={11 + legB * 0.9} y2="20.6" stroke="#C2410C" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="14.8" y1="16.7" x2={14.8 + legB * 0.9} y2="20.6" stroke="#EA580C" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="16.7" y1="16.5" x2={16.9 + legA * 0.9} y2="20.6" stroke="#C2410C" strokeWidth="1.5" strokeLinecap="round" />
        {/* Cat Head & Triangular Ears */}
        <g transform={`translate(0, ${-headBob * 0.7})`}>
          <path d="M16.8 8.3 L16 4.7 L18.8 7.5 Z" fill="#EA580C" />
          <path d="M19.8 7.7 L21.7 4.7 L21.6 8.5 Z" fill="#F97316" />
          <circle cx="19.2" cy="9.8" r="3.1" fill="#FB923C" />
          <circle cx="20.5" cy="9.4" r="0.6" fill="#064E3B" />
          <circle cx="21.9" cy="10.4" r="0.55" fill="#F43F5E" />
        </g>
      </svg>
    );
  }

  if (species === 'cat_tuxedo') {
    return (
      <svg width="26" height="22" viewBox="0 0 26 22" fill="none" aria-hidden="true">
        {/* Tall graceful tail */}
        <path
          d={`M6.5 13 C3.2 11 3.5 ${5.5 + tailWag * 0.25} ${6.2 + tailWag * 0.3} 4.6`}
          stroke="#1E293B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <ellipse cx="12.5" cy="14" rx="5.7" ry="3.3" fill="#0F172A" />
        {/* White tuxedo chest */}
        <ellipse cx="16.4" cy="14.5" rx="2.1" ry="2.2" fill="#F8FAFC" />
        {/* Legs with white paws */}
        <line x1="9" y1="16.5" x2={8.8 + legA * 0.9} y2="20.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="11" y1="16.7" x2={11 + legB * 0.9} y2="20.5" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="15" y1="16.7" x2={15 + legB * 0.9} y2="20.5" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="16.8" y1="16.5" x2={17 + legA * 0.9} y2="20.5" stroke="#F8FAFC" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx={8.8 + legA * 0.9} cy="20.5" r="0.8" fill="#F8FAFC" />
        <circle cx={15 + legB * 0.9} cy="20.5" r="0.8" fill="#F8FAFC" />
        <g transform={`translate(0, ${-headBob * 0.7})`}>
          <path d="M16.8 8.3 L16 4.7 L18.8 7.5 Z" fill="#0F172A" />
          <path d="M19.8 7.7 L21.7 4.7 L21.6 8.5 Z" fill="#1E293B" />
          <circle cx="19.2" cy="9.8" r="3.1" fill="#0F172A" />
          <ellipse cx="20.6" cy="10.8" rx="1.4" ry="1" fill="#F8FAFC" />
          <circle cx="20.4" cy="9.3" r="0.65" fill="#FACC15" />
        </g>
      </svg>
    );
  }

  if (species === 'bird_blue') {
    return (
      <svg width="24" height="20" viewBox="0 0 24 20" fill="none" aria-hidden="true">
        {/* Tail feathers */}
        <path d="M6.5 11.5 L1.5 9.2 L3 12.8 Z" fill="#0284C7" />
        {/* Round songbird body */}
        <ellipse cx="11.5" cy="11.5" rx="5.2" ry="3.7" fill="#0EA5E9" />
        <ellipse cx="12.5" cy="13.2" rx="3.4" ry="2" fill="#E0F2FE" />
        {/* Flapping Wing */}
        <path
          d={`M8.5 10.5 Q11.5 ${7.2 - wingFlap * 0.7} 14.5 ${10.5 - wingFlap * 0.25} Q11.5 12.6 8.5 10.5 Z`}
          fill="#0369A1"
        />
        {/* Head + Beak */}
        <circle cx="16.5" cy="8.2" r="2.7" fill="#38BDF8" />
        <polygon points="18.9,7.6 22.3,8.5 18.9,9.4" fill="#F59E0B" />
        <circle cx="17.2" cy="7.8" r="0.65" fill="#0F172A" />
        {/* Hopping bird legs */}
        <path
          d={`M10.5 15 L${10 + legA * 0.5} 18.6 M13 15 L${13.4 + legB * 0.5} 18.6`}
          stroke="#B45309"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // bird_sparrow
  return (
    <svg width="23" height="20" viewBox="0 0 23 20" fill="none" aria-hidden="true">
      <path d="M6.2 11.6 L1.5 9.8 L3.2 13 Z" fill="#78350F" />
      <ellipse cx="11.3" cy="11.8" rx="4.9" ry="3.5" fill="#B45309" />
      <ellipse cx="12.3" cy="13.3" rx="3.3" ry="2.1" fill="#FEF3C7" />
      {/* Wing */}
      <path
        d={`M8.2 10.8 Q11.2 ${7.5 - wingFlap * 0.7} 14.2 ${10.8 - wingFlap * 0.25} Q11.2 12.8 8.2 10.8 Z`}
        fill="#78350F"
      />
      {/* Head + Reddish Robin/Sparrow Breast */}
      <circle cx="16" cy="8.4" r="2.6" fill="#92400E" />
      <ellipse cx="15.3" cy="11.2" rx="1.6" ry="1.5" fill="#EA580C" opacity="0.85" />
      <polygon points="18.3,7.9 21.4,8.6 18.3,9.4" fill="#D97706" />
      <circle cx="16.7" cy="8" r="0.6" fill="#0F172A" />
      <path
        d={`M10.4 15.1 L${9.9 + legA * 0.5} 18.6 M12.8 15.1 L${13.1 + legB * 0.5} 18.6`}
        stroke="#78350F"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Autonomous random-walking miniature wildlife strip (Dogs, Cats & Birds)
 * strolling along the bottom bar edge without any persistent floating buttons.
 * Respects prefers-reduced-motion and supports gentle click/pet/feed interactions.
 */
export function JungleCrittersBar({
  visible = true,
  feedSignal = 0,
  onAnimalInteract,
}: {
  visible?: boolean;
  feedSignal?: number;
  onAnimalInteract?: (animalNameHe: string, action: 'pet' | 'feed', xpAmount: number) => void;
}) {
  const [pets, setPets] = useState<Record<string, WalkingPetRuntime>>(() => createInitialRuntime());
  const [activeBubble, setActiveBubble] = useState<{
    id: string;
    nameHe: string;
    textHe: string;
    xPct: number;
  } | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const runtimeRef = useRef<Record<string, WalkingPetRuntime>>(pets);
  const bubbleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // React to global "feed treat" signal from bottom bar
  useEffect(() => {
    if (!feedSignal || !visible) return;
    const picked = WALKING_PETS[feedSignal % WALKING_PETS.length];
    const current = runtimeRef.current[picked.id];
    if (current) {
      current.behavior = 'happy';
      current.stateEndsAt = performance.now() + 2600;
      setActiveBubble({
        id: picked.id,
        nameHe: picked.nameHe,
        textHe: `${picked.soundHe} תודה על הפינוק!`,
        xPct: current.xPct,
      });
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => setActiveBubble(null), 3200);
    }
  }, [feedSignal, visible]);

  // Smooth autonomous random-walk animation loop (~24fps lightweight UI ticks)
  useEffect(() => {
    if (!visible || reducedMotion) return;
    let rafId = 0;
    let lastTime = performance.now();
    let lastRender = lastTime;

    const tick = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const state = runtimeRef.current;
      for (const spec of WALKING_PETS) {
        const p = state[spec.id];
        if (!p) continue;

        if (now >= p.stateEndsAt) {
          const r = Math.random();
          if (r < 0.28) {
            p.behavior = 'pause';
            p.stateEndsAt = now + 1800 + Math.random() * 3400;
          } else {
            p.behavior = spec.group === 'bird' && r > 0.65 ? 'hop' : 'walk';
            if (Math.random() < 0.35) p.dir = p.dir === 1 ? -1 : 1;
            p.stateEndsAt = now + 3200 + Math.random() * 6200;
          }
        }

        if (p.behavior === 'walk' || p.behavior === 'hop') {
          const speedMult = p.behavior === 'hop' ? 1.25 : 1;
          p.xPct += p.dir * spec.baseSpeed * speedMult * dt;
          if (p.xPct <= 3) {
            p.xPct = 3;
            p.dir = 1;
          } else if (p.xPct >= 95) {
            p.xPct = 95;
            p.dir = -1;
          }
          p.phase += dt * (spec.group === 'bird' ? 13 : 9.5);
          p.hopY =
            spec.group === 'bird'
              ? Math.abs(Math.sin(p.phase * 0.7)) * (p.behavior === 'hop' ? 10 : 4.5)
              : Math.abs(Math.sin(p.phase)) * 1.1;
        } else if (p.behavior === 'happy') {
          p.phase += dt * 16;
          p.hopY = Math.abs(Math.sin(p.phase)) * 6.5;
        } else {
          p.phase += dt * 2.2;
          p.hopY = 0;
        }
      }

      if (now - lastRender >= 42) {
        lastRender = now;
        setPets({ ...state });
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;

  const handlePetClick = (spec: WalkingPetSpec) => {
    const p = runtimeRef.current[spec.id];
    if (p) {
      p.behavior = 'happy';
      p.stateEndsAt = performance.now() + 2400;
      p.dir = p.dir === 1 ? -1 : 1;
      setPets({ ...runtimeRef.current });
      setActiveBubble({
        id: spec.id,
        nameHe: spec.nameHe,
        textHe: spec.factHe,
        xPct: p.xPct,
      });
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = window.setTimeout(() => setActiveBubble(null), 3600);
    }
    onAnimalInteract?.(spec.nameHe, 'pet', 5);
  };

  return (
    <div
      aria-hidden="false"
      aria-label="חיות זעירות מטיילות — כלבים, חתולים וציפורים"
      className="fixed bottom-[76px] md:bottom-[36px] inset-x-0 h-[34px] z-20 pointer-events-none select-none overflow-visible"
    >
      {activeBubble && (
        <div
          dir="rtl"
          style={{
            left: `${Math.min(82, Math.max(18, activeBubble.xPct))}%`,
            transform: 'translateX(-50%)',
          }}
          className="absolute bottom-[36px] z-30 pointer-events-auto max-w-[235px] px-3 py-1.5 rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-[#c79236]/55 shadow-lg text-[11px] leading-snug"
        >
          <div className="font-bold text-[#0f5e43] dark:text-emerald-300">{activeBubble.nameHe}</div>
          <div className="text-slate-700 dark:text-slate-200">{activeBubble.textHe}</div>
        </div>
      )}

      {WALKING_PETS.map((spec) => {
        const p = pets[spec.id];
        if (!p) return null;
        return (
          <button
            key={spec.id}
            type="button"
            onClick={() => handlePetClick(spec)}
            title={`${spec.nameHe} · לחץ לליטוף`}
            aria-label={`לטף את ${spec.nameHe}`}
            style={{
              left: `${p.xPct}%`,
              transform: `translate(-50%, ${-p.hopY.toFixed(1)}px) scaleX(${p.dir})`,
            }}
            className="absolute bottom-0 pointer-events-auto cursor-pointer p-0.5 rounded-full hover:drop-shadow-[0_2px_6px_rgba(199,146,54,0.65)] focus:outline-none transition-[filter]"
          >
            <MiniaturePetSvg species={spec.species} stride={p.phase} behavior={p.behavior} />
          </button>
        );
      })}
    </div>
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
