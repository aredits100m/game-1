import React from 'react';
import {
  Camera,
  Compass,
  Flag,
  Pause,
  ShieldAlert,
  Smartphone,
  Video,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { BUILDINGS, GARAGE_LOCATIONS, ROAD_SEGMENTS, SHOWROOM_HUB } from '../data/worldData';
import { formatTime } from '../game/core/math';
import type { HudSnapshot, MinimapEntity } from '../game/core/types';
import { Speedometer } from './Speedometer';

interface GameHUDProps {
  hud: HudSnapshot;
  entities: MinimapEntity[];
  muted: boolean;
  speedUnit: 'kmh' | 'mph';
  shiftLights: boolean;
  showPerfOverlay: boolean;
  onToggleMute: () => void;
  onToggleUnit: () => void;
  onToggleFreeCam: () => void;
  onCycleCamera: () => void;
  onPause: () => void;
  onOpenPhone: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onTriggerInteract: () => void;
  onCancelRace: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  entities,
  muted,
  speedUnit,
  shiftLights,
  showPerfOverlay,
  onToggleMute,
  onToggleUnit,
  onToggleFreeCam,
  onCycleCamera,
  onPause,
  onOpenPhone,
  onOpenMap,
  onOpenGarage,
  onTriggerInteract,
  onCancelRace,
}) => {
  const mapRange = 190; // meters shown across minimap radius
  const freeCamOn = Boolean(hud.freeCamActive);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Minimap + Status | Center Race Banner | Right Utility Controls */}
      <div className="flex items-start justify-between gap-1.5 sm:gap-3">
        {/* Top-Left Cluster: Live Road Radar Minimap + Region / Coins / Wanted */}
        <div className="flex items-start gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Open World Map"
            className="vw-btn pointer-events-auto relative w-[68px] h-[68px] sm:w-36 sm:h-36 rounded-full vw-surface overflow-hidden shadow-lg cursor-pointer shrink-0"
          >
            <svg viewBox="-100 -100 200 200" className="w-full h-full">
              <circle cx="0" cy="0" r="98" fill="#0d1724" />
              <g
                transform={`rotate(${(hud.playerHeading * 180) / Math.PI}) scale(${100 / mapRange}) translate(${-hud.playerX}, ${-hud.playerZ})`}
              >
                <rect x="-520" y="191" width="1040" height="420" fill="#0b4f78" />
                {BUILDINGS.map((b) => (
                  <rect
                    key={b.id}
                    x={b.x - b.w / 2}
                    y={b.z - b.d / 2}
                    width={b.w}
                    height={b.d}
                    rx={2}
                    fill={
                      b.style === 'garage_hub'
                        ? '#92400e'
                        : b.style === 'showroom_hub'
                        ? '#075985'
                        : '#1e293b'
                    }
                    stroke="#334155"
                    strokeWidth={1.5}
                  />
                ))}
                {ROAD_SEGMENTS.map((seg) => (
                  <line
                    key={seg.id}
                    x1={seg.x1}
                    y1={seg.z1}
                    x2={seg.x2}
                    y2={seg.z2}
                    stroke={
                      seg.type === 'boulevard'
                        ? '#64748b'
                        : seg.type === 'highway'
                        ? '#475569'
                        : seg.type === 'drag'
                        ? '#7c2d12'
                        : '#334155'
                    }
                    strokeWidth={seg.width * 0.96}
                    strokeLinecap="round"
                  />
                ))}
                <line x1={0} y1={185} x2={0} y2={-210} stroke="#f59e0b" strokeWidth={2.2} strokeOpacity={0.55} />
                {hud.gpsRoute && hud.gpsRoute.length >= 2 && (
                  <polyline
                    points={hud.gpsRoute.map((p) => `${p.x},${p.z}`).join(' ')}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {GARAGE_LOCATIONS.map((g) => (
                  <circle key={g.id} cx={g.doorX} cy={g.doorZ} r="9" fill={g.accentHex} stroke="#0f172a" strokeWidth="2.5" />
                ))}
                <circle cx={SHOWROOM_HUB.x} cy={SHOWROOM_HUB.z - 12} r="9" fill="#38bdf8" stroke="#0f172a" strokeWidth="2.5" />
                {entities.map((e, i) => {
                  const color =
                    e.kind === 'checkpoint'
                      ? '#f59e0b'
                      : e.kind === 'coin'
                      ? '#fbbf24'
                      : e.kind === 'police'
                      ? '#ef4444'
                      : e.kind === 'opponent'
                      ? '#38bdf8'
                      : '#cbd5e1';
                  const r = e.kind === 'checkpoint' ? 12 : e.kind === 'coin' ? 6.5 : e.kind === 'traffic' ? 4.5 : 5.5;
                  return <circle key={i} cx={e.x} cy={e.z} r={r} fill={color} />;
                })}
                {hud.waypoint && (
                  <circle cx={hud.waypoint.x} cy={hud.waypoint.z} r="12" fill="none" stroke="#f59e0b" strokeWidth="4.5" />
                )}
              </g>
              <circle cx="0" cy="0" r="96" fill="none" stroke="rgba(148,163,184,0.3)" strokeWidth="2.5" />
              <g transform={`rotate(${(hud.playerHeading * 180) / Math.PI})`}>
                <circle cx="0" cy="-84" r="9" fill="#0f172a" stroke="#f59e0b" strokeWidth="2" />
                <text x="0" y="-80.5" textAnchor="middle" fill="#f8fafc" fontSize="10" fontWeight="700">
                  N
                </text>
              </g>
              <polygon points="0,-11 7.5,8.5 0,4.5 -7.5,8.5" fill="#f8fafc" stroke="#090d16" strokeWidth="1.8" />
            </svg>
          </button>

          <div className="flex flex-col gap-1.5 min-w-0">
            <div className="vw-surface rounded-lg px-2 py-1 sm:px-3 sm:py-1.5 text-left min-w-0">
              <div className="text-[11px] sm:text-sm font-semibold text-slate-50 leading-tight truncate max-w-[104px] sm:max-w-none">
                {hud.regionName}
              </div>
              <div className="mt-0.5 flex items-center gap-1 sm:gap-2 text-[10px] sm:text-xs text-amber-400 font-mono tabular-nums font-bold whitespace-nowrap">
                <span>{hud.coins.toLocaleString()} VC</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-slate-200 font-sans font-medium">Lv {hud.level}</span>
              </div>

              {hud.waypoint && hud.gpsDistanceM > 0 && (
                <div className="mt-1 text-[10px] sm:text-[11px] font-mono text-amber-300 leading-tight truncate max-w-[120px] sm:max-w-[190px]">
                  GPS · {hud.gpsDistanceM}m · {hud.waypoint.label}
                </div>
              )}

              {hud.wantedLevel > 0 && (
                <div className="mt-1.5 inline-flex items-center gap-1.5 bg-red-950/90 border border-red-500/60 px-2 py-0.5 rounded text-[11px] font-display font-bold text-red-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
                  <span>Wanted {hud.wantedLevel}</span>
                  <span className="text-red-300 font-normal">· {hud.wantedState}</span>
                </div>
              )}
            </div>

            {/* Optional FPS & Performance Diagnostics Overlay */}
            {showPerfOverlay && hud.perf && (
              <div
                data-testid="perf-overlay"
                className="vw-panel-in vw-surface rounded-lg px-2.5 py-1.5 text-[10px] font-mono tabular-nums text-slate-200 leading-snug"
              >
                <div className="flex items-center gap-2 font-bold">
                  <span className={hud.perf.currentFps >= 45 ? 'text-emerald-400' : hud.perf.currentFps >= 28 ? 'text-amber-400' : 'text-red-400'}>
                    {hud.perf.currentFps} FPS
                  </span>
                  <span className="text-slate-400">AVG {hud.perf.avgFps}</span>
                  <span className="text-slate-400">{hud.perf.frameTimeMs}ms</span>
                </div>
                <div className="text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <span className="uppercase text-sky-300">{hud.perf.qualityTier}</span>
                  <span>·</span>
                  <span>TR {hud.perf.activeTraffic}</span>
                  <span>·</span>
                  <span>DC {hud.perf.drawCalls}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Top: Active Race Telemetry or Subtle Notification */}
        <div className="hidden sm:flex flex-col items-center gap-2 flex-1 max-w-md pointer-events-none">
          {hud.race && (
            <div className="vw-panel-in vw-surface rounded-lg px-4 py-2 flex items-center gap-4 pointer-events-auto">
              <div className="text-center">
                <div className="text-[10px] text-slate-400 tracking-wider">POS</div>
                <div className="font-display font-bold text-xl text-amber-400 tabular-nums leading-none">
                  {hud.race.position}/{hud.race.totalRacers}
                </div>
              </div>
              <div className="h-7 w-px bg-white/15" />
              <div className="text-center">
                <div className="text-[10px] text-slate-400 tracking-wider">
                  {hud.race.mode === 'drift' ? 'DRIFT' : 'LAP'}
                </div>
                <div className="font-display font-bold text-xl text-slate-100 tabular-nums leading-none">
                  {hud.race.mode === 'drift'
                    ? hud.race.driftScore.toLocaleString()
                    : `${hud.race.lap}/${hud.race.totalLaps}`}
                </div>
              </div>
              <div className="h-7 w-px bg-white/15" />
              <div className="text-center">
                <div className="text-[10px] text-slate-400 tracking-wider">TIME</div>
                <div className="font-mono font-bold text-lg text-slate-100 tabular-nums leading-none">
                  {formatTime(hud.race.elapsedSec)}
                </div>
              </div>
              <button
                type="button"
                onClick={onCancelRace}
                aria-label="Leave race"
                className="vw-btn ml-1 text-slate-400 hover:text-red-400 text-xs cursor-pointer"
                title="Leave race"
              >
                <Flag className="w-4 h-4" />
              </button>
            </div>
          )}

          {hud.race?.phase === 'countdown' && (
            <div className="vw-gear-pop font-display font-bold text-6xl text-amber-400 hud-text-shadow mt-10">
              {hud.race.countdown === 0 ? 'GO' : hud.race.countdown}
            </div>
          )}

          {hud.race?.wrongWay && (
            <div className="vw-toast-in bg-red-600/90 text-white font-display font-bold text-sm px-4 py-1 rounded">
              WRONG WAY
            </div>
          )}

          {hud.notification && (
            <div
              key={hud.notification.id}
              className={`vw-toast-in vw-surface rounded-md px-3.5 py-1.5 text-xs font-medium ${
                hud.notification.tone === 'reward'
                  ? 'text-amber-300 border-amber-500/40'
                  : hud.notification.tone === 'alert'
                  ? 'text-red-300 border-red-500/40'
                  : 'text-slate-100'
              }`}
            >
              {hud.notification.text}
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Icon Strip + Dedicated FREE CAM button */}
        <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="btn-free-cam"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFreeCam();
            }}
            aria-label="Toggle Free Camera"
            aria-pressed={freeCamOn}
            title="Free Camera"
            className={`vw-btn h-8 sm:h-9 px-2 sm:px-3 rounded-lg flex items-center gap-1.5 text-[10px] sm:text-xs font-display font-bold cursor-pointer whitespace-nowrap border ${
              freeCamOn
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'vw-surface hover:bg-slate-800 text-slate-100 border-white/10'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{freeCamOn ? 'EXIT CAM' : 'FREE CAM'}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPhone();
            }}
            aria-label="Open Smartphone"
            title="Smartphone (Tab)"
            className="vw-btn vw-surface hover:bg-slate-800 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-400" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMap();
            }}
            aria-label="Open Map"
            title="Map (M)"
            className="vw-btn vw-surface hover:bg-slate-800 w-9 h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer hidden sm:flex"
          >
            <Compass className="w-4 h-4 text-emerald-400" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGarage();
            }}
            aria-label="Open Garage"
            title="Garage"
            className="vw-btn vw-surface hover:bg-slate-800 w-9 h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer hidden sm:flex"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleCamera();
            }}
            aria-label="Switch Camera"
            title="Camera (C)"
            className="vw-btn vw-surface hover:bg-slate-800 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title="Mute (U)"
            className="vw-btn vw-surface hover:bg-slate-800 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Game"
            title="Pause (Esc)"
            className="vw-btn vw-surface hover:bg-slate-800 w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-slate-100 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Nearby Hub Prompt | Drift Banner | Analog+Digital Speedometer */}
      <div className="flex items-end justify-between gap-4">
        <div className="flex flex-col items-start gap-2">
          {freeCamOn && (
            <div className="hidden sm:block vw-panel-in vw-surface rounded-lg px-3.5 py-2 text-xs text-amber-200 border border-amber-500/40">
              Free Cam Active · WASD Move · Drag Look · Q/E Height · Wheel Zoom · Shift Fast · Esc Exit
            </div>
          )}
          {hud.nearbyPrompt && !freeCamOn && (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="vw-btn pointer-events-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs sm:text-sm px-4 py-2 rounded-lg shadow-lg cursor-pointer"
            >
              {hud.nearbyPrompt.label} [E]
            </button>
          )}
          {hud.driftBanner && !freeCamOn && (
            <div className="vw-panel-in vw-surface rounded-lg px-3 py-1.5 border border-amber-400/40 inline-block">
              <div className="font-display font-bold italic text-lg sm:text-xl text-amber-400 leading-tight">
                {hud.driftBanner}
              </div>
              {hud.driftTelemetry && (
                <div className="flex items-center gap-2.5 text-[10px] font-mono text-slate-200 mt-0.5 tabular-nums">
                  <span>{hud.driftTelemetry.angleDeg}°</span>
                  <span>{hud.driftTelemetry.speedKmh} km/h</span>
                  <span>{hud.driftTelemetry.distanceM} m</span>
                  <span className="text-amber-300 font-bold">{hud.driftTelemetry.combo}×</span>
                  <span className="text-sky-300 uppercase">{hud.driftTelemetry.surface.replace('_', ' ')}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Hide Speedometer while Free Camera is open for unobstructed framing */}
        {!freeCamOn && (
          <Speedometer
            hud={hud}
            speedUnit={speedUnit}
            shiftLights={shiftLights}
            onToggleUnit={onToggleUnit}
          />
        )}
      </div>
    </div>
  );
};

