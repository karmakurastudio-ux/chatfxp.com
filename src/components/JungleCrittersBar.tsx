import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

import type { BrokerAnimalFact } from '../server/googleDataBroker';

interface JungleCrittersBarProps {
  visible: boolean;
  animalsDb?: BrokerAnimalFact[];
  onPetCritter?: (animalNameHe: string) => void;
}

type MonkeyAction = 'munch' | 'swing' | 'look';
type BirdAction = 'chirp' | 'hop' | 'glide';
type RabbitAction = 'nibble' | 'hop' | 'wiggle';

const FALLBACK_FACTS: Record<string, { nameHe: string; factHe: string }> = {
  monkey: {
    nameHe: 'קוף הג׳ונגל',
    factHe: 'קופי מקוק בתאילנד זוכרים פרצופים של חברים לאורך שנים!',
  },
  bird: {
    nameHe: 'הציפור הטרופית',
    factHe: 'ציפורי שיר טרופיות שרות בדואט מתוזמן בכל זריחה.',
  },
  rabbit: {
    nameHe: 'הארנבון החופשי',
    factHe: 'כשארנב קופץ ומסתובב באוויר — זו קפיצת השמחה שלו!',
  },
  turtle: {
    nameHe: 'צב הים הירוק',
    factHe: 'צבי ים מנווטים אלפי קילומטרים בעזרת השדה המגנטי של כדור הארץ.',
  },
  fox: {
    nameHe: 'שועל המדבר',
    factHe: 'האוזניים הגדולות של שועל המדבר עוזרות לו לשמוע רחוק וגם להתקרר.',
  },
};

/**
 * Living bottom-edge wildlife bar enriched automatically by our Animals DB.
 * Container stays `pointer-events-none`; only each tiny critter is gently clickable to reveal a nature fact & award XP.
 */
