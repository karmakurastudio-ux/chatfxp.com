import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useLocale } from '../../core/locale/LocaleContext';

const ITEM_HEIGHT = 40;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS; // 200px
const PAD_Y = ITEM_HEIGHT * Math.floor(VISIBLE_ITEMS / 2); // 80px

const MONTHS_HE = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
] as const;

const MONTHS_EN_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTHS_EN_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function getDaysInMonth(year: number, month1Based: number): number {
  return new Date(year, month1Based, 0).getDate();
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function parseIsoDate(
  iso: string | undefined | null,
  minYear: number,
  maxYear: number,
): { year: number; month: number; day: number } | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [yStr, mStr, dStr] = iso.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (y < minYear || y > maxYear || m < 1 || m > 12) return null;
  const maxD = getDaysInMonth(y, m);
  if (d < 1 || d > maxD) return null;
  return { year: y, month: m, day: d };
}

interface WheelOption<T extends number> {
  value: T;
  label: string;
  ariaLabel?: string;
}

interface WheelColumnProps<T extends number> {
  label: string;
  options: WheelOption<T>[];
  selectedValue: T;
  onSelect: (value: T) => void;
}

function WheelColumn<T extends number>({
  label,
  options,
  selectedValue,
  onSelect,
}: WheelColumnProps<T>) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const isProgrammaticRef = useRef(false);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startY: number;
    startScrollTop: number;
    moved: boolean;
  } | null>(null);

  const selectedIndex = useMemo(() => {
    const idx = options.findIndex((o) => o.value === selectedValue);
    return idx >= 0 ? idx : 0;
  }, [options, selectedValue]);

  // Sync scroll position when selectedValue or options length changes externally
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 1) {
      isProgrammaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'auto' });
      const t = window.setTimeout(() => {
        isProgrammaticRef.current = false;
      }, 60);
      return () => window.clearTimeout(t);
    }
  }, [selectedIndex, options.length]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const commitFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || options.length === 0) return;
    const rawIdx = Math.round(el.scrollTop / ITEM_HEIGHT);
    const clampedIdx = Math.max(0, Math.min(options.length - 1, rawIdx));
    const opt = options[clampedIdx];
    if (opt && opt.value !== selectedValue) {
      onSelect(opt.value);
    }
  }, [options, selectedValue, onSelect]);

  const handleScroll = useCallback(() => {
    if (isProgrammaticRef.current) return;
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      commitFromScroll();
    }, 85);
  }, [commitFromScroll]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clampedIdx = Math.max(0, Math.min(options.length - 1, idx));
      const el = scrollerRef.current;
      const opt = options[clampedIdx];
      if (!opt) return;
      if (el) {
        el.scrollTo({ top: clampedIdx * ITEM_HEIGHT, behavior: 'smooth' });
      }
      if (opt.value !== selectedValue) {
        onSelect(opt.value);
      }
    },
    [options, selectedValue, onSelect],
  );

  // Desktop mouse click-and-drag scrolling (touch stays 100% native)
  const handlePointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
      moved: false,
    };
  }, []);

  const handlePointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const el = scrollerRef.current;
    if (!drag || !drag.active || !el) return;
    const deltaY = e.clientY - drag.startY;
    if (!drag.moved && Math.abs(deltaY) > 4) {
      drag.moved = true;
      el.setPointerCapture(drag.pointerId);
    }
    if (drag.moved) {
      el.scrollTop = drag.startScrollTop - deltaY;
    }
  }, []);

  const handlePointerUpOrCancel = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      const el = scrollerRef.current;
      if (!drag || !drag.active) return;
      const didMove = drag.moved;
      dragStateRef.current = null;
      if (didMove && el) {
        try {
          if (el.hasPointerCapture(e.pointerId)) {
            el.releasePointerCapture(e.pointerId);
          }
        } catch {
          // ignore
        }
        const snappedIdx = Math.max(
          0,
          Math.min(options.length - 1, Math.round(el.scrollTop / ITEM_HEIGHT)),
        );
        scrollToIndex(snappedIdx);
      }
    },
    [options.length, scrollToIndex],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(selectedIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(selectedIndex - 1);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        scrollToIndex(selectedIndex + 5);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollToIndex(selectedIndex - 5);
      }
    },
    [selectedIndex, scrollToIndex],
  );

  return (
    <div className="flex-1 min-w-0 flex flex-col items-center">
      <div
        ref={scrollerRef}
        role="listbox"
        tabIndex={0}
        aria-label={label}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onKeyDown={handleKeyDown}
        className="w-full overflow-y-auto no-scrollbar select-none cursor-grab active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--theme-accent)]/50 rounded-xl"
        style={{
          height: `${WHEEL_HEIGHT}px`,
          scrollSnapType: 'y mandatory',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div style={{ paddingTop: `${PAD_Y}px`, paddingBottom: `${PAD_Y}px` }}>
          {options.map((opt, idx) => {
            const isSelected = opt.value === selectedValue;
            const distance = Math.abs(idx - selectedIndex);
            const opacityClass = isSelected
              ? 'opacity-100 font-extrabold text-slate-950 dark:text-white scale-105'
              : distance === 1
                ? 'opacity-65 font-semibold text-slate-700 dark:text-slate-300'
                : 'opacity-35 font-medium text-slate-500 dark:text-slate-400';

            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                aria-label={opt.ariaLabel || opt.label}
                onClick={() => scrollToIndex(idx)}
                className={`w-full flex items-center justify-center text-sm transition-[opacity,transform,color] duration-150 cursor-pointer ${opacityClass}`}
                style={{
                  height: `${ITEM_HEIGHT}px`,
                  scrollSnapAlign: 'center',
                }}
              >
                <span className="truncate px-1">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export interface WheelDatePickerProps {
  id?: string;
  /** ISO date string YYYY-MM-DD (or empty string if not yet chosen) */
  value: string;
  onChange: (isoDate: string) => void;
  minYear?: number;
  maxYear?: number;
  className?: string;
}

export function WheelDatePicker({
  id,
  value,
  onChange,
  minYear = 1930,
  maxYear = new Date().getFullYear() - 13,
  className = '',
}: WheelDatePickerProps) {
  const { lang, dir } = useLocale();
  const isHebrew = lang === 'he';

  const safeMaxYear = Math.max(minYear, maxYear);
  const defaultYear = Math.min(safeMaxYear, Math.max(minYear, 1998));

  const parsed = useMemo(
    () => parseIsoDate(value, minYear, safeMaxYear),
    [value, minYear, safeMaxYear],
  );

  const activeYear = parsed?.year ?? defaultYear;
  const activeMonth = parsed?.month ?? 6;
  const activeDay = parsed?.day ?? 15;

  const daysInActiveMonth = useMemo(
    () => getDaysInMonth(activeYear, activeMonth),
    [activeYear, activeMonth],
  );

  const dayOptions = useMemo<WheelOption<number>[]>(
    () =>
      Array.from({ length: daysInActiveMonth }, (_, i) => {
        const d = i + 1;
        return { value: d, label: String(d) };
      }),
    [daysInActiveMonth],
  );

  const monthOptions = useMemo<WheelOption<number>[]>(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const m = i + 1;
        return {
          value: m,
          label: isHebrew ? MONTHS_HE[i] : MONTHS_EN_SHORT[i],
          ariaLabel: isHebrew ? MONTHS_HE[i] : MONTHS_EN_FULL[i],
        };
      }),
    [isHebrew],
  );

  const yearOptions = useMemo<WheelOption<number>[]>(() => {
    const list: WheelOption<number>[] = [];
    for (let y = safeMaxYear; y >= minYear; y -= 1) {
      list.push({ value: y, label: String(y) });
    }
    return list;
  }, [minYear, safeMaxYear]);

  const emitDate = useCallback(
    (nextYear: number, nextMonth: number, nextDay: number) => {
      const maxD = getDaysInMonth(nextYear, nextMonth);
      const clampedDay = Math.max(1, Math.min(maxD, nextDay));
      onChange(`${nextYear}-${pad2(nextMonth)}-${pad2(clampedDay)}`);
    },
    [onChange],
  );

  const handleDayChange = useCallback(
    (d: number) => emitDate(activeYear, activeMonth, d),
    [activeYear, activeMonth, emitDate],
  );

  const handleMonthChange = useCallback(
    (m: number) => emitDate(activeYear, m, activeDay),
    [activeYear, activeDay, emitDate],
  );

  const handleYearChange = useCallback(
    (y: number) => emitDate(y, activeMonth, activeDay),
    [activeMonth, activeDay, emitDate],
  );

  const formattedPreview = useMemo(() => {
    if (!parsed) {
      return isHebrew ? 'גלול לבחירת תאריך לידה' : 'Scroll to pick birth date';
    }
    const monthName = isHebrew
      ? MONTHS_HE[parsed.month - 1]
      : MONTHS_EN_FULL[parsed.month - 1];
    return isHebrew
      ? `${parsed.day} ב${monthName} ${parsed.year}`
      : `${monthName} ${parsed.day}, ${parsed.year}`;
  }, [parsed, isHebrew]);

  const dayColumn = (
    <WheelColumn
      key="day"
      label={isHebrew ? 'יום' : 'Day'}
      options={dayOptions}
      selectedValue={Math.min(activeDay, daysInActiveMonth)}
      onSelect={handleDayChange}
    />
  );

  const monthColumn = (
    <WheelColumn
      key="month"
      label={isHebrew ? 'חודש' : 'Month'}
      options={monthOptions}
      selectedValue={activeMonth}
      onSelect={handleMonthChange}
    />
  );

  const yearColumn = (
    <WheelColumn
      key="year"
      label={isHebrew ? 'שנה' : 'Year'}
      options={yearOptions}
      selectedValue={activeYear}
      onSelect={handleYearChange}
    />
  );

  return (
    <div
      id={id}
      dir={dir}
      className={`rounded-2xl bg-[#f8faf8] dark:bg-[#0d221c] border border-[#d6e2da] dark:border-[#1e3d32] px-3 pt-2.5 pb-2 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 pb-1.5 px-1">
        <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
          {formattedPreview}
        </span>
        {parsed && (
          <span
            dir="ltr"
            className="text-[10.5px] font-mono font-semibold px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/10 text-slate-700 dark:text-slate-200"
          >
            {value}
          </span>
        )}
      </div>

      {/* Column Labels */}
      <div className="flex items-center gap-1 pb-1 select-none">
        {(isHebrew
          ? ['יום', 'חודש', 'שנה']
          : ['Month', 'Day', 'Year']
        ).map((colLabel) => (
          <span
            key={colLabel}
            className="flex-1 text-center text-[10.5px] font-bold text-slate-500 dark:text-slate-400"
          >
            {colLabel}
          </span>
        ))}
      </div>

      <div className="relative overflow-hidden rounded-xl" style={{ height: `${WHEEL_HEIGHT}px` }}>
        {/* Centered Selection Highlight Band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 z-10 rounded-xl border-y"
          style={{
            top: `${PAD_Y}px`,
            height: `${ITEM_HEIGHT}px`,
            borderColor: 'color-mix(in srgb, var(--theme-accent) 45%, transparent)',
            backgroundColor: 'color-mix(in srgb, var(--theme-accent) 10%, transparent)',
          }}
        />

        {/* Top Fade Mask (Zero Blur) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-16 bg-gradient-to-b from-[#f8faf8] via-[#f8faf8]/80 to-transparent dark:from-[#0d221c] dark:via-[#0d221c]/80"
        />

        {/* Bottom Fade Mask (Zero Blur) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-16 bg-gradient-to-t from-[#f8faf8] via-[#f8faf8]/80 to-transparent dark:from-[#0d221c] dark:via-[#0d221c]/80"
        />

        {/* 3 Wheel Columns */}
        <div className="relative z-0 flex items-stretch gap-1">
          {isHebrew ? (
            <>
              {dayColumn}
              {monthColumn}
              {yearColumn}
            </>
          ) : (
            <>
              {monthColumn}
              {dayColumn}
              {yearColumn}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
