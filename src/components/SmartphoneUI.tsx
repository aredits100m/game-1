import React, { useState } from 'react';
import {
  Compass,
  Flag,
  MessageSquare,
  Settings,
  Trophy,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, INITIAL_MESSAGES } from '../data/economyData';
import { getVehicleSpec } from '../data/vehicles';
import { RACE_EVENTS } from '../data/worldData';
import type { PlayerSaveData } from '../game/core/types';

type PhoneApp = 'home' | 'racing' | 'messages' | 'profile' | 'friends';

interface SmartphoneUIProps {
  save: PlayerSaveData;
  onClose: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
  onStartRace: (eventId: string) => void;
  onMarkMessageRead: (id: string) => void;
}

export const SmartphoneUI: React.FC<SmartphoneUIProps> = ({
  save,
  onClose,
  onOpenMap,
  onOpenGarage,
  onOpenSettings,
  onStartRace,
  onMarkMessageRead,
}) => {
  const [app, setApp] = useState<PhoneApp>('home');
  const unreadCount = INITIAL_MESSAGES.filter((m) => !save.readMessages.includes(m.id)).length;
  const activeCar = getVehicleSpec(save.selectedVehicleId);

  return (
    <div className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center sm:justify-end p-4 sm:p-8">
      <div className="pointer-events-auto w-[310px] max-w-full h-[540px] max-h-[88vh] bg-[#0b101b] border-2 border-slate-700 rounded-[32px] shadow-2xl flex flex-col overflow-hidden">
        {/* Status Bar */}
        <div className="px-5 pt-3 pb-2 flex items-center justify-between text-[11px] text-slate-300 border-b border-white/10">
          <span className="font-mono font-semibold">VW OS</span>
          <span className="font-mono text-amber-400">{save.profile.coins.toLocaleString()} VC</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smartphone"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Screen Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {app === 'home' && (
            <div className="flex flex-col h-full justify-between">
              <div>
                <div className="text-xs text-slate-400">Active Ride</div>
                <div className="font-display font-bold text-lg text-slate-50">{activeCar.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Driver Level {save.profile.level} · {Object.keys(save.ownedVehicles).length} Cars
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMap();
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-emerald-600/90 flex items-center justify-center group-hover:bg-emerald-500">
                      <Compass className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] text-slate-200">GPS Map</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApp('racing')}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-red-600/90 flex items-center justify-center group-hover:bg-red-500">
                      <Flag className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] text-slate-200">Racing</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGarage();
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center group-hover:bg-amber-400">
                      <Wrench className="w-6 h-6 text-slate-950" />
                    </div>
                    <span className="text-[11px] text-slate-200">Garage</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApp('messages')}
                    className="relative flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-sky-600/90 flex items-center justify-center group-hover:bg-sky-500">
                      <MessageSquare className="w-6 h-6 text-white" />
                    </div>
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 right-1 bg-amber-500 text-slate-950 font-bold text-[10px] w-5 h-5 rounded-full flex items-center justify-center">
                        {unreadCount}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-200">Messages</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApp('profile')}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-slate-700 flex items-center justify-center group-hover:bg-slate-600">
                      <User className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] text-slate-200">Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setApp('friends')}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-indigo-600/90 flex items-center justify-center group-hover:bg-indigo-500">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] text-slate-200">Friends</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSettings();
                    }}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-white/15 flex items-center justify-center group-hover:bg-slate-700">
                      <Settings className="w-6 h-6 text-slate-100" />
                    </div>
                    <span className="text-[11px] text-slate-200">Settings</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {app === 'racing' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-display font-bold text-base text-slate-50">Race Events</h3>
                <button type="button" onClick={() => setApp('home')} className="text-xs text-sky-400 cursor-pointer">
                  Home
                </button>
              </div>
              {RACE_EVENTS.map((ev) => (
                <div key={ev.id} className="bg-slate-900 border border-white/10 rounded-xl p-3">
                  <div className="font-display font-semibold text-sm text-slate-100">{ev.name}</div>
                  <div className="text-[11px] text-slate-400 capitalize mt-0.5">
                    {ev.mode.replace('_', ' ')} · {ev.region} · {ev.rewardCoins.toLocaleString()} VC
                  </div>
                  <p className="text-[11px] text-slate-300 mt-1">{ev.description}</p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartRace(ev.id);
                    }}
                    className="mt-2.5 w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs py-2 rounded-lg cursor-pointer"
                  >
                    Launch Event
                  </button>
                </div>
              ))}
            </div>
          )}

          {app === 'messages' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-display font-bold text-base text-slate-50">Messages</h3>
                <button type="button" onClick={() => setApp('home')} className="text-xs text-sky-400 cursor-pointer">
                  Home
                </button>
              </div>
              {INITIAL_MESSAGES.map((m) => {
                const isRead = save.readMessages.includes(m.id);
                return (
                  <div
                    key={m.id}
                    className={`bg-slate-900 border rounded-xl p-3 ${
                      isRead ? 'border-white/10' : 'border-amber-500/50'
                    }`}
                  >
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-200">{m.sender}</span>
                      <span>{m.timestamp}</span>
                    </div>
                    <div className="font-display font-semibold text-xs text-amber-400 mt-1">{m.subject}</div>
                    <p className="text-[11px] text-slate-300 mt-1">{m.body}</p>
                    <div className="mt-2 flex gap-2">
                      {!isRead && (
                        <button
                          type="button"
                          onClick={() => onMarkMessageRead(m.id)}
                          className="text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                      {m.eventId && (
                        <button
                          type="button"
                          onClick={() => {
                            onMarkMessageRead(m.id);
                            onClose();
                            onStartRace(m.eventId!);
                          }}
                          className="text-[11px] font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                        >
                          Go to event →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {app === 'profile' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-slate-50">Driver Profile</h3>
                <button type="button" onClick={() => setApp('home')} className="text-xs text-sky-400 cursor-pointer">
                  Home
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
                  <div className="text-slate-400 text-[10px]">Top Speed</div>
                  <div className="font-mono font-bold text-slate-100 text-sm">
                    {Math.round(save.profile.topSpeedKmh)} km/h
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
                  <div className="text-slate-400 text-[10px]">Races Won</div>
                  <div className="font-mono font-bold text-slate-100 text-sm">
                    {save.profile.racesWon}/{save.profile.racesCompleted}
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
                  <div className="text-slate-400 text-[10px]">Distance</div>
                  <div className="font-mono font-bold text-slate-100 text-sm">
                    {save.profile.totalDistanceKm.toFixed(1)} km
                  </div>
                </div>
                <div className="bg-slate-900 border border-white/10 rounded-lg p-2.5">
                  <div className="text-slate-400 text-[10px]">Drift Points</div>
                  <div className="font-mono font-bold text-slate-100 text-sm">
                    {Math.round(save.profile.totalDriftPoints).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 pt-1">
                <Trophy className="w-3.5 h-3.5 text-amber-400" /> Achievements ({save.achievements.length}/{ACHIEVEMENTS.length})
              </div>
              <div className="space-y-1.5">
                {ACHIEVEMENTS.map((a) => {
                  const done = save.achievements.includes(a.id);
                  return (
                    <div
                      key={a.id}
                      className={`p-2 rounded-lg border text-[11px] ${
                        done ? 'bg-amber-950/40 border-amber-500/40 text-amber-100' : 'bg-slate-900 border-white/10 text-slate-400'
                      }`}
                    >
                      <div className="font-semibold flex justify-between">
                        <span>{a.title}</span>
                        <span className="font-mono">{done ? 'Unlocked' : `${a.rewardCoins} VC`}</span>
                      </div>
                      <div className="text-[10px] opacity-80">{a.description}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {app === 'friends' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-slate-50">Friends & Online</h3>
                <button type="button" onClick={() => setApp('home')} className="text-xs text-sky-400 cursor-pointer">
                  Home
                </button>
              </div>
              <div className="bg-slate-900 border border-white/10 rounded-xl p-3.5 text-xs text-slate-300 space-y-2">
                <div className="font-display font-bold text-slate-100">Single-Player Mode Active</div>
                <p>
                  Online multiplayer sessions, cloud leaderboards, and live friend lobbies require a dedicated authoritative game server (planned for Phase 6).
                </p>
                <p className="text-slate-400">
                  All single-player racing, garage customization, progression, and local IndexedDB saves work completely offline.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Home Indicator Bar */}
        <div className="py-2 flex justify-center border-t border-white/5">
          <button
            type="button"
            onClick={() => setApp('home')}
            aria-label="Smartphone Home"
            className="w-24 h-1.5 rounded-full bg-slate-600 hover:bg-slate-400 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
};
