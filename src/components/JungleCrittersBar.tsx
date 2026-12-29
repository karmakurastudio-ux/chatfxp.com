import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import type { AmbientWeatherCue, DayPhase } from '../hooks/useSmartAmbientWindow';
import {
  addPetXp,
  getCompanionPetSpec,
  isFlyingCompanionPet,
  normalizeCompanionPetId,
  subscribePetCuddle,
  subscribePetHappyHop,
  subscribePetPlayToss,
  type CompanionMoodId,
  type CompanionPetId,
} from '../utils/petCompanion';

export interface AmbientCritterContext {
  dayPhase: DayPhase;
  weatherCue: AmbientWeatherCue;
  isStormy: boolean;
  ambientEnabled: boolean;
  reducedMotion: boolean;
}

interface ThrownTreatState {
  id: number;
  treat: 'mango' | 'toy';
  startX: number;
  targetX: number;
  x: number;
  y: number;
  startTime: number;
  durationMs: number;
  rotDeg: number;
}

interface SparkleParticle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  emoji?: string;
}

interface FloatingBadge {
  id: number;
  x: number;
  y: number;
  text: string;
  life: number;
}

interface MailAnchor {
  xPx: number;
  bottomPx: number;
  visible: boolean;
}

const GRAVITY = 280;
const COMBO_RESET_MS = 12_000;

function measureActiveBottomDockHeight(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 62;
  const docks = document.querySelectorAll<HTMLElement>('[data-bottom-dock]');
  for (const el of docks) {
    const rect = el.getBoundingClientRect();
    if (rect.height > 10 && rect.width > 10) {
      return Math.round(rect.height);
    }
  }
  return window.innerWidth < 768 ? 64 : 62;
}

function measureMailAnchor(dockHeight: number): MailAnchor {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { xPx: 0, bottomPx: dockHeight, visible: false };
  }
  const selectors =
    window.innerWidth < 768
      ? ['[data-mail-mobile-btn]', '[data-mail-dock-btn]']
      : ['[data-mail-dock-btn]', '[data-mail-mobile-btn]'];

  for (const sel of selectors) {
    const el = document.querySelector<HTMLElement>(sel);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 8 && rect.height > 8) {
      const clampedX = Math.max(24, Math.min(window.innerWidth - 24, rect.left + rect.width * 0.5));
      return {
        xPx: clampedX,
        bottomPx: Math.max(dockHeight - 2, window.innerHeight - rect.top - 4),
        visible: true,
      };
    }
  }
  return { xPx: 0, bottomPx: dockHeight, visible: false };
}

function FloatingNotesSvg({ phase }: { phase: number }) {
  const t1 = (phase * 0.28) % 1;
  const t2 = (phase * 0.28 + 0.52) % 1;
  return (
    <g aria-hidden="true">
      <text
        x={19 + Math.sin(t1 * Math.PI * 2) * 1.4}
        y={8 - t1 * 7}
        fontSize="6.5"
        fontWeight="700"
        fill="#34d399"
        opacity={Math.sin(t1 * Math.PI).toFixed(2)}
      >
        ♪
      </text>
      <text
        x={23 + Math.cos(t2 * Math.PI * 2) * 1.3}
        y={7 - t2 * 6.5}
        fontSize="5.8"
        fontWeight="700"
        fill="#f59e0b"
        opacity={Math.sin(t2 * Math.PI).toFixed(2)}
      >
        ♫
      </text>
    </g>
  );
}

function FloatingZzzSvg({ phase }: { phase: number }) {
  const t1 = (phase * 0.22) % 1;
  const t2 = (phase * 0.22 + 0.5) % 1;
  return (
    <g aria-hidden="true">
      <text
        x={18 + Math.sin(t1 * Math.PI * 2) * 1.2}
        y={9 - t1 * 6.5}
        fontSize="5.4"
        fontWeight="700"
        fill="#94a3b8"
        opacity={(Math.sin(t1 * Math.PI) * 0.85).toFixed(2)}
      >
        z
      </text>
      <text
        x={21 + Math.cos(t2 * Math.PI * 2) * 1.2}
        y={7 - t2 * 7.5}
        fontSize="6.4"
        fontWeight="700"
        fill="#cbd5e1"
        opacity={(Math.sin(t2 * Math.PI) * 0.72).toFixed(2)}
      >
        Z
      </text>
    </g>
  );
}

function MoodAccessory({
  mood,
  eyeX,
  eyeY,
}: {
  mood: CompanionMoodId;
  eyeX: number;
  eyeY: number;
}) {
  if (mood === 'nightlife') {
    return (
      <g aria-hidden="true">
        <rect x={eyeX - 2.6} y={eyeY - 1.1} width="2.4" height="1.7" rx="0.4" fill="#0f172a" />
        <rect x={eyeX + 0.3} y={eyeY - 1.1} width="2.4" height="1.7" rx="0.4" fill="#0f172a" />
        <line x1={eyeX - 0.2} y1={eyeY - 0.5} x2={eyeX + 0.3} y2={eyeY - 0.5} stroke="#f59e0b" strokeWidth="0.6" />
        <line x1={eyeX - 2.1} y1={eyeY - 0.7} x2={eyeX - 1.3} y2={eyeY - 0.1} stroke="#fde68a" strokeWidth="0.35" opacity="0.7" />
      </g>
    );
  }
  if (mood === 'cozy') {
    return (
      <g aria-hidden="true">
        <circle cx={eyeX - 1.1} cy={eyeY} r="1.25" fill="none" stroke="#b45309" strokeWidth="0.55" />
        <circle cx={eyeX + 1.5} cy={eyeY} r="1.25" fill="none" stroke="#b45309" strokeWidth="0.55" />
        <line x1={eyeX + 0.15} y1={eyeY} x2={eyeX + 0.25} y2={eyeY} stroke="#b45309" strokeWidth="0.55" />
      </g>
    );
  }
  return null;
}

