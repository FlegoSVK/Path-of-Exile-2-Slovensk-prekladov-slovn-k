import { useEffect, useState } from 'react';
import { Download, Music, Power, Volume2, VolumeX } from 'lucide-react';
import { CrestEmblem } from './GothicOrnaments';
import {
  getBackgroundModeMeta,
  type BackgroundMode,
} from '../utils/backgroundMode';
import {
  getMusicControlMeta,
  getSfxControlMeta,
  type MusicPlaybackStatus,
} from '../utils/audioSettings';
import {
  calculateScrollProgress,
  formatScrollPercent,
} from '../utils/scrollProgress';

export type ActiveTab = 'dictionary' | 'decoder' | 'my-build';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  pinnedCount: number;
  onExportCsv: () => void;
  backgroundMode: BackgroundMode;
  onCycleBackgroundMode: () => void;
  musicEnabled: boolean;
  musicStatus: MusicPlaybackStatus;
  onToggleMusic: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
}

export function TopBar({
  activeTab,
  onTabChange,
  pinnedCount,
  onExportCsv,
  backgroundMode,
  onCycleBackgroundMode,
  musicEnabled,
  musicStatus,
  onToggleMusic,
  sfxEnabled,
  onToggleSfx,
}: TopBarProps) {
  const navItems: Array<{ id: ActiveTab; label: string; count?: number }> = [
    { id: 'dictionary', label: 'Slovník' },
    { id: 'decoder', label: 'Prekladač buildu' },
    { id: 'my-build', label: 'Môj build', count: pinnedCount },
  ];

  const bgMeta = getBackgroundModeMeta(backgroundMode);
  const musicMeta = getMusicControlMeta(musicEnabled, musicStatus);
  const sfxMeta = getSfxControlMeta(sfxEnabled);

  const [scrollProgress, setScrollProgress] = useState<number>(0);

  useEffect(() => {
    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const next = calculateScrollProgress(
        scrollTop,
        doc.scrollHeight,
        window.innerHeight
      );
      setScrollProgress((prev) => (Math.abs(prev - next) < 0.0005 ? prev : next));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.documentElement);
    }

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  const scrollPercent = formatScrollPercent(scrollProgress);

  const powerButtonStyle =
    backgroundMode === 'on'
      ? 'border-[#C8A25A]/75 bg-[#261E15] text-[#E8C987] hover:border-[#E4C382] hover:bg-[#2F251A]'
      : backgroundMode === 'paused'
        ? 'border-[#7D6342] bg-[#1D1712] text-[#C8A25A] hover:border-[#C8A25A] hover:text-[#E8C987]'
        : 'border-[#2E261E] bg-[#120F0C] text-[#7A6F62] hover:border-[#4A3B2C] hover:text-[#B8AB99]';

  const musicButtonStyle = !musicEnabled
    ? 'border-[#2E261E] bg-[#120F0C] text-[#7A6F62] hover:border-[#4A3B2C] hover:text-[#B8AB99]'
    : musicStatus === 'awaiting-interaction'
      ? 'border-[#8C6D46] bg-[#1E1812] text-[#D2B06F] hover:border-[#C8A25A] hover:text-[#E8C987]'
      : 'border-[#C8A25A]/75 bg-[#261E15] text-[#E8C987] hover:border-[#E4C382] hover:bg-[#2F251A]';

  const sfxButtonStyle = sfxEnabled
    ? 'border-[#C8A25A]/75 bg-[#261E15] text-[#E8C987] hover:border-[#E4C382] hover:bg-[#2F251A]'
    : 'border-[#2E261E] bg-[#120F0C] text-[#7A6F62] hover:border-[#4A3B2C] hover:text-[#B8AB99]';

  return (
    <header className="sticky top-0 z-30 border-b border-[#342A20] bg-[#100D0A]/92">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-2 sm:gap-8 px-2.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onTabChange('dictionary')}
          aria-label="Path of Exile 2 — Domov"
          className="flex items-center gap-1.5 sm:gap-2 text-left text-[#E4C382] hover:text-[#F4DBA4] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]/70 rounded"
        >
          <CrestEmblem className="h-5 w-5 text-[#C8A25A] shrink-0" />
          <span
            className="text-sm sm:text-lg font-semibold tracking-[0.06em]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <span className="sm:hidden">PoE 2</span>
            <span className="hidden sm:inline">Path of Exile 2</span>
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Hlavná navigácia" className="flex items-center gap-2.5 sm:gap-7">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const mobileShortLabel = item.id === 'decoder' ? 'Prekladač' : item.label;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTabChange(item.id)}
                className={`relative py-4 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]/70 rounded-sm ${
                  isActive
                    ? 'text-[#E4C382]'
                    : 'text-[#A49888] hover:text-[#E8DFD1]'
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  <span className="sm:hidden">{mobileShortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[#C8A25A]">
                      ({item.count})
                    </span>
                  )}
                </span>
                {isActive && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#C8A25A]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Audio Controls (Music + UI SFX), Background I/O Control & Primary CSV Action */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Background Music Toggle ("The Seed of Corruption") */}
          <div className="relative group">
            <button
              type="button"
              onClick={onToggleMusic}
              aria-label={musicMeta.ariaLabel}
              aria-pressed={musicEnabled}
              aria-describedby="music-toggle-tooltip"
              data-audio-control="music"
              data-audio-music={musicEnabled ? 'on' : 'off'}
              data-music-status={musicStatus}
              className={`relative inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${musicButtonStyle}`}
            >
              <Music className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              {!musicEnabled && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute h-[1.5px] w-4 sm:w-[18px] -rotate-45 rounded-full bg-current"
                />
              )}
            </button>

            <div
              id="music-toggle-tooltip"
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full mt-2 w-64 rounded border border-[#4A3B2C] bg-[#16120E] px-3 py-2 text-left shadow-xl opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 z-50"
            >
              <div className="text-xs font-semibold text-[#E8C987]">
                {musicMeta.tooltipTitle}
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#B8AB99]">
                {musicMeta.tooltipHint}
              </div>
            </div>
          </div>

          {/* UI SFX Toggle */}
          <div className="relative group">
            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={sfxMeta.ariaLabel}
              aria-pressed={sfxEnabled}
              aria-describedby="sfx-toggle-tooltip"
              data-audio-control="sfx"
              data-audio-sfx={sfxEnabled ? 'on' : 'off'}
              className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${sfxButtonStyle}`}
            >
              {sfxEnabled ? (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>

            <div
              id="sfx-toggle-tooltip"
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full mt-2 w-64 rounded border border-[#4A3B2C] bg-[#16120E] px-3 py-2 text-left shadow-xl opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 z-50"
            >
              <div className="text-xs font-semibold text-[#E8C987]">
                {sfxMeta.tooltipTitle}
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#B8AB99]">
                {sfxMeta.tooltipHint}
              </div>
            </div>
          </div>

          {/* Background I/O Control */}
          <div className="relative group">
            <button
              type="button"
              onClick={onCycleBackgroundMode}
              aria-label={bgMeta.ariaLabel}
              aria-describedby="bg-power-tooltip"
              data-bg-mode={backgroundMode}
              className={`inline-flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A] ${powerButtonStyle}`}
            >
              <Power className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </button>

            <div
              id="bg-power-tooltip"
              role="tooltip"
              className="pointer-events-none absolute right-0 top-full mt-2 w-60 rounded border border-[#4A3B2C] bg-[#16120E] px-3 py-2 text-left shadow-xl opacity-0 translate-y-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 z-50"
            >
              <div className="text-xs font-semibold text-[#E8C987]">
                {bgMeta.tooltipTitle}
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#B8AB99]">
                {bgMeta.tooltipHint}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="hidden sm:inline-flex items-center gap-2 rounded border border-[#5A4733] bg-[#211B14] px-3.5 py-1.5 text-xs font-medium text-[#E4C382] hover:border-[#C8A25A] hover:bg-[#2A2219] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A25A]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exportovať CSV</span>
          </button>
        </div>
      </div>

      {/* Subtle Scroll Progress Indicator along the bottom edge of the top bar */}
      <div
        aria-hidden="true"
        data-testid="scroll-progress-bar"
        data-progress={scrollPercent}
        className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-[2px] overflow-hidden"
      >
        <div
          className={`h-full w-full origin-left bg-gradient-to-r from-[#8C6A30] via-[#C8A25A] to-[#E8C987] transition-opacity duration-200 ${
            scrollProgress > 0.002
              ? 'opacity-90 shadow-[0_0_6px_rgba(200,162,90,0.45)]'
              : 'opacity-0'
          }`}
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </div>
    </header>
  );
}
