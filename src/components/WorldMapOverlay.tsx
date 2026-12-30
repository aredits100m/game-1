import React, { useMemo, useState } from 'react';
import { ArrowLeft, Flag, MapPin, Navigation, RotateCcw, Wrench, ZoomIn, ZoomOut } from 'lucide-react';
import {
  COLLECTIBLE_COINS,
  computeGpsRoute,
  GARAGE_LOCATIONS,
  RACE_EVENTS,
  ROAD_SEGMENTS,
  SHOWROOM_HUB,
  WORLD_REGIONS,
} from '../data/worldData';

interface WorldMapOverlayProps {
  playerX: number;
  playerZ: number;
  collectedCoins: string[];
  waypoint: { x: number; z: number; label: string } | null;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onTeleport: (x: number, z: number, heading: number, label: string) => void;
  onStartRace: (eventId: string) => void;
  onClose: () => void;
}

export const WorldMapOverlay: React.FC<WorldMapOverlayProps> = ({
  playerX,
  playerZ,
  collectedCoins,
  waypoint,
  onSetWaypoint,
  onTeleport,
  onStartRace,
  onClose,
}) => {
  const [view, setView] = useState<'map' | 'regions'>('map');
  const [zoom, setZoom] = useState<number>(1.0);
  const [selectedPin, setSelectedPin] = useState<{
    title: string;
    subtitle: string;
    x: number;
    z: number;
    eventId?: string;
  } | null>(null);

  const collectedSet = new Set(collectedCoins);

  const previewTarget = selectedPin ?? waypoint;
  const gpsPreview = useMemo(() => {
    if (!previewTarget) return null;
    return computeGpsRoute(playerX, playerZ, previewTarget.x, previewTarget.z);
  }, [playerX, playerZ, previewTarget]);

  const spanW = 1950 / zoom;
  const spanH = 1850 / zoom;
  const cx = zoom > 1.05 ? playerX * 0.45 : 0;
  const cy = zoom > 1.05 ? playerZ * 0.45 - 80 : -150;
  const viewBox = `${cx - spanW / 2} ${cy - spanH / 2} ${spanW} ${spanH}`;

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/94 flex flex-col p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="vw-surface hover:bg-slate-800 text-slate-100 font-display font-semibold text-sm px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div>
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-50 leading-none">
              World Map
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              All 10 regions unlocked · 2.1 km × 2.1 km interconnected streaming world
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {view === 'map' && (
            <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg">
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.35).toFixed(2))))}
                className="p-1.5 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-mono text-amber-400 px-1.5 tabular-nums">{zoom.toFixed(1)}×</span>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.35).toFixed(2))))}
                className="p-1.5 rounded text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Reset zoom"
                onClick={() => setZoom(1.0)}
                className="p-1.5 rounded text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setView('map')}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                view === 'map' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Interactive Map
            </button>
            <button
              type="button"
              onClick={() => setView('regions')}
              className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                view === 'regions' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              10 Regions
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 pt-4 min-h-0">
        {/* Interactive Zoomable Vector Map */}
        <div className="relative bg-[#0c1525] border border-white/10 rounded-xl overflow-hidden flex items-center justify-center">
          {view === 'map' ? (
            <svg
              viewBox={viewBox}
              className="w-full h-full max-h-[76vh]"
              onWheel={(e) => {
                setZoom((z) =>
                  Math.max(0.75, Math.min(3.5, Number((z + (e.deltaY < 0 ? 0.25 : -0.25)).toFixed(2))))
                );
              }}
            >
              {/* Biome Regions Shaded Base */}
              <rect x="-1200" y="-1200" width="2400" height="2400" fill="#13221c" />
              <rect x="-1200" y="660" width="2400" height="540" fill="#0b4f78" opacity="0.82" /> {/* Far South Ocean */}
              <rect x="-980" y="-920" width="760" height="680" fill="#5c4223" opacity="0.55" /> {/* Desert */}
              <rect x="240" y="-860" width="720" height="640" fill="#2a243d" opacity="0.55" /> {/* Luxury */}
              <rect x="-240" y="-820" width="480" height="580" fill="#273236" opacity="0.7" /> {/* Mountains */}
              <rect x="-220" y="-1020" width="440" height="210" fill="#2c2142" opacity="0.75" /> {/* Secret */}
              <rect x="-920" y="160" width="660" height="520" fill="#264021" opacity="0.78" /> {/* Countryside */}
              <rect x="240" y="160" width="700" height="520" fill="#123a27" opacity="0.84" /> {/* Forest */}
              <rect x="-260" y="210" width="500" height="470" fill="#0b4f78" opacity="0.88" /> {/* Coastal Paradise Bay */}
              <rect x="-260" y="192" width="500" height="24" fill="#d4b483" opacity="0.75" /> {/* Golden Beach */}
              <rect x="408" y="160" width="24" height="500" fill="#0ea5e9" opacity="0.78" /> {/* Tropical River */}
              <ellipse cx="-280" cy="-430" rx="108" ry="82" fill="#c2b293" opacity="0.65" /> {/* Alpine Lake Shore */}
              <ellipse cx="-280" cy="-430" rx="94" ry="70" fill="#0d9488" opacity="0.92" /> {/* Emerald Alpine Lake */}
              <rect x="-860" y="-210" width="640" height="340" fill="#272f3b" opacity="0.75" /> {/* Industrial */}
              <rect x="220" y="-210" width="640" height="340" fill="#291d1d" opacity="0.6" /> {/* Racing Valley */}

              {/* Connected Road Network */}
              {ROAD_SEGMENTS.map((seg) => (
                <line
                  key={seg.id}
                  x1={seg.x1}
                  y1={seg.z1}
                  x2={seg.x2}
                  y2={seg.z2}
                  stroke={
                    seg.type === 'boulevard'
                      ? '#94a3b8'
                      : seg.type === 'highway'
                      ? '#64748b'
                      : seg.type === 'drag'
                      ? '#b91c1c'
                      : seg.type === 'dirt'
                      ? '#a16207'
                      : '#475569'
                  }
                  strokeWidth={Math.max(12, seg.width * 0.9)}
                  strokeLinecap="round"
                />
              ))}

              {/* Region Labels */}
              {WORLD_REGIONS.map((reg) => (
                <text
                  key={reg.id}
                  x={reg.centerX}
                  y={reg.centerZ - 42}
                  fill={reg.paletteColor}
                  fontSize={36}
                  fontWeight="700"
                  textAnchor="middle"
                  opacity={0.72}
                  fontFamily="'Chakra Petch', sans-serif"
                  pointerEvents="none"
                >
                  {reg.name.toUpperCase()}
                </text>
              ))}

              {/* Live GPS Route Preview Polyline */}
              {gpsPreview && gpsPreview.points.length >= 2 && (
                <polyline
                  points={gpsPreview.points.map((p) => `${p.x},${p.z}`).join(' ')}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={14}
                  strokeDasharray="24 14"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Collectible Coins */}
              {COLLECTIBLE_COINS.filter((c) => !collectedSet.has(c.id)).map((c) => (
                <circle
                  key={c.id}
                  cx={c.x}
                  cy={c.z}
                  r={14}
                  fill="#fbbf24"
                  stroke="#0f172a"
                  strokeWidth={4}
                  className="cursor-pointer"
                  onClick={() =>
                    setSelectedPin({
                      title: 'Velocity Coin Token',
                      subtitle: `${c.value} VC · ${c.region}`,
                      x: c.x,
                      z: c.z,
                    })
                  }
                />
              ))}

              {/* All 3 Enterable Physical Garages */}
              {GARAGE_LOCATIONS.map((g) => (
                <g
                  key={g.id}
                  className="cursor-pointer"
                  onClick={() =>
                    setSelectedPin({
                      title: g.label,
                      subtitle: `${g.region} · ${g.isSecret ? 'Hidden Custom Garage' : 'Drive-in Customization & Tuning'}`,
                      x: g.doorX,
                      z: g.doorZ,
                    })
                  }
                >
                  <rect
                    x={g.doorX - 24}
                    y={g.doorZ - 24}
                    width="48"
                    height="48"
                    rx="10"
                    fill={g.accentHex}
                    stroke="#090d16"
                    strokeWidth="6"
                  />
                  <text x={g.doorX} y={g.doorZ + 11} textAnchor="middle" fill="#090d16" fontSize="30" fontWeight="800">
                    {g.isSecret ? '?' : 'G'}
                  </text>
                </g>
              ))}

              {/* Showroom */}
              <g
                className="cursor-pointer"
                onClick={() =>
                  setSelectedPin({
                    title: SHOWROOM_HUB.label,
                    subtitle: 'Browse & Buy 6 Vehicles',
                    x: SHOWROOM_HUB.x,
                    z: SHOWROOM_HUB.z - 12,
                  })
                }
              >
                <rect x={SHOWROOM_HUB.x - 24} y={SHOWROOM_HUB.z - 36} width="48" height="48" rx="10" fill="#38bdf8" stroke="#090d16" strokeWidth="6" />
                <text x={SHOWROOM_HUB.x} y={SHOWROOM_HUB.z - 1} textAnchor="middle" fill="#090d16" fontSize="30" fontWeight="800">
                  S
                </text>
              </g>

              {/* Race Event Pins */}
              {RACE_EVENTS.map((ev) => {
                const start = ev.checkpoints[0];
                return (
                  <g
                    key={ev.id}
                    className="cursor-pointer"
                    onClick={() =>
                      setSelectedPin({
                        title: ev.name,
                        subtitle: `${ev.mode.replace('_', ' ')} · ${ev.rewardCoins.toLocaleString()} VC`,
                        x: start.x,
                        z: start.z,
                        eventId: ev.id,
                      })
                    }
                  >
                    <circle cx={start.x} cy={start.z} r={22} fill="#ef4444" stroke="#f8fafc" strokeWidth="5" />
                    <text x={start.x} y={start.z + 9} textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="800">
                      R
                    </text>
                  </g>
                );
              })}

              {/* Player Position */}
              <circle cx={playerX} cy={playerZ} r={24} fill="#f8fafc" stroke="#f59e0b" strokeWidth="8" />
            </svg>
          ) : (
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full h-full overflow-y-auto">
              {WORLD_REGIONS.map((reg) => (
                <div
                  key={reg.id}
                  className="bg-slate-900/90 border border-white/10 rounded-lg p-3.5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-sm text-slate-100">{reg.name}</span>
                      <span className="text-[10px] font-semibold text-emerald-400">Drivable</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{reg.description}</p>
                  </div>
                  <div className="mt-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSetWaypoint(reg.centerX, reg.centerZ, reg.name)}
                      className="text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
                    >
                      Set GPS
                    </button>
                    <button
                      type="button"
                      onClick={() => onTeleport(reg.centerX, reg.centerZ, 0, reg.name)}
                      className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                    >
                      Fast Travel →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Info & Event List Panel */}
        <div className="bg-slate-900/90 border border-white/10 rounded-xl p-4 flex flex-col gap-3 overflow-y-auto">
          {selectedPin ? (
            <div className="pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-semibold">
                <MapPin className="w-3.5 h-3.5" /> Selected Location
              </div>
              <h3 className="font-display font-bold text-lg text-slate-50 mt-1">{selectedPin.title}</h3>
              <p className="text-xs text-slate-300 capitalize">{selectedPin.subtitle}</p>
              {gpsPreview && (
                <p className="text-[11px] font-mono text-amber-300 mt-1">
                  Estimated road distance: {gpsPreview.distanceM} m
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSetWaypoint(selectedPin.x, selectedPin.z, selectedPin.title)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold px-3 py-2 rounded-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Navigation className="w-3.5 h-3.5" /> Set GPS Route
                </button>
                <button
                  type="button"
                  onClick={() => onTeleport(selectedPin.x, selectedPin.z, 0, selectedPin.title)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold px-3 py-2 rounded-md cursor-pointer"
                >
                  Fast Travel
                </button>
                {selectedPin.eventId && (
                  <button
                    type="button"
                    onClick={() => onStartRace(selectedPin.eventId!)}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs px-3.5 py-2 rounded-md cursor-pointer"
                  >
                    Start Race
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-400 pb-2 border-b border-white/10">
              Scroll or use zoom controls to inspect all 10 regions. Tap any marker to calculate a road GPS route or fast travel.
            </div>
          )}

          <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-amber-400" /> Enterable Garages & Hubs
          </div>
          <div className="grid grid-cols-2 gap-2">
            {GARAGE_LOCATIONS.map((g) => (
              <button
                key={g.id}
                type="button"
                title={g.label}
                onClick={() => {
                  const headingToDoor = Math.atan2(g.doorX - g.x, g.doorZ - g.z);
                  onTeleport(g.doorX, g.doorZ, headingToDoor, g.label);
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] py-2 px-2.5 rounded-md text-left cursor-pointer border border-white/10"
              >
                <div className="font-semibold leading-snug">{g.isSecret ? 'Secret Alpine Garage' : g.label}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{g.isSecret ? 'Hidden Zone' : g.region}</div>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onTeleport(SHOWROOM_HUB.x, SHOWROOM_HUB.z - 12, Math.PI, SHOWROOM_HUB.label)}
              className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-[11px] py-2 px-2.5 rounded-md text-left cursor-pointer border border-white/10"
            >
              <div className="font-semibold leading-snug">Veloce Showroom</div>
              <div className="text-[10px] text-sky-400 mt-0.5">6 Vehicles</div>
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-200 mt-1 flex items-center gap-1.5">
            <Flag className="w-3.5 h-3.5 text-red-400" /> Racing Events
          </div>
          <div className="space-y-2">
            {RACE_EVENTS.map((ev) => (
              <div key={ev.id} className="bg-slate-950/70 border border-white/10 rounded-lg p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-semibold text-xs text-slate-100">{ev.name}</span>
                  <span className="text-[11px] font-mono text-amber-400">{ev.rewardCoins.toLocaleString()} VC</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 capitalize">
                  {ev.mode.replace('_', ' ')} · {ev.region} · {ev.difficulty}
                </div>
                <button
                  type="button"
                  onClick={() => onStartRace(ev.id)}
                  className="mt-2 w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs py-1.5 rounded cursor-pointer"
                >
                  Race Now
                </button>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 pt-2 border-t border-white/10">
            Coins collected: {collectedCoins.length} / {COLLECTIBLE_COINS.length}
          </div>
        </div>
      </div>
    </div>
  );
};