function SinglePetSvg({
  petId,
  phase,
  mood,
  moving,
}: {
  petId: CompanionPetId;
  phase: number;
  mood: CompanionMoodId;
  moving: boolean;
}) {
  const isSleeping = mood === 'sleepy' && !moving;
  const isMusic = mood === 'music';
  const bob = isMusic
    ? Math.abs(Math.sin(phase * 1.4)) * 1.3
    : moving
      ? Math.abs(Math.sin(phase * 1.3)) * 0.7
      : 0;
  const legA = moving ? Math.sin(phase * 1.6) * 1.9 : 0;
  const legB = moving ? Math.sin(phase * 1.6 + Math.PI) * 1.9 : 0;
  const tailWag = Math.sin(phase * (mood === 'happy' ? 2.4 : 1.15)) * (mood === 'happy' ? 2.8 : 1.3);
  const breath = isSleeping ? 1 + Math.sin(phase * 0.85) * 0.04 : 1;
  const blinking = !isSleeping && mood !== 'nightlife' && Math.sin(phase * 0.6) > 0.95;

  if (petId === 'dog') {
    if (isSleeping) {
      return (
        <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
          <FloatingZzzSvg phase={phase} />
          <g transform={`translate(15, 20) scale(${breath.toFixed(3)}, ${(2 - breath).toFixed(3)}) translate(-15, -20)`}>
            <ellipse cx="15" cy="22.8" rx="9.5" ry="1.5" fill="#062018" opacity="0.22" />
            <ellipse cx="14.2" cy="19.2" rx="7.8" ry="3.8" fill="#d97706" />
            <ellipse cx="13.5" cy="20.2" rx="5.1" ry="2" fill="#fcd34d" opacity="0.72" />
            <path d="M7 20 Q9 22 13 21.5" stroke="#92400e" strokeWidth="2" strokeLinecap="round" />
            <circle cx="19.8" cy="19" r="3.3" fill="#d97706" />
            <ellipse cx="22.4" cy="19.9" rx="1.7" ry="1.1" fill="#fcd34d" />
            <ellipse cx="18" cy="19.7" rx="1.3" ry="2.2" fill="#92400e" />
            <path d="M19.8 18.7 Q20.8 19.4 21.8 18.7" stroke="#1c1917" strokeWidth="0.8" strokeLinecap="round" />
            <circle cx="23.7" cy="19.8" r="0.65" fill="#1c1917" />
          </g>
        </svg>
      );
    }
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        <ellipse cx="15" cy="23.6" rx="8.4" ry="1.3" fill="#062018" opacity="0.2" />
        <path
          d={`M7.5 15 Q${4.3 + tailWag * 0.45} ${10.5 - Math.abs(tailWag) * 0.25} ${6.2 + tailWag * 0.6} 8.4`}
          stroke="#d97706"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <ellipse cx="14.6" cy="16.4" rx="6.6" ry="3.7" fill="#f59e0b" />
        <ellipse cx="14.6" cy="17.3" rx="4.4" ry="2" fill="#fcd34d" opacity="0.68" />
        <line x1={10.5 + legA * 0.35} y1="18.8" x2={10 + legA} y2="23.2" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={12.6 + legB * 0.35} y1="19" x2={12.6 + legB} y2="23.2" stroke="#d97706" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={17 + legB * 0.35} y1="19" x2={17 + legB} y2="23.2" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
        <line x1={19 + legA * 0.35} y1="18.8" x2={19.4 + legA} y2="23.2" stroke="#d97706" strokeWidth="1.8" strokeLinecap="round" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          <circle cx="21.5" cy="12.2" r="3.7" fill="#f59e0b" />
          <ellipse cx="24.8" cy="12.9" rx="1.9" ry="1.35" fill="#fde68a" />
          <ellipse cx="19.6" cy="13" rx="1.35" ry="2.4" fill="#b45309" />
          {blinking ? (
            <path d="M22.2 11.6 Q23 12.2 23.7 11.6" stroke="#1c1917" strokeWidth="0.7" strokeLinecap="round" />
          ) : (
            <circle cx="22.8" cy="11.6" r="0.7" fill="#1c1917" />
          )}
          <circle cx="26.2" cy="12.6" r="0.65" fill="#1c1917" />
          <path d="M18.6 15 Q20.9 16.2 22.8 15" stroke="#10b981" strokeWidth="1.35" strokeLinecap="round" />
          <MoodAccessory mood={mood} eyeX={22.9} eyeY={11.6} />
        </g>
      </svg>
    );
  }

  if (petId === 'cat') {
    if (isSleeping) {
      return (
        <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
          <FloatingZzzSvg phase={phase} />
          <g transform={`translate(15, 20) scale(${breath.toFixed(3)}, ${(2 - breath).toFixed(3)}) translate(-15, -20)`}>
            <ellipse cx="15" cy="22.8" rx="8.6" ry="1.4" fill="#062018" opacity="0.22" />
            <ellipse cx="14.5" cy="19.2" rx="7.1" ry="3.6" fill="#1e293b" />
            <ellipse cx="16.5" cy="20.2" rx="2.6" ry="1.4" fill="#f8fafc" />
            <path d="M7.5 19.6 Q11 22 16 21.3" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <path d="M17.2 16 L16.7 13.1 L19.2 15.1 Z" fill="#0f172a" />
            <path d="M19.8 15.1 L21.8 13.1 L21.6 16.1 Z" fill="#1e293b" />
            <circle cx="19.3" cy="18.1" r="3" fill="#0f172a" />
            <ellipse cx="20.6" cy="19" rx="1.25" ry="0.85" fill="#f8fafc" />
            <path d="M19 17.8 Q19.9 18.4 20.8 17.8" stroke="#34d399" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        </svg>
      );
    }
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        <ellipse cx="15.5" cy="23.6" rx="7.6" ry="1.3" fill="#062018" opacity="0.2" />
        <path
          d={`M8.6 20 C4.5 19.5 4.2 ${14.2 + tailWag * 0.4} ${6.6 + tailWag * 0.45} 12`}
          stroke="#1e293b"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <ellipse cx="15.5" cy="17.2" rx="5.4" ry="4.4" fill="#fffbeb" />
        <path d="M11.6 14.8 Q14.3 13.8 14.8 17 Q12.4 18.2 11 16.2 Z" fill="#f97316" />
        <path d="M17.6 16.2 Q19.8 16.5 19.4 19.5 Q17.4 19.4 17 17.6 Z" fill="#334155" />
        <line x1={13 + legA * 0.35} y1="20.2" x2={13 + legA} y2="23.4" stroke="#fffbeb" strokeWidth="1.9" strokeLinecap="round" />
        <line x1={17.8 + legB * 0.35} y1="20.2" x2={17.8 + legB} y2="23.4" stroke="#fffbeb" strokeWidth="1.9" strokeLinecap="round" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          <path d="M12.2 10.6 L11.4 6.6 L14.6 9.1 Z" fill="#f97316" />
          <path d="M16.6 9.1 L19.6 6.6 L19 10.6 Z" fill="#334155" />
          <circle cx="15.6" cy="11.6" r="3.6" fill="#fffbeb" />
          <path d="M12.9 9.5 Q15 8.6 15.2 10.9 Q13.3 11.6 12.6 10.5 Z" fill="#f97316" opacity="0.9" />
          {blinking ? (
            <>
              <path d="M13.6 11.6 Q14.3 12.2 15 11.6" stroke="#0f172a" strokeWidth="0.75" strokeLinecap="round" />
              <path d="M16.4 11.6 Q17.1 12.2 17.8 11.6" stroke="#0f172a" strokeWidth="0.75" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="14.3" cy="11.5" r="0.7" fill="#059669" />
              <circle cx="17.1" cy="11.5" r="0.7" fill="#059669" />
            </>
          )}
          <polygon points="15.2,12.5 16.1,12.5 15.65,13" fill="#fb7185" />
          <MoodAccessory mood={mood} eyeX={15.7} eyeY={11.5} />
        </g>
      </svg>
    );
  }

  if (petId === 'capybara') {
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <g
          transform={
            isSleeping
              ? `translate(15, 20) scale(${breath.toFixed(3)}, ${(2 - breath).toFixed(3)}) translate(-15, -20)`
              : undefined
          }
        >
          <ellipse cx="15.5" cy="23.4" rx="8.8" ry="1.35" fill="#062018" opacity="0.2" />
          <ellipse cx="14.2" cy="16.8" rx="7.2" ry="4.4" fill="#9a6b47" />
          <ellipse cx="13.8" cy="18.1" rx="4.9" ry="2.2" fill="#b98a63" opacity="0.65" />
          <line x1={10 + legA * 0.3} y1="19.6" x2={9.8 + legA} y2="23.2" stroke="#6f482b" strokeWidth="2.1" strokeLinecap="round" />
          <line x1={13.5 + legB * 0.3} y1="19.8" x2={13.5 + legB} y2="23.2" stroke="#7c5233" strokeWidth="2.1" strokeLinecap="round" />
          <line x1={18 + legB * 0.3} y1="19.8" x2={18.2 + legB} y2="23.2" stroke="#6f482b" strokeWidth="2.1" strokeLinecap="round" />
          <g transform={`translate(0, ${-bob.toFixed(2)})`}>
            {/* Cute blocky capybara snout */}
            <rect x="18.2" y="10.2" width="8.2" height="5.6" rx="2.4" fill="#9a6b47" />
            <ellipse cx="25.2" cy="13.4" rx="1.7" ry="1.8" fill="#7c5233" />
            {/* Small round ear */}
            <circle cx="19.3" cy="10.2" r="1.25" fill="#6f482b" />
            {/* Tiny chill yuzu orange balanced on head */}
            <circle cx="22.1" cy="8.5" r="1.65" fill="#f97316" />
            <ellipse cx="22.5" cy="6.8" rx="0.9" ry="0.45" fill="#16a34a" />
            {/* Calm eyes */}
            {isSleeping || blinking ? (
              <path d="M21.2 12.1 Q22 12.6 22.8 12.1" stroke="#1c1917" strokeWidth="0.75" strokeLinecap="round" />
            ) : (
              <line x1="21.3" y1="12.1" x2="22.7" y2="12.1" stroke="#1c1917" strokeWidth="0.85" strokeLinecap="round" />
            )}
            <circle cx="25.8" cy="13.2" r="0.6" fill="#1c1917" />
            <MoodAccessory mood={mood} eyeX={22.2} eyeY={12.1} />
          </g>
        </g>
      </svg>
    );
  }

  if (petId === 'fox') {
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="15.2" cy="23.5" rx="8.4" ry="1.3" fill="#062018" opacity="0.2" />
        {/* Fluffy white-tipped tail */}
        <path
          d={`M8.4 17 C4.2 16 3.5 ${11.8 + tailWag * 0.4} ${6.2 + tailWag * 0.5} 9.8 C8.5 11.4 9.5 14.5 8.4 17 Z`}
          fill="#ea580c"
        />
        <circle cx={6 + tailWag * 0.45} cy="10.4" r="1.5" fill="#fff7ed" />
        <ellipse cx="14.8" cy="16.8" rx="6.1" ry="3.4" fill="#ea580c" />
        <ellipse cx="15.8" cy="17.8" rx="3.4" ry="1.6" fill="#fff7ed" />
        <line x1={11 + legA * 0.35} y1="19.2" x2={10.8 + legA} y2="23.2" stroke="#1c1917" strokeWidth="1.7" strokeLinecap="round" />
        <line x1={14 + legB * 0.35} y1="19.3" x2={14 + legB} y2="23.2" stroke="#1c1917" strokeWidth="1.7" strokeLinecap="round" />
        <line x1={17.8 + legB * 0.35} y1="19.2" x2={18.2 + legB} y2="23.2" stroke="#1c1917" strokeWidth="1.7" strokeLinecap="round" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          {/* Pointy fox ears */}
          <path d="M18.6 10.6 L18 6.4 L21.2 9.4 Z" fill="#ea580c" />
          <path d="M22.2 9.4 L24.8 6.4 L24.5 10.6 Z" fill="#c2410c" />
          <path d="M18.6 7.4 L18.2 6.4 L19.6 7.4 Z" fill="#1c1917" />
          <circle cx="21.5" cy="12" r="3.4" fill="#ea580c" />
          <path d="M23.5 11.5 L27.6 12.8 L23.5 14.1 Z" fill="#fff7ed" />
          <circle cx="27.4" cy="12.8" r="0.65" fill="#1c1917" />
          {isSleeping || blinking ? (
            <path d="M21.4 11.5 Q22.2 12.1 23 11.5" stroke="#1c1917" strokeWidth="0.75" strokeLinecap="round" />
          ) : (
            <circle cx="22.3" cy="11.4" r="0.7" fill="#1c1917" />
          )}
          <MoodAccessory mood={mood} eyeX={22.2} eyeY={11.4} />
        </g>
      </svg>
    );
  }

  if (petId === 'red_panda') {
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="15.2" cy="23.5" rx="8.6" ry="1.3" fill="#062018" opacity="0.2" />
        {/* Striped bushy tail */}
        <path
          d={`M8.2 17.4 C3.6 17.2 2.8 ${12.8 + tailWag * 0.35} ${5.8 + tailWag * 0.45} 11.4`}
          stroke="#c2410c"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d={`M6.6 15.8 L5.1 14.5 M5.5 13.6 L4.6 12.4`}
          stroke="#fed7aa"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <ellipse cx="15" cy="16.8" rx="6.2" ry="3.7" fill="#b91c1c" />
        <ellipse cx="15" cy="18.6" rx="4.6" ry="1.8" fill="#1c1917" opacity="0.88" />
        <line x1={11.2 + legA * 0.35} y1="19.5" x2={11 + legA} y2="23.2" stroke="#1c1917" strokeWidth="1.9" strokeLinecap="round" />
        <line x1={18 + legB * 0.35} y1="19.5" x2={18.2 + legB} y2="23.2" stroke="#1c1917" strokeWidth="1.9" strokeLinecap="round" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          {/* Rounded white-rimmed ears */}
          <circle cx="19.2" cy="9.4" r="1.65" fill="#fff7ed" />
          <circle cx="19.2" cy="9.4" r="1" fill="#b91c1c" />
          <circle cx="24" cy="9.4" r="1.65" fill="#fff7ed" />
          <circle cx="24" cy="9.4" r="1" fill="#b91c1c" />
          <circle cx="21.6" cy="12.2" r="3.6" fill="#c2410c" />
          {/* Cream cheeks & snout */}
          <ellipse cx="20.4" cy="13.2" rx="1.2" ry="0.9" fill="#fff7ed" />
          <ellipse cx="23.6" cy="13.2" rx="1.4" ry="1" fill="#fff7ed" />
          <circle cx="24.6" cy="13" r="0.65" fill="#1c1917" />
          {isSleeping || blinking ? (
            <path d="M21 11.7 Q21.8 12.2 22.6 11.7" stroke="#1c1917" strokeWidth="0.75" strokeLinecap="round" />
          ) : (
            <circle cx="22.1" cy="11.6" r="0.7" fill="#1c1917" />
          )}
          <MoodAccessory mood={mood} eyeX={22} eyeY={11.6} />
        </g>
      </svg>
    );
  }

  if (petId === 'pigeon') {
    const wingFlap = moving ? Math.sin(phase * 3.1) * 4.8 : isMusic ? Math.sin(phase * 1.9) * 1.8 : -2.2;
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="15.5" cy="23.4" rx="5.8" ry="1.1" fill="#062018" opacity="0.18" />
        {!moving && (
          <g stroke="#e11d48" strokeWidth="1.05" strokeLinecap="round">
            <line x1="14.2" y1="18.8" x2="13.8" y2="23.1" />
            <line x1="17" y1="18.8" x2="17.2" y2="23.1" />
          </g>
        )}
        <path d="M9.6 16.8 L2.8 14.4 L4.8 17.8 L3.2 19.4 L10 18.2 Z" fill="#475569" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          <ellipse cx="15.4" cy="16.4" rx="6.3" ry="3.7" fill="#cbd5e1" />
          <ellipse cx="16.4" cy="17.8" rx="3.8" ry="1.5" fill="#f1f5f9" />
          {/* Iridescent neck band */}
          <path d="M18.4 13.6 Q20.4 14.6 19.6 16.2" stroke="#14b8a6" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M19 14.4 Q20.5 15.2 20 16.5" stroke="#a855f7" strokeWidth="0.9" strokeLinecap="round" opacity="0.8" />
          <path
            d={`M11.4 15.8 Q14.2 ${8.4 - wingFlap} 19.6 ${11.8 - wingFlap * 0.7} Q15.4 16.8 11.4 15.8 Z`}
            fill="#64748b"
          />
          <circle cx="21" cy="13.2" r="2.8" fill="#94a3b8" />
          <polygon points="23.6,12.6 27.1,13.4 23.6,14.1" fill="#475569" />
          <circle cx="23.6" cy="12.7" r="0.65" fill="#f8fafc" />
          {isSleeping || blinking ? (
            <path d="M21 12.9 Q21.8 13.5 22.6 12.9" stroke="#0f172a" strokeWidth="0.7" strokeLinecap="round" />
          ) : (
            <circle cx="21.9" cy="12.7" r="0.7" fill="#f59e0b" />
          )}
          <MoodAccessory mood={mood} eyeX={21.6} eyeY={12.7} />
        </g>
      </svg>
    );
  }

  if (petId === 'owl') {
    const wingFlap = moving ? Math.sin(phase * 2.7) * 4.5 : isMusic ? Math.sin(phase * 1.6) * 1.5 : -1.5;
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="16" cy="23.5" rx="6.4" ry="1.15" fill="#062018" opacity="0.2" />
        <g stroke="#d97706" strokeWidth="1.15" strokeLinecap="round">
          <line x1="14" y1="19.8" x2="13.6" y2="23.2" />
          <line x1="18" y1="19.8" x2="18.4" y2="23.2" />
        </g>
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          {/* Owl round feathered body */}
          <ellipse cx="16" cy="15.8" rx="6.2" ry="5.2" fill="#92400e" />
          <ellipse cx="16" cy="17" rx="3.9" ry="3.4" fill="#fef3c7" />
          <path d="M14.2 16.4 L15.1 17.2 L16 16.4 L16.9 17.2 L17.8 16.4" stroke="#b45309" strokeWidth="0.75" strokeLinecap="round" fill="none" />
          {/* Wings */}
          <path
            d={`M10.4 14.8 Q6.4 ${12.2 - wingFlap * 0.7} 8.4 ${17.6 - wingFlap * 0.3} Q10.2 18.6 11.4 17.2 Z`}
            fill="#78350f"
          />
          <path
            d={`M21.6 14.8 Q25.6 ${12.2 - wingFlap * 0.7} 23.6 ${17.6 - wingFlap * 0.3} Q21.8 18.6 20.6 17.2 Z`}
            fill="#78350f"
          />
          {/* Ear tufts */}
          <path d="M11.6 11 L10.2 7.8 L13.4 9.8 Z" fill="#78350f" />
          <path d="M20.4 11 L21.8 7.8 L18.6 9.8 Z" fill="#78350f" />
          {/* Big owl eyes */}
          <circle cx="13.8" cy="12.6" r="2" fill="#fef9c3" stroke="#78350f" strokeWidth="0.6" />
          <circle cx="18.2" cy="12.6" r="2" fill="#fef9c3" stroke="#78350f" strokeWidth="0.6" />
          {isSleeping || blinking ? (
            <>
              <path d="M12.9 12.6 Q13.8 13.3 14.7 12.6" stroke="#1c1917" strokeWidth="0.8" strokeLinecap="round" />
              <path d="M17.3 12.6 Q18.2 13.3 19.1 12.6" stroke="#1c1917" strokeWidth="0.8" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="13.8" cy="12.6" r="0.95" fill="#1c1917" />
              <circle cx="18.2" cy="12.6" r="0.95" fill="#1c1917" />
            </>
          )}
          <polygon points="15.1,13.6 16.9,13.6 16,15.1" fill="#f59e0b" />
          <MoodAccessory mood={mood} eyeX={16} eyeY={12.6} />
        </g>
      </svg>
    );
  }

  if (petId === 'bat') {
    const wingFlap = moving ? Math.sin(phase * 3.8) * 5.2 : isMusic ? Math.sin(phase * 2.2) * 2.6 : Math.sin(phase * 1.4) * 1.4;
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="16" cy="23.4" rx="5.2" ry="1" fill="#062018" opacity="0.16" />
        <g transform={`translate(0, ${(-1.5 - bob).toFixed(2)})`}>
          {/* Scalloped bat wings */}
          <path
            d={`M12.6 14.6 Q6.4 ${7.8 - wingFlap} 2.6 ${12.6 - wingFlap * 0.6} Q5.4 15.2 7.2 17 Q9.6 15.8 12.6 16.8 Z`}
            fill="#312e81"
          />
          <path
            d={`M19.4 14.6 Q25.6 ${7.8 - wingFlap} 29.4 ${12.6 - wingFlap * 0.6} Q26.6 15.2 24.8 17 Q22.4 15.8 19.4 16.8 Z`}
            fill="#312e81"
          />
          {/* Cute dark-violet body */}
          <ellipse cx="16" cy="15.8" rx="4.1" ry="4.2" fill="#4338ca" />
          <ellipse cx="16" cy="16.8" rx="2.4" ry="2.3" fill="#6366f1" opacity="0.6" />
          {/* Pointy ears */}
          <path d="M13 12.4 L11.8 8.4 L14.8 11.2 Z" fill="#312e81" />
          <path d="M19 12.4 L20.2 8.4 L17.2 11.2 Z" fill="#312e81" />
          <path d="M13.1 11.6 L12.4 9.5 L14.1 11.1 Z" fill="#c4b5fd" opacity="0.65" />
          <path d="M18.9 11.6 L19.6 9.5 L17.9 11.1 Z" fill="#c4b5fd" opacity="0.65" />
          {isSleeping || blinking ? (
            <>
              <path d="M13.8 14.2 Q14.5 14.8 15.2 14.2" stroke="#e0e7ff" strokeWidth="0.75" strokeLinecap="round" />
              <path d="M16.8 14.2 Q17.5 14.8 18.2 14.2" stroke="#e0e7ff" strokeWidth="0.75" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="14.5" cy="14.2" r="0.85" fill="#fde047" />
              <circle cx="17.5" cy="14.2" r="0.85" fill="#fde047" />
            </>
          )}
          {/* Tiny smiling fangs */}
          <path d="M14.9 15.8 L15.2 16.5 L15.5 15.8 M16.5 15.8 L16.8 16.5 L17.1 15.8" stroke="#ffffff" strokeWidth="0.65" strokeLinecap="round" />
          <MoodAccessory mood={mood} eyeX={16} eyeY={14.2} />
        </g>
      </svg>
    );
  }

  if (petId === 'hamster') {
    return (
      <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
        {isMusic && <FloatingNotesSvg phase={phase} />}
        {isSleeping && <FloatingZzzSvg phase={phase} />}
        <ellipse cx="16" cy="23.5" rx="7.6" ry="1.25" fill="#062018" opacity="0.2" />
        {/* Tiny stubby paws */}
        <line x1={12.2 + legA * 0.3} y1="20.4" x2={12 + legA * 0.8} y2="23.2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
        <line x1={18.8 + legB * 0.3} y1="20.4" x2={19 + legB * 0.8} y2="23.2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
        <g transform={`translate(0, ${-bob.toFixed(2)})`}>
          {/* Plump golden hamster body */}
          <ellipse cx="15.8" cy="16.8" rx="6.6" ry="4.9" fill="#f59e0b" />
          <ellipse cx="16.8" cy="18.2" rx="4.4" ry="2.8" fill="#fef3c7" />
          {/* Round ears */}
          <circle cx="13" cy="11.6" r="1.75" fill="#d97706" />
          <circle cx="13" cy="11.6" r="0.95" fill="#fbcfe8" />
          <circle cx="19.6" cy="11.4" r="1.75" fill="#d97706" />
          <circle cx="19.6" cy="11.4" r="0.95" fill="#fbcfe8" />
          {/* Puffy rosy cheeks */}
          <circle cx="14.2" cy="16.4" r="1.35" fill="#fda4af" opacity="0.7" />
          <circle cx="20.4" cy="16.4" r="1.35" fill="#fda4af" opacity="0.7" />
          {/* Eyes & tiny nose */}
          {isSleeping || blinking ? (
            <>
              <path d="M15.1 14.7 Q15.8 15.2 16.5 14.7" stroke="#1c1917" strokeWidth="0.75" strokeLinecap="round" />
              <path d="M18.4 14.7 Q19.1 15.2 19.8 14.7" stroke="#1c1917" strokeWidth="0.75" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="15.8" cy="14.6" r="0.8" fill="#1c1917" />
              <circle cx="19.1" cy="14.6" r="0.8" fill="#1c1917" />
            </>
          )}
          <circle cx="17.6" cy="15.9" r="0.65" fill="#fb7185" />
          <MoodAccessory mood={mood} eyeX={17.4} eyeY={14.6} />
        </g>
      </svg>
    );
  }

  // Tropical emerald-gold jungle bird (`צוף`)
  const wingFlap = moving ? Math.sin(phase * 3.4) * 5.2 : isMusic ? Math.sin(phase * 2) * 2 : -2.8;
  return (
    <svg width="48" height="42" viewBox="0 0 32 26" fill="none" aria-hidden="true">
      {isMusic && <FloatingNotesSvg phase={phase} />}
      {isSleeping && <FloatingZzzSvg phase={phase} />}
      <ellipse cx="15.5" cy="23.4" rx="5.8" ry="1.1" fill="#062018" opacity="0.18" />
      {!moving && (
        <g stroke="#92400e" strokeWidth="1.1" strokeLinecap="round">
          <line x1="14.4" y1="18.6" x2="14" y2="23.2" />
          <line x1="17.2" y1="18.6" x2="17.4" y2="23.2" />
        </g>
      )}
      <path d="M9.5 16.6 L2.4 13.8 L4.6 17.5 L2.8 19.3 L9.8 18 Z" fill="#059669" />
      <g transform={`translate(0, ${-bob.toFixed(2)})`}>
        <ellipse cx="15.5" cy="16.2" rx="6.2" ry="3.6" fill="#10b981" />
        <ellipse cx="16.6" cy="17.6" rx="3.8" ry="1.6" fill="#fef3c7" />
        <path
          d={`M11.6 15.6 Q14.4 ${7.8 - wingFlap} 19.8 ${11.4 - wingFlap * 0.75} Q15.6 16.6 11.6 15.6 Z`}
          fill="#047857"
        />
        <path
          d={`M12.6 15.4 Q14.8 ${9.8 - wingFlap * 0.7} 18.6 ${12.2 - wingFlap * 0.6}`}
          stroke="#facc15"
          strokeWidth="1"
          strokeLinecap="round"
        />
        <circle cx="21.4" cy="13.4" r="2.9" fill="#34d399" />
        <polygon points="24.1,12.7 28,13.6 24.1,14.6" fill="#f59e0b" />
        {isSleeping || blinking ? (
          <path d="M21.4 13.1 Q22.2 13.7 23 13.1" stroke="#0f172a" strokeWidth="0.7" strokeLinecap="round" />
        ) : (
          <circle cx="22.3" cy="12.9" r="0.68" fill="#0f172a" />
        )}
        <MoodAccessory mood={mood} eyeX={21.9} eyeY={12.9} />
      </g>
    </svg>
  );
}

