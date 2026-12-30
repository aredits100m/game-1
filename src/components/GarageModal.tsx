import React, { useState } from 'react';
import { ArrowLeft, Check, Palette, Wrench } from 'lucide-react';
import { getUpgradeCost, PAINT_SWATCHES, RIM_SWATCHES, UPGRADE_CATEGORIES } from '../data/economyData';
import { computeEffectiveVehicleRatings, getVehicleSpec } from '../data/vehicles';
import type {
  BumperStyle,
  DecalStyle,
  PaintFinish,
  PlayerSaveData,
  RimStyle,
  SpoilerStyle,
  UpgradeKey,
  VehicleCustomization,
} from '../game/core/types';
import { applyCustomization, purchaseUpgrade } from '../game/economy/economy';

interface GarageModalProps {
  save: PlayerSaveData;
  garageName?: string;
  onUpdateSave: (save: PlayerSaveData) => void;
  onToggleInterior?: (enabled: boolean) => void;
  onClose: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  save,
  garageName,
  onUpdateSave,
  onToggleInterior,
  onClose,
}) => {
  const [tab, setTab] = useState<'customize' | 'upgrades'>('customize');
  const [interiorView, setInteriorView] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const ownedList = Object.keys(save.ownedVehicles);
  const owned = save.ownedVehicles[save.selectedVehicleId];
  const spec = getVehicleSpec(save.selectedVehicleId);
  const stats = computeEffectiveVehicleRatings(spec, owned.upgrades);

  const updateCustom = (partial: Partial<VehicleCustomization>) => {
    const res = applyCustomization(save, spec.id, partial);
    if (res.ok) onUpdateSave(res.save);
  };

  const buyUpgrade = (key: UpgradeKey) => {
    const res = purchaseUpgrade(save, spec.id, key);
    if (res.ok) {
      setFeedback(`Upgraded ${key} to Level ${res.save.ownedVehicles[spec.id].upgrades[key]}`);
      onUpdateSave(res.save);
    } else {
      setFeedback(res.reason ?? 'Upgrade unavailable');
    }
  };

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="vw-surface-strong hover:bg-slate-800 text-slate-100 font-display font-semibold text-sm px-4 py-2.5 rounded-lg flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Drive
          </button>
          <div className="hud-text-shadow">
            <h2 className="font-display font-bold text-xl sm:text-2xl text-slate-50 leading-none">
              {spec.name}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              {garageName ? `${garageName} · ` : ''}{spec.category.replace('_', ' ')} · {spec.horsepower} HP · {spec.massKg.toLocaleString()} kg · {spec.transmissionType ?? `${spec.gearRatios.length}-SPD`}
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2.5">
          {onToggleInterior && (
            <button
              type="button"
              onClick={() => {
                const next = !interiorView;
                setInteriorView(next);
                onToggleInterior(next);
              }}
              className={`font-display font-semibold text-xs px-3.5 py-2.5 rounded-lg cursor-pointer border ${
                interiorView
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'vw-surface-strong text-slate-100 border-white/15 hover:bg-slate-800'
              }`}
            >
              {interiorView ? 'Exterior View' : 'Interior View'}
            </button>
          )}
          <div className="vw-surface-strong rounded-lg px-4 py-2 text-right">
            <div className="text-[10px] text-slate-400 tracking-wider">VELOCITY COINS</div>
            <div className="font-mono font-bold text-lg text-amber-400 tabular-nums">
              {save.profile.coins.toLocaleString()} VC
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Dock: Keeps central 3D turntable car completely unobstructed! Hidden in Interior View. */}
      {interiorView ? (
        <div className="mx-auto vw-surface-strong rounded-lg px-4 py-2 text-xs text-slate-200 tracking-wide">
          Cockpit View · Perforated Leather Interior & Digital Instrument Cluster
        </div>
      ) : (
      <div className="vw-panel-in pointer-events-auto vw-surface-strong rounded-xl p-4 w-full max-w-5xl mx-auto shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          {/* Owned Car Selector */}
          <div className="flex items-center gap-2 overflow-x-auto">
            {ownedList.map((id) => {
              const vs = getVehicleSpec(id);
              const active = id === save.selectedVehicleId;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateSave({ ...save, selectedVehicleId: id })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    active ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {vs.name}
                </button>
              );
            })}
          </div>

          {/* Mode Tabs */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setTab('customize')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-display font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'customize' ? 'bg-slate-700 text-slate-50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              Visuals
            </button>
            <button
              type="button"
              onClick={() => setTab('upgrades')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-display font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'upgrades' ? 'bg-slate-700 text-slate-50' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Performance
            </button>
          </div>
        </div>

        {/* Stat Rating Strip */}
        <div className="grid grid-cols-4 gap-3 py-3 border-b border-white/10 text-xs">
          {[
            ['Speed', stats.speed],
            ['Accel', stats.acceleration],
            ['Handling', stats.handling],
            ['Braking', stats.braking],
          ].map(([label, val]) => (
            <div key={String(label)}>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>{label}</span>
                <span className="font-mono tabular-nums font-semibold text-amber-400">{val}</span>
              </div>
              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full bg-amber-500" style={{ width: `${val}%` }} />
              </div>
            </div>
          ))}
        </div>

        {feedback && (
          <div className="mt-2 text-xs text-amber-300 font-medium">{feedback}</div>
        )}

        {tab === 'customize' ? (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4 max-h-44 overflow-y-auto pr-1">
            {/* Paint & Finish */}
            <div>
              <div className="text-xs text-slate-300 font-medium mb-2">Paint Color</div>
              <div className="flex flex-wrap gap-1.5 items-center">
                {PAINT_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    aria-label={sw.name}
                    title={sw.name}
                    onClick={() => updateCustom({ paintColor: sw.hex })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      owned.customization.paintColor === sw.hex ? 'border-amber-400 scale-110' : 'border-white/20'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <input
                  type="color"
                  aria-label="Custom paint color"
                  value={owned.customization.paintColor}
                  onChange={(e) => updateCustom({ paintColor: e.target.value })}
                  className="w-7 h-6 rounded bg-transparent border border-white/20 cursor-pointer"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {(['metallic', 'gloss', 'matte', 'satin', 'pearl'] as PaintFinish[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => updateCustom({ paintFinish: f })}
                    className={`px-2 py-1 rounded text-[11px] capitalize cursor-pointer ${
                      owned.customization.paintFinish === f
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Aero & Body Parts */}
            <div className="space-y-2">
              <div>
                <div className="text-xs text-slate-300 font-medium mb-1">Spoiler</div>
                <div className="flex flex-wrap gap-1">
                  {([
                    ['none', 'None'],
                    ['lip', 'Lip'],
                    ['gt_wing', 'GT Wing'],
                    ['swan_neck', 'Swan Neck'],
                  ] as [SpoilerStyle, string][]).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateCustom({ spoiler: val })}
                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                        owned.customization.spoiler === val
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-300 font-medium mb-1">Front Bumper</div>
                <div className="flex flex-wrap gap-1">
                  {([
                    ['stock', 'Stock'],
                    ['sport', 'Sport'],
                    ['track_aero', 'Track Aero'],
                  ] as [BumperStyle, string][]).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateCustom({ bumper: val })}
                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                        owned.customization.bumper === val
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Wheels, Decals & Tint */}
            <div className="space-y-2">
              <div>
                <div className="text-xs text-slate-300 font-medium mb-1">Rims & Finish</div>
                <div className="flex items-center gap-1.5 mb-1.5">
                  {RIM_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      aria-label={`Rim ${sw.name}`}
                      onClick={() => updateCustom({ rimColor: sw.hex })}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        owned.customization.rimColor === sw.hex ? 'border-amber-400' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {([
                    ['sport_5', '5-Spoke'],
                    ['mesh_10', 'Mesh'],
                    ['aero_blade', 'Aero'],
                    ['deep_dish', 'Dish'],
                  ] as [RimStyle, string][]).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateCustom({ rimStyle: val })}
                      className={`px-2 py-1 rounded text-[11px] cursor-pointer ${
                        owned.customization.rimStyle === val
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap gap-1">
                  {([
                    ['none', 'Clean'],
                    ['center_stripe', 'Stripes'],
                    ['side_accent', 'Trim'],
                    ['gt_livery', 'GT Livery'],
                    ['monster_claw', 'Claw'],
                    ['bus_transit', 'Transit'],
                    ['retro_two_tone', 'Two-Tone'],
                  ] as [DecalStyle, string][]).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => updateCustom({ decal: val })}
                      className={`vw-btn px-2 py-1 rounded text-[11px] cursor-pointer ${
                        owned.customization.decal === val
                          ? 'bg-amber-500 text-slate-950 font-semibold'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
                  Tint
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={owned.customization.windowTint}
                    onChange={(e) => updateCustom({ windowTint: parseFloat(e.target.value) })}
                    className="w-16 accent-amber-500"
                  />
                </label>
              </div>
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-300 mr-1">Underglow</span>
                {([
                  [null, 'Off'],
                  ['#38bdf8', 'Cyan'],
                  ['#f59e0b', 'Amber'],
                  ['#a855f7', 'Violet'],
                  ['#ef4444', 'Red'],
                  ['#10b981', 'Green'],
                ] as [string | null, string][]).map(([hex, label]) => (
                  <button
                    key={label}
                    type="button"
                    aria-label={`Underglow ${label}`}
                    title={label}
                    onClick={() => updateCustom({ underglowColor: hex })}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer text-[9px] font-bold flex items-center justify-center ${
                      owned.customization.underglowColor === hex ? 'border-amber-400 scale-110' : 'border-white/25'
                    }`}
                    style={{ backgroundColor: hex ?? '#1e293b', color: '#cbd5e1' }}
                  >
                    {hex === null ? '×' : ''}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 max-h-44 overflow-y-auto pr-1">
            {UPGRADE_CATEGORIES.map((cat) => {
              const lvl = owned.upgrades[cat.key];
              const maxed = lvl >= cat.maxLevel;
              const cost = getUpgradeCost(cat.key, lvl);
              const affordable = save.profile.coins >= cost;
              return (
                <div
                  key={cat.key}
                  className="bg-slate-900/90 border border-white/10 rounded-lg p-2.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-100">
                      <span>{cat.label}</span>
                      <span className="font-mono text-amber-400">Lv {lvl}/{cat.maxLevel}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{cat.effectSummary}</div>
                  </div>
                  <button
                    type="button"
                    disabled={maxed}
                    onClick={() => buyUpgrade(cat.key)}
                    className={`w-full py-1.5 rounded text-xs font-display font-bold flex items-center justify-center gap-1 cursor-pointer ${
                      maxed
                        ? 'bg-emerald-950/80 text-emerald-300 cursor-default'
                        : affordable
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    {maxed ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Maxed
                      </>
                    ) : (
                      `${cost.toLocaleString()} VC`
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      )}
    </div>
  );
};
