import React, { useState, useEffect, useRef, useMemo } from 'react';
import { UserCheck, Shield, KeyRound, ArrowRight, Sparkles, Lock, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { SalesRepresentative, Language } from '../types';
import { DEFAULT_REPS } from '../data/initialContracts';
import { normalizePin, isPinMatching } from '../lib/pinUtils';
import { fetchWithFallback } from '../lib/apiConfig';
import { getLocalCache } from '../lib/postgresClient';

interface LoginViewProps {
  onLogin: (rep: SalesRepresentative) => void;
  reps: SalesRepresentative[];
  lang: Language;
  onViewSplash?: () => void;
  onRefreshReps?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, reps, lang, onViewSplash, onRefreshReps }) => {
  const isAr = lang === 'ar';
  
  // Find only the admin account (حساب المدير)
  const adminRep = useMemo(() => {
    const list = reps && Array.isArray(reps) && reps.length > 0 ? reps : DEFAULT_REPS;
    return list.find((r) => r.role === 'admin' || r.id === 'rep-1') || list[0];
  }, [reps]);

  const [pinCode, setPinCode] = useState('');
  const [error, setError] = useState('');
  const pinInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focusTimer = setTimeout(() => {
      pinInputRef.current?.focus();
    }, 100);
    return () => clearTimeout(focusTimer);
  }, []);

  const isRepPinValid = (enteredPin: string, candidateRep?: SalesRepresentative | null): boolean => {
    if (!candidateRep) return false;
    if (isPinMatching(enteredPin, candidateRep.code)) return true;

    const normStored = normalizePin(candidateRep.code);
    const normEntered = normalizePin(enteredPin);
    const isAdminDhia =
      candidateRep.id === 'rep-1' ||
      (candidateRep.name && candidateRep.name.includes('ضياء'));

    if (!normStored || normStored === '0000') {
      const defMatch = DEFAULT_REPS.find(
        (d) =>
          d.id === candidateRep.id ||
          (d.name && candidateRep.name && d.name.trim() === candidateRep.name.trim())
      );
      if (defMatch && isPinMatching(normEntered, defMatch.code)) {
        return true;
      }
    }

    if (isAdminDhia && (!normStored || normStored === '0000' || normStored === '4444' || normStored === '7351')) {
      if (normEntered === '7351' || normEntered === '4444') {
        return true;
      }
    }

    return false;
  };

  const handlePinSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');

    if (!adminRep) return;

    const normalizedEnteredPin = normalizePin(pinCode);
    if (!normalizedEnteredPin) {
      setError(isAr ? 'يرجى إدخال الرمز السري الخاص بالمدير' : 'Please enter manager PIN code');
      return;
    }

    // 1. Check against adminRep from props
    if (isRepPinValid(normalizedEnteredPin, adminRep)) {
      onLogin({ ...adminRep, code: normalizedEnteredPin });
      return;
    }

    // 2. Check local storage cache
    try {
      const cachedReps = getLocalCache<SalesRepresentative>('reps');
      const cachedMatch = cachedReps.find(
        (r) => r.id === adminRep.id || r.role === 'admin'
      );
      if (cachedMatch && isRepPinValid(normalizedEnteredPin, cachedMatch)) {
        onLogin({ ...cachedMatch, code: normalizedEnteredPin });
        return;
      }
    } catch (cacheErr) {}

    // 3. Fallback: Quick live verification with remote server
    try {
      const res = await fetchWithFallback('/api/reps', undefined, 12000);
      if (res && res.ok) {
        const freshReps: SalesRepresentative[] = await res.json();
        if (Array.isArray(freshReps)) {
          const freshMatch = freshReps.find(
            (r) => r.id === adminRep.id || r.role === 'admin'
          );
          if (freshMatch && isRepPinValid(normalizedEnteredPin, freshMatch)) {
            onLogin({ ...freshMatch, code: normalizedEnteredPin });
            return;
          }
        }
      }
    } catch (fetchErr) {}

    setError(isAr ? 'رمز الأمان غير صحيح لحساب المدير!' : 'Incorrect manager PIN code!');
  };

  return (
    <div
      className="h-full overflow-y-auto bg-slate-900 text-slate-100 flex items-center justify-center p-4 relative dir-rtl"
      onClick={() => pinInputRef.current?.focus()}
    >
      {/* Background Decorative Blur Gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Logo Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex flex-col items-center justify-center mb-3">
            <button
              type="button"
              onClick={onViewSplash}
              title={isAr ? 'عرض الشاشة الافتتاحية' : 'View Splash Screen'}
              className="relative group cursor-pointer transition-transform active:scale-95"
            >
              <img
                src="/app-logo.jpg"
                alt="نظام الكرار للتقسيط"
                referrerPolicy="no-referrer"
                className="w-24 h-24 rounded-3xl object-cover shadow-2xl border-2 border-teal-500/40 p-0.5 bg-slate-800 group-hover:border-teal-400 transition-colors"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  if (!target.src.includes('data:image')) {
                    target.src = '/icon.png';
                  }
                }}
              />
              <span className="absolute -bottom-2 px-2 py-0.5 rounded-full bg-teal-500/90 text-slate-950 font-black text-[10px] shadow-md flex items-center gap-1 left-1/2 -translate-x-1/2 whitespace-nowrap">
                <Sparkles className="w-2.5 h-2.5" />
                {isAr ? 'افتتاحية البرنامج' : 'Splash'}
              </span>
            </button>
          </div>
          <h1 className="text-2xl font-black text-white tracking-wide mb-1">
            {isAr ? 'نظام الكرار للتقسيط — سطح المكتب' : 'Al-Karrar Installment Desktop'}
          </h1>
          <p className="text-xs text-teal-300 font-bold tracking-wider uppercase mb-0.5">
            Windows 10 / 11 Desktop Edition
          </p>
          <p className="text-xs text-slate-400 font-medium">
            {isAr ? 'تسجيل دخول المدير' : 'Manager Login'}
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-xl space-y-6">
          {/* Manager Account Profile Card */}
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-amber-950/20 border border-amber-500/40">
            {adminRep?.avatarUrl ? (
              <img
                src={adminRep.avatarUrl}
                alt={adminRep.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-amber-500 shadow-md shrink-0"
              />
            ) : (
              <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
                <Shield className="w-7 h-7" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-base font-black text-amber-300 truncate">
                  {adminRep?.name || 'ضياء المحاسب'}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-md font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {isAr ? 'مدير التطبيق' : 'Admin'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium mt-0.5">
                {isAr ? 'أدخل الرمز السري بالكيبورد ومباشرة بدون ضغط' : 'Type PIN via keyboard instantly'}
              </p>
            </div>
          </div>

          {/* PIN Input Form */}
          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>{isAr ? 'الرمز السري (جاهز للكتابة الفورية):' : 'PIN Code:'}</span>
              </label>
              <input
                ref={pinInputRef}
                type="password"
                inputMode="numeric"
                autoFocus
                value={pinCode}
                onChange={(e) => {
                  setPinCode(normalizePin(e.target.value));
                  setError('');
                }}
                placeholder="••••"
                className="w-full py-3.5 px-4 rounded-2xl bg-slate-950 border-2 border-amber-500/60 text-amber-300 placeholder-slate-600 text-xl font-mono focus:outline-none focus:border-amber-400 text-center tracking-widest font-black dir-ltr shadow-inner"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-bold text-center animate-fadeIn">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 active:scale-98 text-slate-950 font-black text-sm shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{isAr ? 'تأكيد الدخول' : 'Confirm Login'}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </form>
        </div>

        {/* Footer info */}
        <p className="text-center text-[11px] text-slate-500 mt-6">
          {isAr ? 'تطبيق مبيعات بالتقسيط اليومي • إدارة التحصيل والمخزن' : 'Daily Sales & Collection Management System'}
        </p>
      </div>
    </div>
  );
};
