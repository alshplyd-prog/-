import React, { useState, useEffect } from 'react';
import {
  Minus,
  Square,
  Copy,
  X,
  PanelRightClose,
  PanelRightOpen,
  Monitor,
  Wifi,
  WifiOff,
  RefreshCw,
  Globe,
  Maximize2
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { ActiveTab, Language } from '../types';

interface WindowsDesktopFrameProps {
  children: React.ReactNode;
  lang: Language;
  onToggleLang?: () => void;
  activeTab: ActiveTab;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onLockApp: () => void;
  repName?: string;
  displayedCustomersCount?: number;
  isSyncing?: boolean;
  syncError?: boolean;
  pendingCount?: number;
}

export const WindowsDesktopFrame: React.FC<WindowsDesktopFrameProps> = ({
  children,
  lang,
  onToggleLang,
  activeTab,
  isSidebarOpen,
  onToggleSidebar,
  onLockApp,
  repName,
  displayedCustomersCount = 0,
  isSyncing = false,
  syncError = false,
  pendingCount = 0,
}) => {
  const isAr = lang === 'ar';
  const isNativeMobile = Capacitor.isNativePlatform();
  const [isMaximized, setIsMaximized] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsMaximized(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleMinimize = () => {
    if (window.electronAPI?.minimize) {
      window.electronAPI.minimize();
      return;
    }
    onToggleSidebar();
  };

  const handleMaximize = async () => {
    if (window.electronAPI?.maximize) {
      window.electronAPI.maximize();
      if (window.electronAPI.isMaximized) {
        try {
          const maxState = await window.electronAPI.isMaximized();
          setIsMaximized(maxState);
          return;
        } catch {
          // ignore
        }
      }
      setIsMaximized((prev) => !prev);
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsMaximized(true);
      } else {
        await document.exitFullscreen();
        setIsMaximized(false);
      }
    } catch {
      // ignore fullscreen rejection in sandboxed iframes
    }
  };

  const handleClose = () => {
    if (window.electronAPI?.close) {
      window.electronAPI.close();
      return;
    }
    onLockApp();
  };

  const activeSectionLabel = (() => {
    switch (activeTab) {
      case 'home':
      case 'customers':
        return isAr ? 'قسم الزبائن — العرض الأفقي' : 'Customers — Horizontal View';
      case 'funds':
        return isAr ? 'الصناديق والخزائن' : 'Funds & Treasury';
      case 'employees':
        return isAr ? 'صندوق الديون والسلف' : 'Debts & Loans';
      case 'inventory':
        return isAr ? 'صندوق المخزن والمواد' : 'Inventory & Stock';
      default:
        return isAr ? 'تطبيق المندوب لسطح المكتب' : 'Al-Karrar Desktop';
    }
  })();

  const formattedTime = now.toLocaleTimeString(isAr ? 'ar-IQ' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  if (isNativeMobile) {
    return <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900">{children}</div>;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0b2f2d] text-slate-800 dark:text-slate-100 select-none sm:select-auto" dir={isAr ? 'rtl' : 'ltr'}>
      {/* Windows 10 / 11 Fluent Title Bar */}
      <header
        className="h-10 shrink-0 bg-gradient-to-l from-[#0c3532] via-[#134e4a] to-[#0f3f3c] text-white border-b border-teal-700/80 flex items-center justify-between px-2 sm:px-3 shadow-sm z-50"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Right side (Start in RTL): Sidebar Toggle + Window Identity */}
        <div
          className="flex items-center gap-2 min-w-0"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg bg-teal-900/70 hover:bg-teal-700/80 border border-teal-600/60 text-teal-100 transition-colors cursor-pointer flex items-center gap-1.5 text-xs font-black shrink-0"
            title={
              isSidebarOpen
                ? isAr
                  ? 'طي القائمة الجانبية'
                  : 'Collapse Sidebar'
                : isAr
                ? 'فتح القائمة الجانبية'
                : 'Expand Sidebar'
            }
          >
            {isSidebarOpen ? (
              <PanelRightClose className="w-4 h-4 text-teal-200" />
            ) : (
              <PanelRightOpen className="w-4 h-4 text-teal-200" />
            )}
            <span className="hidden md:inline text-[11px]">
              {isSidebarOpen ? (isAr ? 'طي القائمة' : 'Fold') : isAr ? 'فتح القائمة' : 'Unfold'}
            </span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-teal-800 border border-teal-500/60 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/app-logo.jpg"
                alt="Al-Karrar"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                }}
              />
              <Monitor className="w-3.5 h-3.5 text-teal-200" />
            </div>
            <span className="font-black text-xs sm:text-[13px] text-white truncate">
              {isAr ? 'نظام الكرار للتقسيط — نسخة سطح المكتب' : 'Al-Karrar Installment Desktop'}
            </span>
            <span className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-md bg-teal-950/80 border border-teal-600/70 text-[10px] font-extrabold text-teal-200 shrink-0">
              Windows 10 / 11
            </span>
          </div>
        </div>

        {/* Left side (End in RTL): Language + Windows 11/10 Caption Buttons */}
        <div
          className="flex items-center gap-1 shrink-0"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {onToggleLang && (
            <button
              type="button"
              onClick={onToggleLang}
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-teal-900/60 hover:bg-teal-700/70 border border-teal-700/70 text-[10px] font-black text-teal-100 cursor-pointer transition-colors mx-1"
              title={isAr ? 'تبديل اللغة' : 'Switch Language'}
            >
              <Globe className="w-3 h-3 text-teal-200" />
              <span>{isAr ? 'EN' : 'عربي'}</span>
            </button>
          )}

          {/* Windows Minimize */}
          <button
            type="button"
            onClick={handleMinimize}
            className="w-9 h-7 rounded-md hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-teal-100 transition-colors cursor-pointer"
            title={isAr ? 'تصغير / طي القائمة' : 'Minimize'}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          {/* Windows Maximize / Fullscreen */}
          <button
            type="button"
            onClick={handleMaximize}
            className="w-9 h-7 rounded-md hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-teal-100 transition-colors cursor-pointer"
            title={isMaximized ? (isAr ? 'استعادة الحجم' : 'Restore') : isAr ? 'تكبير النافذة' : 'Maximize'}
          >
            {isMaximized ? <Copy className="w-3.5 h-3.5" /> : window.electronAPI ? <Square className="w-3 h-3" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Windows Close / Lock */}
          <button
            type="button"
            onClick={handleClose}
            className="w-9 h-7 rounded-md hover:bg-rose-600 active:bg-rose-700 text-teal-100 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title={window.electronAPI ? (isAr ? 'إغلاق البرنامج' : 'Close') : isAr ? 'قفل البرنامج / خروج' : 'Lock / Exit'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Desktop App Window Content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-slate-50 dark:bg-slate-900">
        {children}
      </div>

      {/* Windows 10 / 11 Desktop Taskbar / Status Strip */}
      <footer className="h-8 shrink-0 bg-[#0b3330] text-teal-100 border-t border-teal-800/90 px-3 flex items-center justify-between text-[11px] font-bold z-40">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-teal-200 font-black truncate">
            <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
            <span className="truncate">{activeSectionLabel}</span>
          </span>
          <span className="hidden sm:inline text-teal-600">|</span>
          <span className="hidden sm:inline text-teal-200/90 shrink-0">
            {isAr ? `الزبائن المعروضون: ${displayedCustomersCount}` : `Clients shown: ${displayedCustomersCount}`}
          </span>
          {repName && (
            <>
              <span className="hidden md:inline text-teal-600">|</span>
              <span className="hidden md:inline text-teal-200/80 truncate">{repName}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold">
            {pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isAr ? `معلق (${pendingCount})` : `${pendingCount} Pending`}</span>
              </span>
            ) : syncError ? (
              <span className="inline-flex items-center gap-1 text-rose-300">
                <WifiOff className="w-3 h-3" />
                <span>{isAr ? 'وضع محلي' : 'Offline'}</span>
              </span>
            ) : isSyncing ? (
              <span className="inline-flex items-center gap-1 text-sky-300">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>{isAr ? 'جاري المزامنة' : 'Syncing'}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Wifi className="w-3 h-3" />
                <span>{isAr ? 'متصل ومزامن' : 'Connected'}</span>
              </span>
            )}
          </div>

          <span className="text-teal-700">|</span>

          <div className="flex items-center gap-2 dir-ltr text-[10px] font-mono text-teal-100/90">
            <span>{formattedTime}</span>
            <span className="hidden sm:inline text-teal-300/70">{formattedDate}</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
