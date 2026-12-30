import React from 'react';
import type { HudSnapshot } from '../game/core/types';

interface SpeedometerProps {
  hud: HudSnapshot;
  speedUnit: 'kmh' | 'mph';
  shiftLights: boolean;
  onToggleUnit: () => void;
}

const ARC_START_DEG = -132;
const ARC_END_DEG = 132;
const ARC_SPAN_DEG = ARC_END_DEG - ARC_START_DEG;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const Speedometer: React.FC<SpeedometerProps> = ({
  hud,
  speedUnit,
  shiftLights,
  onToggleUnit,
}) => {
  const redline = Math.max(3000, hud.redlineRpm);
  const rpmNorm = Math.max(0, Math.min(1, hud.rpm / redline));
  const needleAngle = ARC_START_DEG + rpmNorm * ARC_SPAN_DEG;
  const isRedline = rpmNorm >= 0.89;
  const gearLabel = hud.gear === -1 ? 'R' : hud.gear === 0 ? 'N' : String(hud.gear);
  const displaySpeed =
    speedUnit === 'mph' ? Math.round(hud.speedKmh * 0.621371) : hud.speedKmh;

  const shiftLampCount = 8;
  const litLamps = shiftLights ? Math.round(Math.max(0, (rpmNorm - 0.52) / 0.44) * shiftLampCount) : 0;

  return (
    <div
      className="vw-surface rounded-xl sm:rounded-2xl px-2 py-1.5 sm:px-4 sm:py-2.5 flex flex-col items-center mb-[88px] sm:mb-0 min-w-[106px] sm:min-w-[208px] pointer-events-auto"
      data-testid="speedometer-cluster"
    >
      {/* Optional Progressive Shift Lights Strip */}
      {shiftLights && (
        <div className="hidden sm:flex items-center gap-1 mb-1" aria-hidden="true">
          {Array.from({ length: shiftLampCount }).map((_, idx) => {
            const on = idx < litLamps;
            const color =
              idx >= 6 ? '#ef4444' : idx >= 4 ? '#f59e0b' : '#22c55e';
            return (
              <span
                key={idx}
                className={`w-3.5 h-1 rounded-xs transition-opacity duration-75 ${
                  on && isRedline ? 'vw-redline-pulse' : ''
                }`}
                style={{
                  backgroundColor: on ? color : 'rgba(148,163,184,0.2)',
                  opacity: on ? 1 : 0.45,
                }}
              />
            );
          })}
        </div>
      )}

      {/* Analog SVG Tachometer + Centered Digital Speed & Gear */}
      <div className="relative w-[96px] h-[68px] sm:w-[186px] sm:h-[132px]">
        <svg viewBox="0 0 180 132" className="w-full h-full overflow-visible">
          {/* Outer Base Track */}
          <path
            d={describeArc(90, 92, 68, ARC_START_DEG, ARC_END_DEG)}
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Redline Warning Arc */}
          <path
            d={describeArc(90, 92, 68, ARC_START_DEG + ARC_SPAN_DEG * 0.84, ARC_END_DEG)}
            fill="none"
            stroke={isRedline ? '#ef4444' : 'rgba(239,68,68,0.5)'}
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Active RPM Fill Arc */}
          <path
            d={describeArc(90, 92, 68, ARC_START_DEG, Math.max(ARC_START_DEG + 1, needleAngle))}
            fill="none"
            stroke={isRedline ? '#ef4444' : rpmNorm > 0.68 ? '#f59e0b' : '#38bdf8'}
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Radial Tick Marks */}
          {Array.from({ length: 13 }).map((_, i) => {
            const frac = i / 12;
            const ang = ARC_START_DEG + frac * ARC_SPAN_DEG;
            const major = i % 2 === 0;
            const p1 = polarToCartesian(90, 92, major ? 54 : 58, ang);
            const p2 = polarToCartesian(90, 92, 62, ang);
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={frac >= 0.84 ? '#ef4444' : major ? '#cbd5e1' : 'rgba(148,163,184,0.5)'}
                strokeWidth={major ? 2 : 1.2}
                strokeLinecap="round"
              />
            );
          })}

          {/* Animated Tachometer Needle */}
          <g
            style={{
              transform: `rotate(${needleAngle.toFixed(1)}deg)`,
              transformOrigin: '90px 92px',
              transition: 'transform 75ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <polygon points="88.3,94 90,34 91.7,94" fill={isRedline ? '#ef4444' : '#f8fafc'} />
            <circle cx="90" cy="92" r="5" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
          </g>
        </svg>

        {/* Digital Speed Readout inside arc */}
        <div className="absolute inset-x-0 bottom-[6px] sm:bottom-[14px] flex flex-col items-center leading-none pointer-events-none">
          <div className="flex items-baseline gap-1">
            <span
              data-testid="hud-speed"
              className={`font-display font-bold text-xl sm:text-[42px] tabular-nums tracking-tight ${
                isRedline ? 'text-red-300' : 'text-slate-50'
              }`}
            >
              {displaySpeed}
            </span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleUnit();
            }}
            aria-label="Toggle speed unit"
            className="pointer-events-auto mt-0.5 text-[8px] sm:text-[10px] font-mono font-semibold text-slate-400 hover:text-amber-300 tracking-widest uppercase cursor-pointer"
          >
            {speedUnit === 'mph' ? 'MPH' : 'KM/H'}
          </button>
        </div>

        {/* Animated Gear Indicator Badge */}
        <div
          key={`gear-${gearLabel}`}
          className={`vw-gear-pop absolute top-[-2px] right-[-2px] sm:top-[6px] sm:right-[4px] w-5 h-5 sm:w-9 sm:h-9 rounded-md sm:rounded-lg flex items-center justify-center font-display font-bold text-[11px] sm:text-lg border ${
            hud.gear === -1
              ? 'bg-red-950/90 border-red-400/70 text-red-200'
              : isRedline
              ? 'bg-red-600/90 border-red-300 text-white'
              : 'bg-slate-900/95 border-amber-500/60 text-amber-400'
          }`}
          data-testid="hud-gear"
        >
          {gearLabel}
        </div>
      </div>

      {/* Bottom Telemetry Line: Gearbox · RPM · ABS / TCS / HB */}
      <div className="mt-0.5 w-full flex items-center justify-between gap-2 text-[9px] sm:text-[10px] font-mono tabular-nums text-slate-400 border-t border-white/10 pt-1">
        <span className="truncate max-w-[78px] sm:max-w-[104px] text-slate-300">
          {hud.transmissionType ?? `${hud.gearCount ?? 6}-SPD`}
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          {hud.absActive && <span className="text-amber-400 font-bold">ABS</span>}
          {hud.tcsActive && <span className="text-sky-400 font-bold">TCS</span>}
          {hud.handbrake && <span className="text-red-400 font-bold">HB</span>}
          {!hud.absActive && !hud.tcsActive && !hud.handbrake && (
            <span>{Math.round(hud.rpm / 100) / 10}k RPM</span>
          )}
        </span>
      </div>
    </div>
  );
};
