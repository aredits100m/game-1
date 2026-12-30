import { useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GarageModal } from './components/GarageModal';
import { MobileControls } from './components/MobileControls';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsPanel } from './components/SettingsPanel';
import { ShowroomModal } from './components/ShowroomModal';
import { SmartphoneUI } from './components/SmartphoneUI';
import { PauseModal, RaceResultModal, WebGLFallback } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { WorldMapOverlay } from './components/WorldMapOverlay';
import { GameEngine } from './game/core/gameEngine';
import type {
  ActiveRaceResult,
  GameScreen,
  HudSnapshot,
  MinimapEntity,
  PlayerSaveData,
} from './game/core/types';
import { isWebGL2Supported } from './game/rendering/rendererSetup';
import { clearSaveData, createDefaultSaveData, loadSaveData, persistSaveData } from './game/saves/saveManager';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const [save, setSave] = useState<PlayerSaveData>(() => createDefaultSaveData());
  const [screen, setScreen] = useState<GameScreen>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [entities, setEntities] = useState<MinimapEntity[]>([]);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [raceResult, setRaceResult] = useState<ActiveRaceResult | null>(null);

  // Initialize Three.js GameEngine once inside isolated ref container
  useEffect(() => {
    if (!isWebGL2Supported()) {
      setWebglError('Your browser does not currently expose WebGL 2 rendering.');
      return;
    }

    let cancelled = false;
    const container = mountRef.current;
    if (!container) return;

    loadSaveData().then((loadedSave) => {
      if (cancelled) return;
      setSave(loadedSave);

      const engine = new GameEngine(container, loadedSave, {
        onHudUpdate: (snap, ents) => {
          setHud(snap);
          setEntities(ents);
        },
        onSaveChange: (next) => {
          setSave(next);
          void persistSaveData(next);
        },
        onRaceFinished: (res) => {
          setRaceResult(res);
        },
        onScreenChange: (nextScreen) => {
          setScreen(nextScreen);
          if (nextScreen === 'playing') setPhoneOpen(false);
        },
        onContextLost: (lost) => setContextLost(lost),
        onOpenPhone: () => setPhoneOpen((p) => !p),
      });
      engineRef.current = engine;

      // Support ?autostart=1 for instant play entry
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        engine.setScreen('playing');
      }
    });

    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  // Enter / Space title handshake
  useEffect(() => {
    if (screen !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (settingsOpen || phoneOpen) return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        engineRef.current?.setScreen('playing');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, settingsOpen, phoneOpen]);

  const handleSaveUpdate = (next: PlayerSaveData) => {
    setSave(next);
    engineRef.current?.updateSave(next);
    void persistSaveData(next);
  };

  if (webglError) {
    return <WebGLFallback reason={webglError} />;
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      {/* Isolated Full-Viewport WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      <OfflineIndicator />

      {contextLost && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-6 text-center">
          <div className="vw-surface-strong rounded-xl p-6 max-w-sm">
            <h2 className="font-display font-bold text-xl text-amber-400">Graphics Context Lost</h2>
            <p className="text-xs text-slate-300 mt-2">
              Attempting automatic WebGL recovery. If it does not resume, reload the tab.
            </p>
          </div>
        </div>
      )}

      {/* Title Screen */}
      {screen === 'title' && (
        <TitleScreen
          coins={save.profile.coins}
          selectedVehicleName={hud?.selectedVehicleName ?? 'Valtier M4C'}
          onStart={() => engineRef.current?.setScreen('playing')}
          onOpenGarage={() => engineRef.current?.setScreen('garage')}
          onOpenShowroom={() => engineRef.current?.setScreen('showroom')}
          onOpenMap={() => engineRef.current?.setScreen('map')}
          onOpenPhone={() => setPhoneOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Active Driving HUD + Mobile Touch Controls */}
      {screen === 'playing' && hud && (
        <>
          <GameHUD
            hud={hud}
            entities={entities}
            muted={save.settings.audio.muted}
            speedUnit={save.settings.controls.speedUnit ?? 'kmh'}
            shiftLights={save.settings.controls.shiftLights ?? true}
            showPerfOverlay={Boolean(save.settings.graphics.showPerfOverlay)}
            onToggleMute={() =>
              engineRef.current?.updateSettingsPartial({
                ...save.settings,
                audio: { ...save.settings.audio, muted: !save.settings.audio.muted },
              })
            }
            onToggleUnit={() =>
              engineRef.current?.updateSettingsPartial({
                ...save.settings,
                controls: {
                  ...save.settings.controls,
                  speedUnit: (save.settings.controls.speedUnit ?? 'kmh') === 'kmh' ? 'mph' : 'kmh',
                },
              })
            }
            onToggleFreeCam={() => engineRef.current?.toggleFreeCam()}
            onCycleCamera={() => engineRef.current?.cycleCamera()}
            onPause={() => engineRef.current?.setScreen('paused')}
            onOpenPhone={() => setPhoneOpen(true)}
            onOpenMap={() => engineRef.current?.setScreen('map')}
            onOpenGarage={() => engineRef.current?.setScreen('garage')}
            onTriggerInteract={() => engineRef.current?.triggerQuickAction('interact')}
            onCancelRace={() => engineRef.current?.cancelRace()}
          />
          <MobileControls
            controls={save.settings.controls}
            freeCamActive={Boolean(hud.freeCamActive)}
            onTouchChange={(partial) => engineRef.current?.setTouchInput(partial)}
            onHorn={() => engineRef.current?.triggerQuickAction('horn')}
            onShiftUp={() => engineRef.current?.triggerQuickAction('shiftUp')}
            onShiftDown={() => engineRef.current?.triggerQuickAction('shiftDown')}
            onFreeCamMove={(partial) => engineRef.current?.setFreeCamMove(partial)}
            onFreeCamZoom={(delta) => engineRef.current?.adjustFreeCamZoom(delta)}
            onFreeCamReset={() => engineRef.current?.resetFreeCam()}
            onFreeCamExit={() => engineRef.current?.toggleFreeCam()}
          />
        </>
      )}

      {/* Pause Modal */}
      {screen === 'paused' && (
        <PauseModal
          onResume={() => engineRef.current?.setScreen('playing')}
          onGarage={() => engineRef.current?.setScreen('garage')}
          onShowroom={() => engineRef.current?.setScreen('showroom')}
          onMap={() => engineRef.current?.setScreen('map')}
          onSettings={() => setSettingsOpen(true)}
          onResetCar={() => {
            engineRef.current?.resetVehiclePosition();
            engineRef.current?.setScreen('playing');
          }}
          onTitle={() => {
            engineRef.current?.cancelRace();
            engineRef.current?.setScreen('title');
          }}
        />
      )}

      {/* Race Results Modal */}
      {screen === 'gameover' && raceResult && (
        <RaceResultModal
          result={raceResult}
          onReplay={() => {
            engineRef.current?.startRaceEvent(raceResult.eventId);
          }}
          onFreeRoam={() => {
            engineRef.current?.cancelRace();
            setRaceResult(null);
            engineRef.current?.setScreen('playing');
          }}
        />
      )}

      {/* 3D Garage Bay */}
      {screen === 'garage' && (
        <GarageModal
          save={save}
          garageName={hud?.activeGarageName}
          onUpdateSave={handleSaveUpdate}
          onToggleInterior={(enabled) => engineRef.current?.setGarageInteriorView(enabled)}
          onClose={() => {
            engineRef.current?.setGarageInteriorView(false);
            engineRef.current?.setScreen('playing');
          }}
        />
      )}

      {/* 3D Showroom */}
      {screen === 'showroom' && (
        <ShowroomModal
          save={save}
          onUpdateSave={handleSaveUpdate}
          onPreview={(id) => engineRef.current?.previewShowroomVehicle(id)}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Interactive World Map */}
      {screen === 'map' && (
        <WorldMapOverlay
          playerX={hud?.playerX ?? 0}
          playerZ={hud?.playerZ ?? 32}
          collectedCoins={save.collectedCoins}
          waypoint={hud?.waypoint ?? null}
          onSetWaypoint={(x, z, label) => {
            engineRef.current?.setWaypoint(x, z, label);
            engineRef.current?.setScreen('playing');
          }}
          onTeleport={(x, z, heading, label) => {
            engineRef.current?.teleportTo(x, z, heading, label);
          }}
          onStartRace={(id) => {
            engineRef.current?.startRaceEvent(id);
          }}
          onClose={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Interactive Smartphone Overlay */}
      {phoneOpen && (
        <SmartphoneUI
          save={save}
          onClose={() => setPhoneOpen(false)}
          onOpenMap={() => engineRef.current?.setScreen('map')}
          onOpenGarage={() => engineRef.current?.setScreen('garage')}
          onOpenSettings={() => setSettingsOpen(true)}
          onStartRace={(id) => {
            setPhoneOpen(false);
            engineRef.current?.startRaceEvent(id);
          }}
          onMarkMessageRead={(id) => {
            if (!save.readMessages.includes(id)) {
              handleSaveUpdate({ ...save, readMessages: [...save.readMessages, id] });
            }
          }}
        />
      )}

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsPanel
          settings={save.settings}
          onChange={(nextSettings) => {
            engineRef.current?.updateSettingsPartial(nextSettings);
          }}
          onResetSave={() => {
            clearSaveData().then((fresh) => {
              setSave(fresh);
              engineRef.current?.updateSave(fresh);
              engineRef.current?.resetVehiclePosition();
              setSettingsOpen(false);
            });
          }}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