export function JungleCrittersBar({ visible, animalsDb = [], onPetCritter }: JungleCrittersBarProps) {
  const [monkeyAction, setMonkeyAction] = useState<MonkeyAction>('munch');
  const [birdAction, setBirdAction] = useState<BirdAction>('chirp');
  const [rabbitAction, setRabbitAction] = useState<RabbitAction>('nibble');
  const [activeFact, setActiveFact] = useState<{ species: string; nameHe: string; factHe: string } | null>(null);

  useEffect(() => {
    if (!visible) return;
    const mSeq: MonkeyAction[] = ['munch', 'swing', 'look', 'munch'];
    const bSeq: BirdAction[] = ['chirp', 'hop', 'glide', 'chirp'];
    const rSeq: RabbitAction[] = ['nibble', 'hop', 'wiggle', 'nibble'];
    let tick = 0;

    const id = window.setInterval(() => {
      tick += 1;
      setMonkeyAction(mSeq[tick % mSeq.length]);
      setBirdAction(bSeq[(tick + 1) % bSeq.length]);
      setRabbitAction(rSeq[(tick + 2) % rSeq.length]);
    }, 5200);

    return () => window.clearInterval(id);
  }, [visible]);

  useEffect(() => {
    if (!activeFact) return;
    const id = window.setTimeout(() => setActiveFact(null), 5500);
    return () => window.clearTimeout(id);
  }, [activeFact]);

  const handleCritterClick = (speciesKey: 'monkey' | 'bird' | 'rabbit' | 'turtle' | 'fox') => {
    const dbHit = animalsDb.find((a) => a.speciesKey === speciesKey);
    const fb = FALLBACK_FACTS[speciesKey];
    const nameHe = dbHit?.nameHe || fb.nameHe;
    const factHe = dbHit?.factHe || fb.factHe;
    setActiveFact({ species: speciesKey, nameHe, factHe });
    onPetCritter?.(nameHe);
  };

  if (!visible) return null;

  return (
    <>
      {activeFact && (
        <div
          dir="rtl"
          className="fixed bottom-[114px] md:bottom-[82px] left-1/2 -translate-x-1/2 z-40 max-w-sm rounded-2xl bg-white/95 dark:bg-[#0d1e19]/95 border border-emerald-400/50 shadow-xl px-4 py-2.5 text-xs text-slate-800 dark:text-slate-100 pointer-events-auto"
        >
          <div className="font-extrabold text-[#0f5e43] dark:text-emerald-400">{activeFact.nameHe}</div>
          <div className="mt-0.5 leading-relaxed">{activeFact.factHe}</div>
        </div>
      )}

      <div
        aria-hidden="false"
        className="fixed bottom-[76px] md:bottom-[41px] inset-x-0 h-[36px] z-20 pointer-events-none overflow-hidden select-none"
      >
        {/* 1. Curious Monkey */}
        <button
          type="button"
          onClick={() => handleCritterClick('monkey')}
          title="לחץ כדי ללטף את קוף הג׳ונגל ולקרוא עובדת טבע"
          className="pointer-events-auto cursor-pointer absolute bottom-0 right-[8%] sm:right-[14%] critter-monkey-spot opacity-95 hover:scale-110 transition-transform"
        >
          <div
            className={`relative transition-transform duration-500 ${
              monkeyAction === 'swing'
                ? '-translate-y-1.5 rotate-3'
                : monkeyAction === 'look'
                  ? '-scale-x-100'
                  : ''
            }`}
          >
            {monkeyAction === 'munch' && (
              <span className="critter-float-cue absolute -top-3 right-1 text-[9px] font-bold text-[#c79236]">
                ✦
              </span>
            )}
            <svg width="28" height="26" viewBox="0 0 28 26" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M21 17 C26 16 27 10 23 9"
                stroke="#8C5A34"
                strokeWidth="1.9"
                strokeLinecap="round"
                className="origin-[21px_17px] critter-tail-wag"
              />
              <ellipse cx="15" cy="17.5" rx="4.8" ry="4" fill="#8C5A34" />
              <ellipse cx="14.2" cy="18" rx="2.7" ry="2.4" fill="#E3BC91" />
              <circle cx="10.5" cy="11.5" r="3.9" fill="#8C5A34" />
              <circle cx="6.8" cy="11" r="1.4" fill="#D5A678" />
              <circle cx="14" cy="10.5" r="1.3" fill="#D5A678" />
              <ellipse cx="10" cy="12.4" rx="2.6" ry="2.1" fill="#E9C6A0" />
              <circle cx="9.1" cy="11.5" r="0.65" fill="#1F130A" />
              <circle cx="11.1" cy="11.5" r="0.65" fill="#1F130A" />
              <path d="M9.4 13.4 Q10.2 14.1 11 13.4" stroke="#5A361B" strokeWidth="0.7" strokeLinecap="round" />
              <g className={monkeyAction === 'munch' ? 'critter-munch-arm' : ''}>
                <path d="M12 16.5 Q8.5 16 7.2 14.2" stroke="#8C5A34" strokeWidth="1.8" strokeLinecap="round" />
                <path
                  d="M5.2 12.2 Q6.6 15.6 9.5 14.6 Q7.4 13.5 6.8 11.4 Z"
                  fill="#FACC15"
                  stroke="#CA8A04"
                  strokeWidth="0.5"
                />
              </g>
              <path d="M12.2 21.3 L11.2 24.3 M16.8 21.3 L17.8 24.3" stroke="#6E4424" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
        </button>

        {/* 2. Emerald-Gold Tropical Bird */}
        <button
          type="button"
          onClick={() => handleCritterClick('bird')}
          title="לחץ כדי לשמוע עובדה על הציפור הטרופית"
          className={`pointer-events-auto cursor-pointer absolute bottom-1 left-[42%] sm:left-[48%] transition-transform duration-1000 hover:scale-110 ${
            birdAction === 'glide'
              ? '-translate-y-2.5 -translate-x-10'
              : birdAction === 'hop'
                ? '-translate-y-1 translate-x-3'
                : 'translate-y-0 translate-x-0'
          }`}
        >
          <div className="relative">
            {birdAction === 'chirp' && (
              <span className="critter-float-cue absolute -top-3.5 -right-1 text-[10px] font-bold text-[#0f5e43] dark:text-emerald-400">
                ♪
              </span>
            )}
            <svg width="26" height="20" viewBox="0 0 26 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M6 12 L1.5 14.8 L3.2 11 Z" fill="#0F5E43" />
              <ellipse cx="12.5" cy="11.5" rx="5.8" ry="3.6" fill="#10B981" />
              <path
                d="M9.5 10.5 Q13 3.5 17 9.2 Q13.5 11.2 9.5 10.5 Z"
                fill="#0A4632"
                className={birdAction === 'glide' || birdAction === 'hop' ? 'critter-wing-flap' : ''}
              />
              <path d="M15.5 11.5 Q17 13.8 13.4 14.6" stroke="#E2B35B" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M18 10.3 L22.2 11.2 L18 12.2 Z" fill="#E2B35B" />
              {birdAction === 'chirp' && <path d="M18 12.2 L21.4 13.2 L18 13 Z" fill="#C79236" />}
              <circle cx="16.2" cy="10.2" r="0.7" fill="#051912" />
              <path d="M11.5 15 L11.2 18 M14.2 15 L14.5 18" stroke="#92622B" strokeWidth="1.1" strokeLinecap="round" />
            </svg>
          </div>
        </button>

        {/* 3. Fluffy Rabbit */}
        <button
          type="button"
          onClick={() => handleCritterClick('rabbit')}
          title="לחץ כדי ללטף את הארנבון"
          className={`pointer-events-auto cursor-pointer absolute bottom-0 left-[12%] sm:left-[22%] transition-transform duration-700 hover:scale-110 ${
            rabbitAction === 'hop' ? '-translate-y-2 translate-x-4' : 'translate-y-0 translate-x-0'
          }`}
        >
          <div className="relative flex items-end gap-0.5">
            <svg width="24" height="22" viewBox="0 0 24 22" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="4.5" cy="16" r="1.8" fill="#F8F4EC" />
              <ellipse cx="10.5" cy="16" rx="5" ry="3.6" fill="#EAE1D3" />
              <g className={rabbitAction === 'nibble' ? 'critter-nibble-head' : ''}>
                <circle cx="15.5" cy="12.5" r="3.2" fill="#F3ECE0" />
                <g className={rabbitAction === 'wiggle' ? 'critter-ear-wiggle' : ''}>
                  <ellipse cx="14.2" cy="6.6" rx="1.15" ry="3.6" transform="rotate(-10 14.2 6.6)" fill="#E8DFD1" />
                  <ellipse cx="16.4" cy="6.9" rx="1.15" ry="3.4" transform="rotate(8 16.4 6.9)" fill="#F5EFE4" />
                  <ellipse cx="16.4" cy="7.1" rx="0.5" ry="2.1" transform="rotate(8 16.4 7.1)" fill="#E6B4B8" />
                </g>
                <circle cx="16.7" cy="12" r="0.65" fill="#2A211B" />
                <circle cx="18.5" cy="13" r="0.6" fill="#D98B96" />
              </g>
              <ellipse cx="8.5" cy="19.8" rx="2" ry="1.05" fill="#D6CBB8" />
              <ellipse cx="14.2" cy="19.8" rx="1.6" ry="0.95" fill="#D6CBB8" />
            </svg>
            <svg
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              className={`mb-0.5 -mr-1 transition-transform ${
                rabbitAction === 'nibble' ? 'scale-95 rotate-6' : ''
              }`}
            >
              <path d="M5 3 L8.5 8.5 L2.5 7.5 Z" fill="#F97316" />
              <path d="M4.6 3 C3.8 1.2 5.4 0.8 5.2 2.8 M5.4 3 C6.5 1.4 7.2 2.1 5.6 3.2" stroke="#10B981" strokeWidth="1" strokeLinecap="round" />
            </svg>
          </div>
        </button>

        {/* 4. Enriched Widescreen Sea Turtle (visible on xl+ screens) */}
        <button
          type="button"
          onClick={() => handleCritterClick('turtle')}
          title="לחץ כדי לגלות עובדה על צב הים הירוק"
          className="hidden xl:block pointer-events-auto cursor-pointer absolute bottom-0.5 right-[33%] opacity-90 hover:scale-110 transition-transform"
        >
          <svg width="26" height="18" viewBox="0 0 26 18" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M5 12 C6 5 18 5 19 12 Z" fill="#0F5E43" stroke="#E2B35B" strokeWidth="0.9" />
            <circle cx="21.5" cy="10.5" r="2.4" fill="#34D399" />
            <circle cx="22.3" cy="10" r="0.55" fill="#051912" />
            <ellipse cx="8" cy="14" rx="2.2" ry="1.1" fill="#10B981" />
            <ellipse cx="16.5" cy="14" rx="2.4" ry="1.1" fill="#10B981" />
          </svg>
        </button>

        {/* 5. Enriched Widescreen Desert Fox (visible on 2xl screens) */}
        <button
          type="button"
          onClick={() => handleCritterClick('fox')}
          title="לחץ כדי לגלות עובדה על שועל המדבר הישראלי"
          className="hidden 2xl:block pointer-events-auto cursor-pointer absolute bottom-0 left-[34%] opacity-90 hover:scale-110 transition-transform"
        >
          <svg width="26" height="22" viewBox="0 0 26 22" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 16 Q1 11 6 12" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" />
            <ellipse cx="12" cy="16" rx="5" ry="3.3" fill="#EA580C" />
            <circle cx="17" cy="11.5" r="3" fill="#F97316" />
            <path d="M14.6 9 L13.5 4.2 L16.8 8.3 Z" fill="#EA580C" />
            <path d="M18.2 8.8 L20.2 4.2 L20 9.5 Z" fill="#F97316" />
            <circle cx="18.2" cy="11.2" r="0.6" fill="#1C1917" />
            <circle cx="20" cy="12.2" r="0.6" fill="#1C1917" />
            <path d="M9.5 19 L9.5 21.5 M14.5 19 L14.5 21.5" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </>
  );
}

