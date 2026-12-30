import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GRAPHICS_PRESETS, UI_PRESET_KEYS } from '../game/rendering/rendererSetup';
import type {
  DrivingMode,
  GameSettings,
  GraphicsPreset,
  MotionBlurLevel,
  TransmissionMode,
  WeatherType,
} from '../game/core/types';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface SettingsPanelProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetSave: () => void;
  onClose: () => void;
}

const WEATHER_OPTIONS: { value: WeatherType; label: string }[] = [
  { value: 'clear', label: 'Clear' },
  { value: 'cloudy', label: 'Cloudy' },
  { value: 'rain', label: 'Rain' },
  { value: 'heavy_rain', label: 'Heavy Rain' },
  { value: 'thunderstorm', label: 'Storm' },
  { value: 'fog', label: 'Fog' },
  { value: 'dust_storm', label: 'Dust' },
  { value: 'snow', label: 'Snow' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onChange,
  onResetSave,
  onClose,
}) => {
  const [tab, setTab] = useState<'graphics' | 'driving' | 'world' | 'audio'>('graphics');
  const [confirmReset, setConfirmReset] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const applyPreset = (preset: GraphicsPreset) => {
    const cfg = GRAPHICS_PRESETS[preset];
    onChange({
      ...settings,
      graphics: {
        ...settings.graphics,
        preset: cfg.preset,
        resolutionScale: cfg.resolutionScale,
        shadowQuality: cfg.shadowQuality,
        reflectionQuality: cfg.reflectionQuality ?? (preset === 'potato' ? 'off' : preset === 'low' ? 'low' : preset === 'medium' ? 'medium' : 'high'),
        trafficDensity: cfg.trafficDensity,
        vegetationDensity: cfg.vegetationDensity,
        particleQuality: cfg.particleQuality,
        antialiasing: cfg.antialiasing,
        fpsLimit: cfg.fpsLimit,
        viewDistance: cfg.viewDistance,
        motionBlur: cfg.motionBlur,
        motionBlurStrength: cfg.motionBlurStrength,
        adaptiveResolution: cfg.adaptiveResolution,
        autoPerformance: cfg.autoPerformance ?? preset === 'auto',
        cinematicEffects: cfg.cinematicEffects,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
      <div className="vw-panel-in vw-surface-strong rounded-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-display font-bold text-xl text-slate-50">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="vw-btn text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-3 flex gap-1.5 border-b border-white/10 pb-3 overflow-x-auto">
          {([
            ['graphics', 'Graphics'],
            ['driving', 'Driving & Touch'],
            ['world', 'Weather & Time'],
            ['audio', 'Audio & Save'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-display font-semibold whitespace-nowrap cursor-pointer ${
                tab === key ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm">
          {tab === 'graphics' && (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Quality Presets</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {UI_PRESET_KEYS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => applyPreset(p)}
                      className={`vw-btn px-2.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        settings.graphics.preset === p
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {GRAPHICS_PRESETS[p].label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[11px] text-slate-400">
                  {GRAPHICS_PRESETS[settings.graphics.preset]?.description}
                </p>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-slate-300">Frame Rate Limit & Reflections</div>
                <div className="flex flex-wrap gap-1.5">
                  {([30, 40, 45, 60, 90, 120, 0] as const).map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...settings,
                          graphics: { ...settings.graphics, fpsLimit: cap },
                        })
                      }
                      className={`vw-btn px-2.5 py-1.5 rounded-md text-[11px] font-mono font-bold cursor-pointer border ${
                        settings.graphics.fpsLimit === cap
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {cap === 0 ? 'Unlimited' : `${cap}`}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-slate-400 mr-1">Reflections:</span>
                  {(['off', 'low', 'medium', 'high'] as const).map((rq) => (
                    <button
                      key={rq}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...settings,
                          graphics: { ...settings.graphics, reflectionQuality: rq },
                        })
                      }
                      className={`vw-btn px-2.5 py-1 rounded text-[11px] capitalize cursor-pointer border ${
                        (settings.graphics.reflectionQuality ?? 'medium') === rq
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-white/10 text-slate-300'
                      }`}
                    >
                      {rq}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-slate-300">Speed-Based Motion Blur</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {(['off', 'low', 'medium', 'high', 'ultra'] as MotionBlurLevel[]).map((mb) => (
                    <button
                      key={mb}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...settings,
                          graphics: {
                            ...settings.graphics,
                            motionBlur: mb,
                            motionBlurStrength: mb === 'off' ? 0 : Math.max(0.4, settings.graphics.motionBlurStrength || 0.85),
                          },
                        })
                      }
                      className={`py-1.5 rounded-md text-[11px] font-display font-bold uppercase cursor-pointer ${
                        settings.graphics.motionBlur === mb
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {mb}
                    </button>
                  ))}
                </div>
                <label className="block">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Blur Strength</span>
                    <span className="font-mono">{Math.round((settings.graphics.motionBlurStrength ?? 0.8) * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1.5"
                    step="0.05"
                    value={settings.graphics.motionBlurStrength ?? 0.8}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, motionBlurStrength: parseFloat(e.target.value) },
                      })
                    }
                    className="w-full accent-amber-500"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-4 text-xs text-slate-200 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.graphics.autoPerformance ?? settings.graphics.preset === 'auto')}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, autoPerformance: e.target.checked },
                      })
                    }
                    className="accent-amber-500"
                  />
                  Auto Performance Scaling
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.graphics.showPerfOverlay)}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, showPerfOverlay: e.target.checked },
                      })
                    }
                    className="accent-amber-500"
                  />
                  Show FPS Diagnostics
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.graphics.cinematicEffects}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        graphics: { ...settings.graphics, cinematicEffects: e.target.checked },
                      })
                    }
                    className="accent-amber-500"
                  />
                  Dust, Spray & Camera FX
                </label>
              </div>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Resolution Scale</span>
                  <span className="font-mono">{Math.round(settings.graphics.resolutionScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.25"
                  step="0.05"
                  value={settings.graphics.resolutionScale}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, resolutionScale: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Traffic Density</span>
                  <span className="font-mono">{Math.round(settings.graphics.trafficDensity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={settings.graphics.trafficDensity}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, trafficDensity: parseFloat(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Streaming View Distance</span>
                  <span className="font-mono">{settings.graphics.viewDistance} m</span>
                </div>
                <input
                  type="range"
                  min="240"
                  max="900"
                  step="40"
                  value={settings.graphics.viewDistance}
                  onChange={(e) =>
                    onChange({
                      ...settings,
                      graphics: { ...settings.graphics, viewDistance: parseInt(e.target.value, 10) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </label>
            </>
          )}

          {tab === 'driving' && (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Driving Physics Mode</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['arcade', 'sport', 'simulation'] as DrivingMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChange({ ...settings, controls: { ...settings.controls, drivingMode: m } })}
                      className={`py-2 rounded-lg text-xs font-display font-bold uppercase cursor-pointer ${
                        settings.controls.drivingMode === m
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-slate-900 border border-white/10 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {(['auto', 'manual'] as TransmissionMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onChange({ ...settings, controls: { ...settings.controls, transmission: t } })}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      settings.controls.transmission === t ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300'
                    }`}
                  >
                    {t} Transmission
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  ['absEnabled', 'ABS'],
                  ['tcsEnabled', 'TCS'],
                  ['escEnabled', 'ESC'],
                ].map(([k, lbl]) => {
                  const key = k as 'absEnabled' | 'tcsEnabled' | 'escEnabled';
                  const active = settings.controls[key];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...settings,
                          controls: { ...settings.controls, [key]: !active },
                        })
                      }
                      className={`vw-btn py-2 rounded-md font-semibold border cursor-pointer ${
                        active ? 'bg-emerald-950/70 border-emerald-500/60 text-emerald-300' : 'bg-slate-900 border-white/10 text-slate-400'
                      }`}
                    >
                      {lbl}: {active ? 'On' : 'Off'}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-slate-300">Speedometer & Free Camera</div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...settings,
                        controls: {
                          ...settings.controls,
                          speedUnit: (settings.controls.speedUnit ?? 'kmh') === 'kmh' ? 'mph' : 'kmh',
                        },
                      })
                    }
                    className="vw-btn px-3 py-1.5 rounded-md bg-slate-900 border border-white/10 text-slate-100 font-mono font-bold cursor-pointer"
                  >
                    Unit: {(settings.controls.speedUnit ?? 'kmh').toUpperCase()}
                  </button>
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.controls.shiftLights ?? true}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          controls: { ...settings.controls, shiftLights: e.target.checked },
                        })
                      }
                      className="accent-amber-500"
                    />
                    Shift Lights & Redline Warning
                  </label>
                </div>
                <label className="block">
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>Free Cam Speed</span>
                    <span className="font-mono">{settings.controls.freeCamSpeed ?? 28} m/s</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="70"
                    step="2"
                    value={settings.controls.freeCamSpeed ?? 28}
                    onChange={(e) =>
                      onChange({
                        ...settings,
                        controls: { ...settings.controls, freeCamSpeed: parseInt(e.target.value, 10) },
                      })
                    }
                    className="w-full accent-amber-500"
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2.5">
                <div className="text-xs font-semibold text-slate-300">Mobile Touch Controls</div>
                <div className="flex flex-wrap gap-2 text-xs">
                  {(['auto', 'always', 'never'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ ...settings, controls: { ...settings.controls, showTouchControls: mode } })}
                      className={`px-3 py-1.5 rounded capitalize cursor-pointer ${
                        settings.controls.showTouchControls === mode ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                  {(['buttons', 'wheel'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onChange({ ...settings, controls: { ...settings.controls, touchSteeringType: st } })}
                      className={`px-3 py-1.5 rounded capitalize cursor-pointer ${
                        settings.controls.touchSteeringType === st ? 'bg-sky-500 text-slate-950 font-semibold' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {st} steer
                    </button>
                  ))}
                  {(['right', 'left'] as const).map((hl) => (
                    <button
                      key={hl}
                      type="button"
                      onClick={() => onChange({ ...settings, controls: { ...settings.controls, touchLayout: hl } })}
                      className={`px-3 py-1.5 rounded capitalize cursor-pointer ${
                        settings.controls.touchLayout === hl ? 'bg-emerald-500 text-slate-950 font-semibold' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      {hl}-hand
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'world' && (
            <>
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">Weather Condition</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {WEATHER_OPTIONS.map((w) => (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => onChange({ ...settings, weather: w.value })}
                      className={`py-2 rounded-lg text-xs font-semibold border cursor-pointer ${
                        settings.weather === w.value
                          ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                          : 'bg-slate-900 border-white/10 text-slate-300'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Time of Day</span>
                  <span className="font-mono">
                    {String(Math.floor(settings.timeOfDay)).padStart(2, '0')}:
                    {String(Math.floor((settings.timeOfDay % 1) * 60)).padStart(2, '0')}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="23.9"
                  step="0.25"
                  value={settings.timeOfDay}
                  onChange={(e) => onChange({ ...settings, timeOfDay: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.dynamicTime}
                  onChange={(e) => onChange({ ...settings, dynamicTime: e.target.checked })}
                  className="accent-amber-500"
                />
                Enable dynamic day-night cycle
              </label>
            </>
          )}

          {tab === 'audio' && (
            <div className="space-y-3">
              {[
                ['masterVolume', 'Master Volume'],
                ['engineVolume', 'Engine & Exhaust'],
                ['sfxVolume', 'Tires, Collisions & Sirens'],
                ['ambienceVolume', 'Wind & Rain Ambience'],
              ].map(([k, lbl]) => {
                const key = k as 'masterVolume' | 'engineVolume' | 'sfxVolume' | 'ambienceVolume';
                return (
                  <label key={k} className="block">
                    <div className="flex justify-between text-xs text-slate-300 mb-1">
                      <span>{lbl}</span>
                      <span className="font-mono">{Math.round(settings.audio[key] * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={settings.audio[key]}
                      onChange={(e) =>
                        onChange({
                          ...settings,
                          audio: { ...settings.audio, [key]: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-amber-500"
                    />
                  </label>
                );
              })}

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                {!isInstalled && isInstallable && (
                  <button
                    type="button"
                    onClick={() => install()}
                    className="bg-slate-100 hover:bg-white text-slate-950 text-xs font-bold px-4 py-2 rounded-lg cursor-pointer"
                  >
                    Install PWA App
                  </button>
                )}

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                  >
                    Reset local save data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetSave();
                      }}
                      className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded cursor-pointer"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-xs text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
