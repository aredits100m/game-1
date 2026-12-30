import React from 'react';
import { Car, Compass, Play, Settings, Smartphone, Wrench } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TitleScreenProps {
  coins: number;
  selectedVehicleName: string;
  onStart: () => void;
  onOpenGarage: () => void;
  onOpenShowroom: () => void;
  onOpenMap: () => void;
  onOpenPhone: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  coins,
  selectedVehicleName,
  onStart,
  onOpenGarage,
  onOpenShowroom,
  onOpenMap,
  onOpenPhone,
  onOpenSettings,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIosTip, setShowIosTip] = React.useState(false);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Subtle upper-left radial readability scrim without blocking the central 3D car */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 18% 22%, rgba(8,12,22,0.74) 0%, rgba(8,12,22,0.28) 42%, rgba(8,12,22,0) 72%)',
        }}
      />

      {/* Top Row: Bespoke inline SVG Title Lockup + Quiet Balance Readout */}
      <div className="relative z-10 flex items-start justify-between gap-4">
        <div className="vw-panel-in pointer-events-auto max-w-xl">
          <svg
            viewBox="0 0 420 96"
            className="w-72 sm:w-96 h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
            aria-label="Velocity World"
            role="img"
          >
            {/* Dynamic apex emblem */}
            <path d="M8 22 L34 74 L58 22 L45 22 L34 48 L22 22 Z" fill="#f8fafc" />
            <path d="M34 8 L42 18 L26 18 Z" fill="#f59e0b" />
            <path d="M4 82 L82 82 L76 89 L0 89 Z" fill="#f59e0b" />
            {/* Bespoke display wordmark */}
            <text
              x="74"
              y="55"
              fill="#f8fafc"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="44"
              letterSpacing="3"
              fontStyle="italic"
            >
              VELOCITY
            </text>
            <text
              x="77"
              y="84"
              fill="#f59e0b"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="600"
              fontSize="20"
              letterSpacing="11"
            >
              WORLD
            </text>
          </svg>

          <div className="mt-2 flex items-center gap-3 text-xs sm:text-sm text-slate-200 hud-text-shadow">
            <span>{selectedVehicleName}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="font-mono tabular-nums text-amber-400 font-semibold">
              {coins.toLocaleString()} VC
            </span>
          </div>

          {/* Primary Action Stack (<= 3 primary actions prominent) */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="vw-btn flex items-center gap-2.5 bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 font-display font-bold text-base sm:text-lg tracking-wider px-8 py-3 rounded-lg shadow-[0_10px_28px_rgba(245,158,11,0.38)] cursor-pointer whitespace-nowrap"
            >
              <Play className="w-5 h-5 fill-current" />
              Drive Now
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenGarage();
              }}
              className="vw-btn vw-surface hover:bg-slate-800/90 text-slate-100 font-display font-semibold text-sm tracking-wide px-5 py-3 rounded-lg flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              Garage
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShowroom();
              }}
              className="vw-btn vw-surface hover:bg-slate-800/90 text-slate-100 font-display font-semibold text-sm tracking-wide px-5 py-3 rounded-lg flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Car className="w-4 h-4 text-sky-400" />
              Showroom
            </button>
          </div>

          {/* Secondary Compact Links */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenMap}
              className="vw-btn vw-surface hover:bg-slate-800/90 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              Map
            </button>
            <button
              type="button"
              onClick={onOpenPhone}
              className="vw-btn vw-surface hover:bg-slate-800/90 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 text-sky-400" />
              Phone
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="vw-btn vw-surface hover:bg-slate-800/90 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-md flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5 text-slate-300" />
              Settings
            </button>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => install()}
                className="bg-slate-100 hover:bg-white text-slate-950 text-xs font-semibold px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap"
              >
                Install App
              </button>
            )}
            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIosTip((s) => !s)}
                className="vw-surface text-slate-200 text-xs font-medium px-3.5 py-2 rounded-md cursor-pointer whitespace-nowrap"
              >
                Install on iOS
              </button>
            )}
          </div>

          {showIosTip && (
            <div className="mt-2 vw-surface-strong rounded-lg p-3 text-xs text-slate-200 max-w-xs">
              Tap Share in Safari, then choose Add to Home Screen to launch Velocity World standalone.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Safe Margin: Single Flat Control Hint Line */}
      <div className="relative z-10 flex items-center justify-between gap-4 text-xs text-slate-200/90 hud-text-shadow">
        <p className="tracking-wide">
          WASD / Arrows Drive · Space Handbrake · C Camera · M Map · Tab Phone · Esc Pause
        </p>
        <span className="hidden sm:inline text-slate-300/80">
          Coastal Paradise · Open World Free Roam
        </span>
      </div>
    </div>
  );
};
