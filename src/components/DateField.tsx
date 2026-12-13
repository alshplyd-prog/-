import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X, RotateCcw } from 'lucide-react';
import { getLocalDateString } from '../lib/dateUtils';

export interface DateFieldProps {
  value: string;
  onChange: (value: string) => void;
  prefixLabel?: string;
  prefixDotClass?: string;
  placeholder?: string;
  isAr?: boolean;
  disabled?: boolean;
  allowClear?: boolean;
  showIcon?: boolean;
  title?: string;
  className?: string;
  textClassName?: string;
  labelClassName?: string;
  /** Optional custom trigger for action buttons (e.g. bulk change date) */
  renderTrigger?: (props: {
    onClick: (e: React.MouseEvent) => void;
    isOpen: boolean;
    disabled?: boolean;
  }) => React.ReactNode;
}

const AR_MONTHS = [
  'كانون الثاني (1)',
  'شباط (2)',
  'آذار (3)',
  'نيسان (4)',
  'أيار (5)',
  'حزيران (6)',
  'تموز (7)',
  'آب (8)',
  'أيلول (9)',
  'تشرين الأول (10)',
  'تشرين الثاني (11)',
  'كانون الأول (12)',
];

const EN_MONTHS = [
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
];

const AR_WEEKDAYS = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];
const EN_WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(val?: string): { year: number; month: number; day: number } | null {
  if (!val || typeof val !== 'string') return null;
  const clean = val.trim().split('T')[0];
  const m = clean.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (!y || mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { year: y, month: mo, day: d };
}

function toIsoString(year: number, month1Based: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const DateField: React.FC<DateFieldProps> = ({
  value,
  onChange,
  prefixLabel,
  prefixDotClass,
  placeholder,
  isAr = true,
  disabled = false,
  allowClear = true,
  showIcon = true,
  title,
  className = '',
  textClassName = '',
  labelClassName = '',
  renderTrigger,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 280,
  });

  const todayStr = getLocalDateString();
  const parsedToday = parseIsoDate(todayStr) || { year: 2026, month: 1, day: 1 };
  const parsedValue = parseIsoDate(value);

  const [viewYear, setViewYear] = useState<number>(parsedValue?.year ?? parsedToday.year);
  const [viewMonth, setViewMonth] = useState<number>(parsedValue?.month ?? parsedToday.month);

  useEffect(() => {
    if (isOpen) {
      const target = parseIsoDate(value) || parseIsoDate(getLocalDateString()) || parsedToday;
      setViewYear(target.year);
      setViewMonth(target.month);
    }
  }, [isOpen, value]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const popWidth = Math.min(288, Math.max(256, window.innerWidth - 16));
    const popHeight = 345;
    let left = isAr ? rect.right - popWidth : rect.left;
    if (left + popWidth > window.innerWidth - 8) {
      left = window.innerWidth - popWidth - 8;
    }
    if (left < 8) {
      left = 8;
    }

    let top = rect.bottom + 6;
    if (top + popHeight > window.innerHeight - 8) {
      const aboveTop = rect.top - popHeight - 6;
      top = aboveTop >= 8 ? aboveTop : Math.max(8, window.innerHeight - popHeight - 8);
    }
    setCoords({ top, left, width: popWidth });
  }, [isAr]);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    const handleScrollOrResize = () => updatePosition();
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    setIsOpen((prev) => !prev);
  };

  const handleSelectIso = (iso: string) => {
    onChange(iso);
    setIsOpen(false);
  };

  const handlePrevMonth = () => {
    if (viewMonth <= 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth >= 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Build 42 calendar cells for viewYear/viewMonth (1-based)
  const firstDayOfMonth = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  const prevMonthYear = viewMonth === 1 ? viewYear - 1 : viewYear;
  const prevMonthNum = viewMonth === 1 ? 12 : viewMonth - 1;
  const daysInPrevMonth = new Date(prevMonthYear, prevMonthNum, 0).getDate();
  const nextMonthYear = viewMonth === 12 ? viewYear + 1 : viewYear;
  const nextMonthNum = viewMonth === 12 ? 1 : viewMonth + 1;

  const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];
  for (let i = firstDayOfMonth - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    cells.push({ iso: toIsoString(prevMonthYear, prevMonthNum, d), day: d, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ iso: toIsoString(viewYear, viewMonth, d), day: d, inMonth: true });
  }
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    cells.push({ iso: toIsoString(nextMonthYear, nextMonthNum, d), day: d, inMonth: false });
  }

  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;

  const yearOptions: number[] = [];
  const minY = Math.min(2020, viewYear - 2);
  const maxY = Math.max(parsedToday.year + 3, viewYear + 2);
  for (let y = minY; y <= maxY; y++) yearOptions.push(y);

  const formattedDisplay = value
    ? value.split('T')[0].replace(/-/g, '/')
    : placeholder || '----/--/--';

  const popover =
    isOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              zIndex: 99999,
            }}
            dir={isAr ? 'rtl' : 'ltr'}
            className="bg-white dark:bg-slate-800 border-2 border-blue-500/40 dark:border-blue-400/40 rounded-2xl shadow-2xl p-2.5 text-slate-900 dark:text-slate-100 select-none animate-in fade-in duration-100"
          >
            {/* Header: Month & Year Navigation */}
            <div className="flex items-center justify-between gap-1 mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={isAr ? handleNextMonth : handlePrevMonth}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                title={isAr ? (isAr ? 'الشهر التالي' : 'Next month') : 'Previous month'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1 flex-1 justify-center min-w-0">
                <select
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                  className="bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 text-[11px] font-black rounded-lg px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer max-w-[115px] truncate"
                >
                  {(isAr ? AR_MONTHS : EN_MONTHS).map((mName, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      {mName}
                    </option>
                  ))}
                </select>

                <select
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                  className="bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-slate-100 text-[11px] font-black font-mono rounded-lg px-1.5 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={isAr ? handlePrevMonth : handleNextMonth}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                title={isAr ? 'الشهر السابق' : 'Next month'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header */}
            <div className="grid grid-cols-7 gap-0.5 mb-1 text-center">
              {(isAr ? AR_WEEKDAYS : EN_WEEKDAYS).map((wd) => (
                <div
                  key={wd}
                  className="text-[10px] font-black text-slate-500 dark:text-slate-400 py-0.5"
                >
                  {wd}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell) => {
                const isSelected = value && value.split('T')[0] === cell.iso;
                const isToday = cell.iso === todayStr;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handleSelectIso(cell.iso)}
                    className={`h-8 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${
                      isSelected
                        ? 'bg-blue-600 text-white font-black shadow-sm scale-[1.03]'
                        : isToday
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500 font-black'
                          : cell.inMonth
                            ? 'text-slate-800 dark:text-slate-100 hover:bg-blue-50 dark:hover:bg-slate-700'
                            : 'text-slate-400 dark:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700/50'
                    }`}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            {/* Direct typing / native quick sync */}
            <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectIso(todayStr)}
                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black cursor-pointer transition-colors"
                >
                  {isAr ? 'اليوم' : 'Today'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectIso(yesterdayStr)}
                  className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-[10px] font-black cursor-pointer transition-colors"
                >
                  {isAr ? 'أمس' : 'Yesterday'}
                </button>
                {allowClear && value && (
                  <button
                    type="button"
                    onClick={() => handleSelectIso('')}
                    className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-[10px] font-black cursor-pointer transition-colors flex items-center gap-0.5"
                    title={isAr ? 'مسح التاريخ' : 'Clear'}
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>{isAr ? 'الكل' : 'All'}</span>
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-500 dark:text-slate-300 cursor-pointer"
                title={isAr ? 'إغلاق' : 'Close'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={triggerRef} className="inline-flex w-full min-w-0">
      {renderTrigger ? (
        renderTrigger({ onClick: handleToggle, isOpen, disabled })
      ) : (
        <button
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          title={title}
          className={`w-full min-w-0 flex items-center justify-between gap-1 text-right transition-all select-none ${
            disabled
              ? 'opacity-70 cursor-not-allowed'
              : 'cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 active:scale-[0.99]'
          } ${
            isOpen ? 'ring-2 ring-blue-500/40 border-blue-500 dark:border-blue-400' : ''
          } ${
            className ||
            'bg-white dark:bg-slate-800 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xs'
          }`}
        >
          <span className="flex items-center gap-1 min-w-0 shrink-0">
            {prefixDotClass && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${prefixDotClass}`} />}
            {showIcon && <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />}
            {prefixLabel && (
              <span
                className={
                  labelClassName ||
                  'text-[10px] sm:text-xs font-black text-slate-700 dark:text-slate-200 whitespace-nowrap'
                }
              >
                {prefixLabel}
              </span>
            )}
          </span>
          <span
            dir="ltr"
            className={
              textClassName ||
              'font-mono font-bold text-[10px] sm:text-xs text-slate-900 dark:text-slate-100 tracking-tight whitespace-nowrap text-left'
            }
          >
            {formattedDisplay}
          </span>
        </button>
      )}
      {popover}
    </div>
  );
};
