import React from 'react';
import { formatTime } from '../game/core/math';
import type { ActiveRaceResult } from '../game/core/types';

interface PauseModalProps {
  onResume: () => void;
  onGarage: () => void;
  onShowroom: () => void;
  onMap: () => void;
  onSettings: () => void;
  onResetCar: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onGarage,
  onShowroom,
  onMap,
  onSettings,
  onResetCar,
  onTitle,
}) => (
  <div className="fixed inset-0 z-40 bg-slate-950/70 flex items-center justify-center p-4">
    <div className="vw-surface-strong rounded-2xl p-6 w-full max-w-sm shadow-2xl">
      <h2 className="font-display font-bold text-2xl text-slate-50 tracking-wide">Paused</h2>
      <p className="text-xs text-slate-400 mt-1">Simulation frozen. Progress saved automatically.</p>

      <div className="mt-5 flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold py-2.5 rounded-lg cursor-pointer"
        >
          Resume Driving
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onGarage} className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold py-2.5 rounded-lg cursor-pointer">
            Garage
          </button>
          <button type="button" onClick={onShowroom} className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold py-2.5 rounded-lg cursor-pointer">
            Showroom
          </button>
          <button type="button" onClick={onMap} className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold py-2.5 rounded-lg cursor-pointer">
            World Map
          </button>
          <button type="button" onClick={onSettings} className="bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold py-2.5 rounded-lg cursor-pointer">
            Settings
          </button>
        </div>
        <button type="button" onClick={onResetCar} className="w-full bg-slate-900 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-semibold py-2 rounded-lg cursor-pointer">
          Reset Vehicle to Road
        </button>
        <button type="button" onClick={onTitle} className="w-full text-slate-400 hover:text-slate-100 text-xs py-2 cursor-pointer">
          Return to Title Screen
        </button>
      </div>
    </div>
  </div>
);

interface RaceResultModalProps {
  result: ActiveRaceResult;
  onReplay: () => void;
  onFreeRoam: () => void;
}

export const RaceResultModal: React.FC<RaceResultModalProps> = ({
  result,
  onReplay,
  onFreeRoam,
}) => (
  <div className="fixed inset-0 z-40 bg-slate-950/75 flex items-center justify-center p-4">
    <div className="vw-surface-strong rounded-2xl p-6 w-full max-w-md shadow-2xl text-center">
      <div className="text-xs text-amber-400 font-semibold uppercase tracking-widest">
        {result.eventName}
      </div>
      <h2 className="font-display font-bold text-4xl text-slate-50 mt-1">
        {result.mode === 'drift'
          ? 'Drift Finished'
          : result.position === 1
          ? '1st Place'
          : `${result.position}${result.position === 2 ? 'nd' : result.position === 3 ? 'rd' : 'th'} Place`}
      </h2>

      <div className="mt-5 grid grid-cols-3 gap-2.5">
        <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">TIME</div>
          <div className="font-mono font-bold text-slate-100 text-sm tabular-nums mt-0.5">
            {formatTime(result.timeSec)}
          </div>
        </div>
        <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">{result.mode === 'drift' ? 'DRIFT' : 'REWARD'}</div>
          <div className="font-mono font-bold text-amber-400 text-sm tabular-nums mt-0.5">
            {result.mode === 'drift'
              ? result.driftScore.toLocaleString()
              : `+${result.rewardCoins.toLocaleString()} VC`}
          </div>
        </div>
        <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
          <div className="text-[10px] text-slate-400">XP</div>
          <div className="font-mono font-bold text-sky-400 text-sm tabular-nums mt-0.5">
            +{result.rewardXp}
          </div>
        </div>
      </div>

      <div className="mt-5 flex gap-2.5">
        <button
          type="button"
          data-start="true"
          onClick={onReplay}
          className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold py-2.5 rounded-lg cursor-pointer"
        >
          Race Again
        </button>
        <button
          type="button"
          onClick={onFreeRoam}
          className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-100 font-display font-semibold py-2.5 rounded-lg cursor-pointer"
        >
          Free Roam
        </button>
      </div>
    </div>
  </div>
);

export const WebGLFallback: React.FC<{ reason: string }> = ({ reason }) => (
  <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-6 text-center">
    <div className="vw-surface-strong rounded-2xl p-8 max-w-md">
      <h1 className="font-display font-bold text-2xl text-slate-50">WebGL 2 Required</h1>
      <p className="text-sm text-slate-300 mt-2">{reason}</p>
      <p className="text-xs text-slate-400 mt-3">
        Enable hardware acceleration or open Velocity World in a modern Chrome, Edge, Firefox, or Android browser.
      </p>
    </div>
  </div>
);
