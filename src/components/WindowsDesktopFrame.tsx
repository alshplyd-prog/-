import React, { useState, useEffect } from 'react';
import {
  Minus,
  Square,
  Copy,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
  Maximize2,
  Download,
  Laptop,
  CheckCircle2
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { ActiveTab, Language } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface WindowsDesktopFrameProps {
  children: React.ReactNode;
  lang: Language;
  onToggleLang?: () => void;
  activeTab: ActiveTab;
  isSidebarOpen: boolean;
  onToggleSidebar: () => void;
  onLockApp: () => void;
  hideSidebarToggle?: boolean;
  repName?: string;
  displayedCustomersCount?: number;
  isSyncing?: boolean;
  syncError?: boolean;
  pendingCount?: number;
  titleBarContent?: React.ReactNode;
}

export const WindowsDesktopFrame: React.FC<WindowsDesktopFrameProps> = ({
  children,
  lang,
  onToggleLang,
  activeTab,
  isSidebarOpen,
  onToggleSidebar,
  onLockApp,
  hideSidebarToggle = false,
  repName,
  displayedCustomersCount = 0,
  isSyncing = false,
  syncError = false,
  pendingCount = 0,
  titleBarContent,
}) => {
  const isAr = lang === 'ar';
  const isNativeMobile = Capacitor.isNativePlatform();
  const [isMaximized, setIsMaximized] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isWindowsPackageModalOpen, setIsWindowsPackageModalOpen] = useState(false);
  const [isStandaloneDesktop, setIsStandaloneDesktop] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const checkStandalone = () => {
      const standaloneMatch =
        Boolean(window.electronAPI) ||
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.matchMedia?.('(display-mode: window-controls-overlay)')?.matches;
      setIsStandaloneDesktop(Boolean(standaloneMatch));
    };
    checkStandalone();

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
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
    if (!hideSidebarToggle) {
      onToggleSidebar();
    }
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

  const handleInstallWindowsPWA = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const result = await deferredPrompt.userChoice;
    if (result.outcome === 'accepted') {
      setDeferredPrompt(null);
      setIsWindowsPackageModalOpen(false);
    }
  };

  const handleDownloadWindowsLauncher = () => {
    const appOrigin = window.location.origin;
    const batContent = [
      '@echo off',
      'chcp 65001 >nul',
      'title Al-Karrar Installment - Windows 10/11 Desktop',
      `set "APP_URL=${appOrigin}"`,
      '',
      'if exist "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --window-size=1366,840',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" (',
      '  start "" "%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe" --app="%APP_URL%" --window-size=1366,840',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --window-size=1366,840',
      '  exit /b 0',
      ')',
      'if exist "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" (',
      '  start "" "%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe" --app="%APP_URL%" --window-size=1366,840',
      '  exit /b 0',
      ')',
      'start "" "%APP_URL%"',
    ].join('\r\n');

    const blob = new Blob([batContent], { type: 'application/x-bat;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Al-Karrar-Windows-10-11-Launcher.bat';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const activeSectionLabel = (() => {
    if (hideSidebarToggle) {
      return isAr ? 'شاشة الدخول — نظام سطح المكتب' : 'Sign In — Desktop';
    }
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
    <div
      className="h-screen w-screen overflow-hidden flex flex-col bg-[#0b2f2d] text-slate-800 dark:text-slate-100 select-none sm:select-auto"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Windows 10 / 11 Title Bar with Toolbar Opposite Window Close Controls */}
      <header
        className={`${
          titleBarContent ? 'min-h-[42px] py-1' : 'h-8'
        } shrink-0 bg-gradient-to-l from-[#0c3532] via-[#134e4a] to-[#0f3f3c] text-white border-b border-teal-700/80 flex items-center justify-between gap-2 px-2 shadow-sm z-[60]`}
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        {/* Opposite Window Caption Buttons: List Selector, Search, Notifications, Logout */}
        {titleBarContent ? (
          <div className="flex-1 min-w-0 flex items-center">
            {titleBarContent}
          </div>
        ) : (
          <div className="flex-1 h-full" />
        )}

        {/* Left side (End in RTL): Optional Web Installer + Windows 11/10 Caption Buttons */}
        <div
          className="flex items-center gap-1 shrink-0 border-r border-teal-600/60 pr-1.5"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          {!isStandaloneDesktop && (
            <button
              type="button"
              onClick={() => setIsWindowsPackageModalOpen(true)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-teal-600 hover:bg-teal-500 border border-teal-400/60 text-[10px] font-black text-white cursor-pointer transition-colors mx-0.5 shadow-2xs"
              title={isAr ? 'تغليف وتثبيت البرنامج على ويندوز 10 و 11' : 'Install / Package for Windows 10 & 11'}
            >
              <Download className="w-3 h-3" />
              <span className="hidden sm:inline">{isAr ? 'تثبيت لويندوز 10/11' : 'Windows App'}</span>
            </button>
          )}

          {/* Windows Minimize */}
          <button
            type="button"
            onClick={handleMinimize}
            className="w-8 h-6 rounded-md hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-teal-100 transition-colors cursor-pointer"
            title={isAr ? 'تصغير النافذة' : 'Minimize'}
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          {/* Windows Maximize / Fullscreen */}
          <button
            type="button"
            onClick={handleMaximize}
            className="w-8 h-6 rounded-md hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-teal-100 transition-colors cursor-pointer"
            title={isMaximized ? (isAr ? 'استعادة الحجم' : 'Restore') : isAr ? 'تكبير النافذة' : 'Maximize'}
          >
            {isMaximized ? (
              <Copy className="w-3 h-3" />
            ) : window.electronAPI ? (
              <Square className="w-3 h-3" />
            ) : (
              <Maximize2 className="w-3 h-3" />
            )}
          </button>

          {/* Windows Close / Lock */}
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-6 rounded-md hover:bg-rose-600 active:bg-rose-700 text-teal-100 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title={window.electronAPI ? (isAr ? 'إغلاق البرنامج' : 'Close') : isAr ? 'قفل البرنامج / خروج' : 'Lock / Exit'}
          >
            <X className="w-3.5 h-3.5" />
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
          {!hideSidebarToggle && (
            <>
              <span className="hidden sm:inline text-teal-600">|</span>
              <span className="hidden sm:inline text-teal-200/90 shrink-0">
                {isAr ? `الزبائن المعروضون: ${displayedCustomersCount}` : `Clients shown: ${displayedCustomersCount}`}
              </span>
            </>
          )}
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

      {/* Windows 10 / 11 Desktop Install & Packaging Modal */}
      {isWindowsPackageModalOpen && (
        <div
          className="fixed inset-0 z-[110] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 dir-rtl"
          onClick={() => setIsWindowsPackageModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#0e3936] text-white border-2 border-teal-600 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 bg-[#134e4a] border-b border-teal-700 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-teal-800 border border-teal-500/60 text-teal-100">
                  <Laptop className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isAr ? 'تثبيت وتشغيل البرنامج على ويندوز 10 و 11' : 'Windows 10 / 11 Desktop Setup'}
                  </h3>
                  <p className="text-[11px] text-teal-200/80 font-bold">
                    {isAr ? 'بدون APK — نسخة سطح مكتب مستقلة بالكامل' : 'Standalone Windows Desktop Application'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWindowsPackageModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-teal-800 text-teal-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              {deferredPrompt && (
                <button
                  type="button"
                  onClick={handleInstallWindowsPWA}
                  className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isAr ? 'تثبيت مباشر في قائمة ابدأ وسطح المكتب (Windows 10/11)' : 'Install Directly to Windows Start Menu'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleDownloadWindowsLauncher}
                className="w-full py-2.5 px-3 rounded-xl bg-[#134e4a] hover:bg-teal-700 border-2 border-teal-500 text-white font-black flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4 text-teal-200" />
                <span>{isAr ? 'تحميل مشغّل ويندوز المباشر (Al-Karrar-Windows-Launcher.bat)' : 'Download Instant Windows Launcher (.bat)'}</span>
              </button>

              <div className="p-3 rounded-xl bg-[#092826] border border-teal-800 space-y-1.5 text-[11px] text-teal-100/90 leading-relaxed">
                <div className="font-black text-teal-200">
                  {isAr ? 'لإنتاج ملف التنصيب الكامل (.exe) على ويندوز 10 و 11:' : 'To generate the full offline .exe installer:'}
                </div>
                <p>
                  {isAr
                    ? '1. من داخل مجلد المشروع على ويندوز، شغّل الملف build-windows.bat لإنتاج ملف التثبيت Al-Karrar-Windows-10-11.exe والنسخة المحمولة داخل مجلد release-windows.'
                    : '1. Double-click build-windows.bat on Windows 10/11 to generate the NSIS .exe installer & portable .exe inside release-windows.'}
                </p>
                <p>
                  {isAr
                    ? '2. أو عبر GitHub Actions (تم استبدال ملف APK بملف build-windows.yml لبناء نسخة ويندوز EXE تلقائياً عند الرفع).'
                    : '2. Or push to GitHub: .github/workflows/build-windows.yml automatically builds the Windows 10/11 .exe artifact.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