class PetSpriteBoundary extends Component<
  { fallbackEmoji: string; petKey: string; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(prevProps: { petKey: string }) {
    if (prevProps.petKey !== this.props.petKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (this.state.failed) {
      return (
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/90 dark:bg-neutral-900/90 border border-neutral-300 dark:border-white/20 text-xl leading-none shadow-sm"
        >
          {this.props.fallbackEmoji || '🐾'}
        </span>
      );
    }
    return this.props.children;
  }
}

/**
 * Helpful Blue Mail Bird carrying a crisp envelope beside `דואר` when unreadCount > 0.
 * Tapping the bird directly opens the Inbox right away.
 */
function MailBirdSvg({ phase }: { phase: number }) {
  const wing = Math.sin(phase * 3.8) * 2.2 - 1.2;
  const bob = Math.sin(phase * 2.2) * 0.6;
  return (
    <svg width="42" height="36" viewBox="0 0 32 28" fill="none" aria-hidden="true">
      <g transform={`translate(0, ${bob.toFixed(2)})`}>
        {/* Tail */}
        <path d="M8.5 14 L2 11.4 L4 15 L2.4 16.5 L9 15.4 Z" fill="#0284c7" />
        {/* Body */}
        <ellipse cx="15" cy="14.2" rx="6" ry="3.6" fill="#0ea5e9" />
        <ellipse cx="16.2" cy="15.5" rx="3.4" ry="1.6" fill="#e0f2fe" />
        {/* Wing */}
        <path
          d={`M11.6 13.4 Q14.2 ${6.8 - wing} 19 ${10.5 - wing * 0.65} Q15 14.2 11.6 13.4 Z`}
          fill="#0369a1"
        />
        {/* Head */}
        <circle cx="21" cy="11.6" r="2.8" fill="#38bdf8" />
        <circle cx="21.9" cy="11.1" r="0.65" fill="#0f172a" />
        {/* Beak */}
        <polygon points="23.5,11 26.8,11.8 23.5,12.6" fill="#f59e0b" />
        {/* Crisp envelope carried gently in beak */}
        <g transform="translate(21.5, 13.2) rotate(-6)">
          <rect x="0" y="0" width="9.5" height="6.8" rx="1.2" fill="#fefce8" stroke="#0f5e43" strokeWidth="0.9" />
          <path d="M0.6 0.8 L4.75 4 L8.9 0.8" stroke="#0f5e43" strokeWidth="0.85" fill="none" />
          <circle cx="4.75" cy="3.6" r="1.15" fill="#f43f5e" />
        </g>
        {/* Perched feet */}
        <g stroke="#92400e" strokeWidth="1" strokeLinecap="round">
          <line x1="13.8" y1="17.6" x2="13.4" y2="21.5" />
          <line x1="16.4" y1="17.6" x2="16.6" y2="21.5" />
        </g>
      </g>
    </svg>
  );
}

export interface JungleCrittersBarProps {
  visible?: boolean;
  petId?: CompanionPetId | string;
  feedSignal?: number;
  audioPlaying?: boolean;
  subsiteMood?: 'cozy' | 'nightlife' | 'default';
  unreadCount?: number;
  onOpenInbox?: () => void;
  onCatchReward?: (petNameHe: string, treatLabelHe: string, xpAmount: number, combo: number) => void;
  ambientContext?: AmbientCritterContext;
  onAnimalInteract?: (animalNameHe: string, action: 'pet' | 'feed', xpAmount: number) => void;
}

/**
 * Unified single-companion dock overlay:
 * - Strictly ONE chosen companion walking/flying neatly along the open edge above the bottom dock.
 * - Passive moods react to music/audio, subsite (Literature cozy / Nightlife shades), late night sleepy, and likes/tasks happy hops.
 * - Helpful clickable blue Mail Bird lands neatly beside `דואר` carrying an envelope whenever unreadCount > 0.
 * - Active Play Toss lets users throw a mango or ball for the pet to chase, jump/swoop after, with sparkles, combo & XP.
 */
export function JungleCrittersBar({
  visible = true,
  petId = 'dog',
  feedSignal = 0,
  audioPlaying = false,
  subsiteMood = 'default',
  unreadCount = 0,
  onOpenInbox,
  onCatchReward,
  ambientContext,
}: JungleCrittersBarProps) {
  const safePetId = normalizeCompanionPetId(petId);
  const activeSpec = getCompanionPetSpec(safePetId);

  const [dockHeight, setDockHeight] = useState<number>(() => measureActiveBottomDockHeight());
  const [mailAnchor, setMailAnchor] = useState<MailAnchor>(() => measureMailAnchor(measureActiveBottomDockHeight()));
  const [reducedMotion, setReducedMotion] = useState(false);

  // Pet physics & animation state
  const [petRender, setPetRender] = useState({
    xPct: 22,
    dir: 1 as 1 | -1,
    hopY: 0,
    phase: 0,
    moving: false,
    happy: false,
  });
  const [thrown, setThrown] = useState<ThrownTreatState | null>(null);
  const [sparkles, setSparkles] = useState<SparkleParticle[]>([]);
  const [badges, setBadges] = useState<FloatingBadge[]>([]);
  const [mailPhase, setMailPhase] = useState(0);

  const petRef = useRef({
    xPct: 22,
    dir: 1 as 1 | -1,
    hopY: 0,
    vy: 0,
    phase: 0,
    mode: 'pause' as 'walk' | 'pause' | 'chase' | 'happy',
    modeEndsAt: performance.now() + 6500,
    happyEndsAt: 0,
    combo: 0,
    lastCatchAt: 0,
  });
  const thrownRef = useRef<ThrownTreatState | null>(null);
  const sparklesRef = useRef<SparkleParticle[]>([]);
  const badgesRef = useRef<FloatingBadge[]>([]);
  const hadSparklesRef = useRef(false);
  const hadBadgesRef = useRef(false);
  const reducedMotionTimersRef = useRef<number[]>([]);
  const idCounterRef = useRef(1);
  const ambientRef = useRef(ambientContext);
  const petIdRef = useRef<CompanionPetId>(safePetId);
  const onCatchRef = useRef(onCatchReward);
  const reducedMotionRef = useRef(false);
  ambientRef.current = ambientContext;
  petIdRef.current = safePetId;
  onCatchRef.current = onCatchReward;

  const isReducedMotion = reducedMotion || Boolean(ambientContext?.reducedMotion);
  reducedMotionRef.current = isReducedMotion;

  // Detect reduced motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Dynamically measure bottom dock height & `דואר` button position
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateLayout = () => {
      const dh = measureActiveBottomDockHeight();
      setDockHeight(dh);
      setMailAnchor(measureMailAnchor(dh));
    };
    updateLayout();
    window.addEventListener('resize', updateLayout, { passive: true });
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateLayout);
      document.querySelectorAll<HTMLElement>('[data-bottom-dock]').forEach((el) => observer?.observe(el));
    }
    const timer = window.setInterval(updateLayout, 2500);
    return () => {
      window.removeEventListener('resize', updateLayout);
      observer?.disconnect();
      window.clearInterval(timer);
    };
  }, [visible, unreadCount]);

  const spawnBurst = (xPct: number, yPx: number, label?: string) => {
    const colors = ['#34d399', '#f59e0b', '#fde68a', '#10b981', '#ffffff'];
    for (let i = 0; i < 9; i += 1) {
      const angle = (Math.PI * 2 * i) / 9 + (Math.random() - 0.5) * 0.4;
      const speed = 32 + Math.random() * 44;
      sparklesRef.current.push({
        id: idCounterRef.current++,
        x: xPct,
        y: yPx,
        vx: Math.cos(angle) * speed * 0.14,
        vy: Math.sin(angle) * speed + 24,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 0.72 + Math.random() * 0.28,
        size: 3 + Math.random() * 2.5,
      });
    }
    if (label) {
      badgesRef.current.push({
        id: idCounterRef.current++,
        x: xPct,
        y: yPx + 20,
        text: label,
        life: 0,
      });
    }
  };

  const scheduleReducedCleanup = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      reducedMotionTimersRef.current = reducedMotionTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    reducedMotionTimersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      reducedMotionTimersRef.current.forEach((id) => window.clearTimeout(id));
      reducedMotionTimersRef.current = [];
    };
  }, []);

  const triggerHappyHop = () => {
    const p = petRef.current;
    p.happyEndsAt = performance.now() + 2100;
    p.mode = 'happy';
    p.modeEndsAt = p.happyEndsAt;
    p.vy = Math.max(p.vy, 72);
    spawnBurst(p.xPct, Math.max(10, p.hopY + 12));
    if (reducedMotionRef.current) {
      setPetRender((prev) => ({ ...prev, happy: true }));
      scheduleReducedCleanup(() => {
        setPetRender((prev) => ({ ...prev, happy: false }));
      }, 1200);
    }
  };

  const launchPlayToss = (treat: 'mango' | 'toy') => {
    const p = petRef.current;
    if (reducedMotionRef.current) {
      const now = performance.now();
      const prevCombo = now - p.lastCatchAt < COMBO_RESET_MS ? p.combo : 0;
      const nextCombo = Math.min(10, prevCombo + 1);
      p.combo = nextCombo;
      p.lastCatchAt = now;
      const xp = nextCombo >= 3 ? 12 : 8;
      addPetXp(xp);
      const label = nextCombo > 1 ? `קומבו x${nextCombo}! +${xp} XP` : `+${xp} XP 🎉`;
      const treatLabel = treat === 'mango' ? 'מנגו' : 'כדור';
      const petName = getCompanionPetSpec(petIdRef.current).nameHe.split(' · ')[0];
      onCatchRef.current?.(petName, treatLabel, xp, nextCombo);
      const badgeId = idCounterRef.current++;
      setBadges((prev) => [...prev, { id: badgeId, x: p.xPct, y: 34, text: label, life: 0 }]);
      setPetRender((prev) => ({ ...prev, happy: true }));
      scheduleReducedCleanup(() => {
        setBadges((prev) => prev.filter((b) => b.id !== badgeId));
        setPetRender((prev) => ({ ...prev, happy: false }));
      }, 1300);
      return;
    }

    const minX = 12;
    const maxX = window.innerWidth < 768 ? 72 : 42;
    const startX = Math.max(minX, Math.min(maxX, p.xPct < (minX + maxX) / 2 ? maxX - 2 : minX + 2));
    let targetX = minX + Math.random() * (maxX - minX);
    if (Math.abs(targetX - p.xPct) < 8) {
      targetX = p.xPct < (minX + maxX) / 2 ? Math.min(maxX, p.xPct + 14) : Math.max(minX, p.xPct - 14);
    }
    const toss: ThrownTreatState = {
      id: idCounterRef.current++,
      treat,
      startX,
      targetX,
      x: startX,
      y: 26,
      startTime: performance.now(),
      durationMs: 1150,
      rotDeg: 0,
    };
    thrownRef.current = toss;
    setThrown(toss);
    p.mode = 'chase';
    p.dir = targetX >= p.xPct ? 1 : -1;
  };

  const triggerCuddleHearts = () => {
    const p = petRef.current;
    p.happyEndsAt = performance.now() + 2200;
    p.mode = 'happy';
    p.modeEndsAt = p.happyEndsAt;
    p.vy = Math.max(p.vy, 78);
    if (reducedMotionRef.current) {
      const badgeId = idCounterRef.current++;
      setBadges((prev) => [...prev, { id: badgeId, x: p.xPct, y: 34, text: 'ליטוף ❤️', life: 0 }]);
      setPetRender((prev) => ({ ...prev, happy: true }));
      scheduleReducedCleanup(() => {
        setBadges((prev) => prev.filter((b) => b.id !== badgeId));
        setPetRender((prev) => ({ ...prev, happy: false }));
      }, 1200);
      return;
    }
    const heartEmojis = ['❤️', '💖', '💕', '❤️', '💗'];
    for (let i = 0; i < 6; i += 1) {
      sparklesRef.current.push({
        id: idCounterRef.current++,
        x: p.xPct + (Math.random() - 0.5) * 4,
        y: Math.max(18, p.hopY + 20) + Math.random() * 8,
        vx: (Math.random() - 0.5) * 6,
        vy: 34 + Math.random() * 24,
        color: '#f43f5e',
        life: 0,
        maxLife: 1.05 + Math.random() * 0.35,
        size: 13 + Math.random() * 4,
        emoji: heartEmojis[i % heartEmojis.length],
      });
    }
    badgesRef.current.push({
      id: idCounterRef.current++,
      x: p.xPct,
      y: Math.max(24, p.hopY + 34),
      text: 'ליטוף ❤️',
      life: 0,
    });
  };

  // Always keep event subscriptions active so actions triggered alongside showing the pet never get missed
  useEffect(() => {
    return subscribePetHappyHop(triggerHappyHop);
  }, []);

  useEffect(() => {
    return subscribePetCuddle(triggerCuddleHearts);
  }, []);

  useEffect(() => {
    return subscribePetPlayToss((detail) => launchPlayToss(detail.treat));
  }, []);

  // Backward-compatible feedSignal prop
  useEffect(() => {
    if (!feedSignal || !visible) return;
    launchPlayToss(feedSignal % 2 === 0 ? 'toy' : 'mango');
  }, [feedSignal, visible]);

  // Keep pet cleanly within viewport bounds whenever switching pets
  useEffect(() => {
    const p = petRef.current;
    const minX = 9;
    const maxX = typeof window !== 'undefined' && window.innerWidth < 768 ? 72 : 42;
    p.xPct = Math.max(minX, Math.min(maxX, p.xPct));
    p.hopY = Math.max(0, Math.min(48, p.hopY));
    setPetRender((prev) => ({
      ...prev,
      xPct: p.xPct,
      hopY: p.hopY,
    }));
  }, [safePetId]);

  // Mail bird wing animation when unreadCount > 0
  useEffect(() => {
    if (unreadCount <= 0 || isReducedMotion) return;
    let rafId = 0;
    let last = performance.now();
    const loop = (now: number) => {
      if (now - last >= 55) {
        last = now;
        setMailPhase((ph) => ph + 0.14);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [unreadCount, isReducedMotion]);

  // Main lightweight animation loop (strictly 1 pet + optional toss/sparkles, ~28fps cap)
  useEffect(() => {
    if (!visible || isReducedMotion) return;
    let rafId = 0;
    let lastTime = performance.now();
    let lastRender = lastTime;

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      const p = petRef.current;
      const isFlyer = isFlyingCompanionPet(petIdRef.current);
      const isNightSleep =
        ambientRef.current?.dayPhase === 'night' && subsiteMood === 'default' && !audioPlaying;
      const minX = 9;
      const maxX = window.innerWidth < 768 ? 72 : 42;

      // Gravity for hop / jump / swoop (clamped so flying pets never escape the viewport)
      if (p.hopY > 0 || p.vy !== 0) {
        p.vy -= GRAVITY * dt;
        p.hopY += p.vy * dt;
        if (p.hopY > 54) {
          p.hopY = 54;
          p.vy = Math.min(p.vy, 0);
        }
        if (p.hopY <= 0) {
          p.hopY = 0;
          p.vy = 0;
        }
      }

      // Active thrown treat physics & pet chasing
      const t = thrownRef.current;
      if (t) {
        const progress = Math.min(1, (now - t.startTime) / t.durationMs);
        t.x = t.startX + (t.targetX - t.startX) * progress;
        t.y = Math.max(4, Math.sin(progress * Math.PI) * 54 + (1 - progress) * 14);
        t.rotDeg = progress * (t.treat === 'toy' ? 420 : 210);

        // Sprint / swoop pet smoothly toward the treat
        const dx = t.x - p.xPct;
        p.dir = dx >= 0 ? 1 : -1;
        const chaseSpeed = isFlyer ? 26 : 22;
        if (Math.abs(dx) > 1.2) {
          p.xPct += Math.sign(dx) * Math.min(Math.abs(dx), chaseSpeed * dt);
        }
        p.xPct = Math.max(minX, Math.min(maxX, p.xPct));

        // Jump or swoop cleanly to intercept without leaving bounds
        if (progress > 0.58 && p.hopY < 4) {
          p.vy = isFlyer ? 112 : 94;
        }
        p.phase += dt * 11;

        const caught =
          progress >= 0.94 ||
          (progress > 0.65 && Math.abs(t.x - p.xPct) < 4.5 && Math.abs(t.y - p.hopY) < 28);
        if (caught) {
          const prevCombo = now - p.lastCatchAt < COMBO_RESET_MS ? p.combo : 0;
          const nextCombo = Math.min(10, prevCombo + 1);
          p.combo = nextCombo;
          p.lastCatchAt = now;
          const xp = nextCombo >= 3 ? 12 : 8;
          addPetXp(xp);
          const label = nextCombo > 1 ? `קומבו x${nextCombo}! +${xp} XP` : `+${xp} XP 🎉`;
          spawnBurst(p.xPct, Math.max(12, Math.min(44, p.hopY + 12)), label);
          const treatLabel = t.treat === 'mango' ? 'מנגו' : 'כדור';
          const petName = getCompanionPetSpec(petIdRef.current).nameHe.split(' · ')[0];
          onCatchRef.current?.(petName, treatLabel, xp, nextCombo);

          thrownRef.current = null;
          p.happyEndsAt = now + 2200;
          p.mode = 'happy';
          p.modeEndsAt = p.happyEndsAt;
        }
      } else {
        // Passive calm movement
        if (now >= p.modeEndsAt) {
          if (isNightSleep) {
            p.mode = 'pause';
            p.modeEndsAt = now + 14000;
          } else if (Math.random() < 0.48) {
            p.mode = 'walk';
            if (Math.random() < 0.45) p.dir = p.dir === 1 ? -1 : 1;
            p.modeEndsAt = now + 4500 + Math.random() * 4500;
          } else {
            p.mode = 'pause';
            p.modeEndsAt = now + 7500 + Math.random() * 7500;
          }
        }

        if (p.mode === 'happy') {
          if (p.hopY === 0 && now < p.happyEndsAt - 500) {
            p.vy = 66;
          }
          p.phase += dt * 7.5;
        } else if (p.mode === 'walk') {
          const speed = isFlyer ? 1.55 : petIdRef.current === 'cat' ? 0.9 : 1.15;
          p.xPct += p.dir * speed * dt;
          if (p.xPct <= minX) {
            p.xPct = minX;
            p.dir = 1;
          } else if (p.xPct >= maxX) {
            p.xPct = maxX;
            p.dir = -1;
          }
          p.phase += dt * 4.6;
        } else {
          p.phase += dt * (audioPlaying ? 2.8 : 1.35);
        }
      }

      // Advance sparkle bursts
      if (sparklesRef.current.length > 0) {
        sparklesRef.current = sparklesRef.current
          .map((s) => ({
            ...s,
            life: s.life + dt,
            x: s.x + s.vx * dt,
            y: s.y + s.vy * dt,
            vy: s.vy - 95 * dt,
          }))
          .filter((s) => s.life < s.maxLife);
      }

      // Advance floating combo badges
      if (badgesRef.current.length > 0) {
        badgesRef.current = badgesRef.current
          .map((b) => ({
            ...b,
            life: b.life + dt,
            y: b.y + 18 * dt,
          }))
          .filter((b) => b.life < 1.35);
      }

      if (now - lastRender >= 36) {
        lastRender = now;
        setPetRender({
          xPct: p.xPct,
          dir: p.dir,
          hopY: p.hopY,
          phase: p.phase,
          moving: p.mode === 'walk' || p.mode === 'chase',
          happy: now < p.happyEndsAt,
        });
        setThrown(thrownRef.current ? { ...thrownRef.current } : null);
        if (sparklesRef.current.length > 0 || hadSparklesRef.current) {
          hadSparklesRef.current = sparklesRef.current.length > 0;
          setSparkles([...sparklesRef.current]);
        }
        if (badgesRef.current.length > 0 || hadBadgesRef.current) {
          hadBadgesRef.current = badgesRef.current.length > 0;
          setBadges([...badgesRef.current]);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [visible, isReducedMotion, audioPlaying, subsiteMood]);

  // Compute current passive mood
  const activeMood: CompanionMoodId = petRender.happy
    ? 'happy'
    : subsiteMood === 'nightlife'
      ? 'nightlife'
      : subsiteMood === 'cozy'
        ? 'cozy'
        : audioPlaying
          ? 'music'
          : ambientContext?.dayPhase === 'night'
            ? 'sleepy'
            : 'calm';

  const petLabel = activeSpec.nameHe;

  return (
    <>
      {/* ── 1. SINGLE CHOSEN DOCK COMPANION + PLAY TOSS + SPARKLES ── */}
      {visible && (
        <div
          aria-hidden="true"
          style={{ bottom: `${dockHeight - 2}px` }}
          className="fixed left-0 right-0 h-[50px] z-[35] pointer-events-none select-none overflow-visible"
        >
          {/* Active Pet */}
          <div
            title={petLabel}
            data-active-companion={safePetId}
            style={{
              left: `${petRender.xPct.toFixed(2)}%`,
              transform: `translate(-50%, ${-petRender.hopY.toFixed(1)}px) scaleX(${
                activeMood === 'sleepy' && !petRender.moving ? 1 : petRender.dir
              })`,
            }}
            className="absolute bottom-0 drop-shadow-[0_3px_6px_rgba(6,24,18,0.38)]"
          >
            <PetSpriteBoundary fallbackEmoji={activeSpec.emoji} petKey={safePetId}>
              <SinglePetSvg
                petId={safePetId}
                phase={petRender.phase}
                mood={activeMood}
                moving={petRender.moving}
              />
            </PetSpriteBoundary>
          </div>

          {/* Active Thrown Mango / Toy */}
          {thrown && (
            <div
              style={{
                left: `${thrown.x.toFixed(2)}%`,
                bottom: `${thrown.y.toFixed(1)}px`,
                transform: `translate(-50%, 0) rotate(${thrown.rotDeg.toFixed(0)}deg)`,
              }}
              className="absolute text-xl leading-none drop-shadow-md"
            >
              {thrown.treat === 'mango' ? '🥭' : '🎾'}
            </div>
          )}

          {/* Cheerful Catch Sparkles & Petting Hearts */}
          {sparkles.map((s) =>
            s.emoji ? (
              <span
                key={s.id}
                style={{
                  left: `${s.x.toFixed(2)}%`,
                  bottom: `${s.y.toFixed(1)}px`,
                  fontSize: `${s.size}px`,
                  opacity: Math.max(0, 1 - s.life / s.maxLife),
                  transform: 'translateX(-50%)',
                }}
                className="absolute leading-none select-none"
              >
                {s.emoji}
              </span>
            ) : (
              <span
                key={s.id}
                style={{
                  left: `${s.x.toFixed(2)}%`,
                  bottom: `${s.y.toFixed(1)}px`,
                  width: `${s.size}px`,
                  height: `${s.size}px`,
                  backgroundColor: s.color,
                  opacity: Math.max(0, 1 - s.life / s.maxLife),
                }}
                className="absolute rounded-full"
              />
            ),
          )}

          {/* Floating Combo / XP Reward Pill */}
          {badges.map((b) => (
            <span
              key={b.id}
              style={{
                left: `${b.x.toFixed(2)}%`,
                bottom: `${b.y.toFixed(1)}px`,
                transform: 'translateX(-50%)',
                opacity: Math.max(0, 1 - b.life / 1.35),
              }}
              className="absolute px-2 py-0.5 rounded-full bg-[#09231a]/95 border border-amber-400/55 text-[10px] font-extrabold text-amber-200 whitespace-nowrap shadow-md"
            >
              {b.text}
            </span>
          ))}
        </div>
      )}

      {/* ── 2. HELPFUL BLUE MAIL BIRD (Lands neatly beside `דואר` ONLY when unreadCount > 0) ── */}
      {unreadCount > 0 && mailAnchor.visible && (
        <button
          type="button"
          onClick={() => onOpenInbox?.()}
          style={{
            left: `${mailAnchor.xPx.toFixed(1)}px`,
            bottom: `${mailAnchor.bottomPx.toFixed(1)}px`,
            transform: 'translateX(-50%)',
          }}
          aria-label={`יש לך ${unreadCount} הודעות חדשות — לחץ לפתיחת הדואר`}
          title={`ציפור הדואר: ${unreadCount} הודעות או תגובות חדשות`}
          className="fixed z-[42] cursor-pointer pointer-events-auto group transition-transform hover:-translate-y-0.5 active:scale-95"
        >
          <span className="relative block drop-shadow-[0_2px_5px_rgba(3,105,161,0.35)]">
            <MailBirdSvg phase={mailPhase} />
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 border border-white text-[9px] font-extrabold text-white leading-none flex items-center justify-center tabular-nums shadow-xs"
            >
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          </span>
        </button>
      )}
    </>
  );
}

/**
 * Clean top-edge 2px reading progress line.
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
      className="fixed top-0 inset-x-0 h-[2.5px] z-[65] pointer-events-none bg-transparent"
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
