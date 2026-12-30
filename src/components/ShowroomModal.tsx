import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { VEHICLE_SPECS } from '../data/vehicles';
import type { PlayerSaveData, VehicleCategory } from '../game/core/types';
import { purchaseVehicle, sellVehicle } from '../game/economy/economy';

interface ShowroomModalProps {
  save: PlayerSaveData;
  onUpdateSave: (save: PlayerSaveData) => void;
  onPreview: (vehicleId: string) => void;
  onClose: () => void;
}

const CATEGORY_FILTERS: { id: 'all' | VehicleCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'sports', label: 'Sports' },
  { id: 'muscle', label: 'Muscle' },
  { id: 'monster_truck', label: 'Monster' },
  { id: 'bus', label: 'Bus' },
  { id: 'suv', label: 'SUV' },
  { id: 'offroad', label: 'Off-Road' },
  { id: 'supercar', label: 'Supercar' },
  { id: 'hypercar', label: 'Hypercar' },
  { id: 'classic', label: 'Classic' },
  { id: 'drift', label: 'Drift' },
  { id: 'rally', label: 'Rally' },
  { id: 'electric', label: 'EV' },
];

export const ShowroomModal: React.FC<ShowroomModalProps> = ({
  save,
  onUpdateSave,
  onPreview,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string>(save.selectedVehicleId);
  const [category, setCategory] = useState<'all' | VehicleCategory>('all');
  const [compareOpen, setCompareOpen] = useState(false);
  const [confirmBuy, setConfirmBuy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = category === 'all' ? VEHICLE_SPECS : VEHICLE_SPECS.filter((v) => v.category === category);
  const spec = VEHICLE_SPECS.find((v) => v.id === selectedId) ?? VEHICLE_SPECS[0];
  const activeSpec = VEHICLE_SPECS.find((v) => v.id === save.selectedVehicleId) ?? VEHICLE_SPECS[0];
  const isOwned = Boolean(save.ownedVehicles[spec.id]);
  const isActive = save.selectedVehicleId === spec.id;

  const handleSelectPreview = (id: string) => {
    setSelectedId(id);
    setConfirmBuy(false);
    setFeedback(null);
    onPreview(id);
  };

  const handleBuy = () => {
    const res = purchaseVehicle(save, spec.id);
    setConfirmBuy(false);
    if (res.ok) {
      setFeedback(`Purchased ${spec.name}! Added to your garage.`);
      onUpdateSave(res.save);
    } else {
      setFeedback(res.reason ?? 'Purchase failed.');
    }
  };

  const handleSell = () => {
    const res = sellVehicle(save, spec.id);
    if (res.ok) {
      setFeedback(`Sold ${spec.name} for 65% value.`);
      onUpdateSave(res.save);
    } else {
      setFeedback(res.reason ?? 'Cannot sell this vehicle.');
    }
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-3 sm:p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="vw-btn vw-surface-strong hover:bg-slate-800 text-slate-100 font-display font-semibold text-sm px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Drive
          </button>
          <div className="vw-surface rounded-lg px-3.5 py-2">
            <h2 className="font-display font-bold text-lg sm:text-2xl text-slate-50 leading-none">
              Veloce Showroom
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-200 mt-1">
              {VEHICLE_SPECS.length} Vehicles · {spec.year} {spec.manufacturer} · Drag to inspect
            </p>
          </div>
        </div>

        <div className="vw-surface-strong rounded-lg px-3.5 py-2 text-right pointer-events-auto shrink-0">
          <div className="text-[10px] text-slate-400 tracking-wider">VELOCITY COINS</div>
          <div className="font-mono font-bold text-base sm:text-lg text-amber-400 tabular-nums">
            {save.profile.coins.toLocaleString()} VC
          </div>
        </div>
      </div>

      {/* Bottom Showroom Selector & Action Strip */}
      <div className="vw-panel-in pointer-events-auto vw-surface-strong rounded-xl p-3 sm:p-4 w-full max-w-5xl mx-auto shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-display font-bold text-lg sm:text-xl text-slate-50">{spec.name}</span>
              <span className="text-[11px] text-amber-400 font-mono uppercase">{spec.category.replace('_', ' ')}</span>
            </div>
            <p className="text-xs text-slate-300 max-w-xl mt-0.5 line-clamp-1">{spec.description}</p>
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-300 font-mono tabular-nums">
              <span>{spec.maxSpeedKmh} KM/H</span>
              <span>{spec.horsepower} HP</span>
              <span>{spec.massKg.toLocaleString()} KG</span>
              <span>{spec.driveType}</span>
              <span className="text-sky-300">{spec.transmissionType ?? `${spec.gearRatios.length}-SPD`}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!isActive && (
              <button
                type="button"
                onClick={() => setCompareOpen((c) => !c)}
                className={`vw-btn px-3 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                  compareOpen ? 'bg-sky-500/25 border-sky-400 text-sky-200' : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {compareOpen ? 'Hide Compare' : 'Compare'}
              </button>
            )}
            {isOwned ? (
              <>
                {!isActive && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateSave({ ...save, selectedVehicleId: spec.id });
                      setFeedback(`${spec.name} selected for driving.`);
                    }}
                    className="vw-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm px-5 py-2.5 rounded-lg cursor-pointer"
                  >
                    Drive Car
                  </button>
                )}
                {isActive && (
                  <span className="inline-flex items-center gap-1.5 text-emerald-400 text-xs font-semibold px-3 py-2">
                    <Check className="w-4 h-4" /> Active
                  </span>
                )}
                {spec.price > 0 && Object.keys(save.ownedVehicles).length > 1 && (
                  <button
                    type="button"
                    onClick={handleSell}
                    className="vw-btn bg-slate-800 hover:bg-red-900/70 text-slate-200 text-xs font-medium px-3.5 py-2.5 rounded-lg cursor-pointer"
                  >
                    Sell ({Math.round(spec.price * 0.65).toLocaleString()})
                  </button>
                )}
              </>
            ) : !confirmBuy ? (
              <button
                type="button"
                onClick={() => setConfirmBuy(true)}
                className="vw-btn bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm px-5 py-2.5 rounded-lg cursor-pointer"
              >
                Buy · {spec.price.toLocaleString()} VC
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleBuy}
                  className="vw-btn bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs px-4 py-2.5 rounded-lg cursor-pointer"
                >
                  Confirm {spec.price.toLocaleString()} VC
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmBuy(false)}
                  className="vw-btn bg-slate-800 text-slate-200 text-xs px-3 py-2.5 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Quick Compare vs Active Vehicle */}
        {compareOpen && !isActive && (
          <div className="vw-panel-in mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900/80 border border-sky-500/25 rounded-lg p-2.5 text-[11px] font-mono tabular-nums">
            {[
              ['TOP SPEED', spec.maxSpeedKmh, activeSpec.maxSpeedKmh, 'KM/H'],
              ['POWER', spec.horsepower, activeSpec.horsepower, 'HP'],
              ['HANDLING', spec.baseStats.handling, activeSpec.baseStats.handling, ''],
              ['WEIGHT', spec.massKg, activeSpec.massKg, 'KG'],
            ].map(([label, a, b, unit]) => {
              const diff = (a as number) - (b as number);
              const good = label === 'WEIGHT' ? diff < 0 : diff > 0;
              return (
                <div key={String(label)} className="flex flex-col">
                  <span className="text-[10px] text-slate-400">{label}</span>
                  <span className="text-slate-100 font-bold">
                    {String(a)} {unit}{' '}
                    <span className={diff === 0 ? 'text-slate-400' : good ? 'text-emerald-400' : 'text-red-400'}>
                      ({diff > 0 ? `+${diff}` : diff})
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {feedback && <div className="mt-2 text-xs text-amber-300 font-medium">{feedback}</div>}

        {/* Category Filter Tabs */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_FILTERS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`vw-btn px-2.5 py-1 rounded-md text-[11px] font-display font-semibold whitespace-nowrap cursor-pointer ${
                category === cat.id
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Scrollable Vehicle Grid */}
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 max-h-32 sm:max-h-36 overflow-y-auto pr-1">
          {filtered.map((v) => {
            const active = v.id === spec.id;
            const owned = Boolean(save.ownedVehicles[v.id]);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => handleSelectPreview(v.id)}
                className={`vw-btn p-2 rounded-lg text-left border cursor-pointer ${
                  active
                    ? 'bg-slate-800 border-amber-500 text-slate-50'
                    : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: v.defaultColor }}
                  />
                  <span className="font-display font-semibold text-xs truncate">{v.name}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[10px] font-mono text-slate-400">
                  <span>{owned ? 'Owned' : `${v.price.toLocaleString()} VC`}</span>
                  <span className="text-slate-500">{v.gearRatios.length}G</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