/**
 * Interactive 2px Gold Reading Progress Bar at viewport top + clean floating Scroll-to-Top button.
 */
export function InteractiveScrollEnhancer() {
  const [progress, setProgress] = useState(0);
  const [showTopBtn, setShowTopBtn] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const scrollY = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      const pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;
      setProgress(pct);
      setShowTopBtn(scrollY > 420);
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
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 inset-x-0 h-[3px] z-50 pointer-events-none bg-transparent"
      >
        <div
          className="h-full transition-[width] duration-100 ease-out"
          style={{
            width: `${progress}%`,
            background:
              'linear-gradient(to left, var(--hub-trace-a, #0f5e43), var(--hub-trace-b, #c79236))',
            boxShadow: '0 0 10px var(--hub-trace-glow, rgba(15, 94, 67, 0.4))',
          }}
        />
      </div>

      {showTopBtn && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="חזור לראש העמוד"
          title="חזור לראש העמוד"
          style={{
            background:
              'linear-gradient(135deg, var(--hub-trace-a, #0f5e43), var(--hub-trace-b, #c79236))',
            boxShadow: '0 8px 20px -4px var(--hub-trace-glow, rgba(15, 94, 67, 0.45))',
          }}
          className="fixed left-4 bottom-[92px] md:bottom-[54px] z-30 w-9 h-9 rounded-full text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </>
  );
}
