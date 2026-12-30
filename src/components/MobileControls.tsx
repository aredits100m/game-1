import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  RotateCcw,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ControlSettings } from '../game/core/types';
import type { TouchInputPayload } from '../game/input/inputManager';

interface MobileControlsProps {
  controls: ControlSettings;
  freeCamActive?: boolean;
  onTouchChange: (partial: Partial<TouchInputPayload>) => void;
  onHorn: () => void;
  onShiftUp?: () => void;
  onShiftDown?: () => void;
  onFreeCamMove?: (partial: Partial<{ forward: number; right: number; up: number; sprint: boolean }>) => void;
  onFreeCamZoom?: (delta: number) => void;
  onFreeCamReset?: () => void;
  onFreeCamExit?: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  controls,
  freeCamActive = false,
  onTouchChange,
  onHorn,
  onShiftUp,
  onShiftDown,
  onFreeCamMove,
  onFreeCamZoom,
  onFreeCamReset,
  onFreeCamExit,
}) => {
  const [steerWheelAngle, setSteerWheelAngle] = useState(0);
  const [activeSteerDir, setActiveSteerDir] = useState<number>(0);
  const [activeGas, setActiveGas] = useState(false);
  const [activeBrake, setActiveBrake] = useState(false);
  const [activeDrift, setActiveDrift] = useState(false);
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const leftPtrs = useRef(new Set<number>());
  const rightPtrs = useRef(new Set<number>());
  const gasPtrs = useRef(new Set<number>());
  const brakePtrs = useRef(new Set<number>());
  const driftPtrs = useRef(new Set<number>());

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || (navigator.maxTouchPoints ?? 0) > 0 || window.innerWidth <= 900);

  if (freeCamActive && onFreeCamMove) {
    const fcBtn = (
      label: string,
      icon: React.ReactNode,
      onDown: () => void,
      onUp: () => void
    ) => (
      <button
        type="button"
        aria-label={label}
        onPointerDown={(e) => {
          e.preventDefault();
          onDown();
        }}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={onUp}
        className="vw-btn vw-surface w-11 h-11 rounded-xl flex items-center justify-center text-slate-100 touch-none active:bg-amber-500 active:text-slate-950"
      >
        {icon}
      </button>
    );

    return (
      <div
        data-testid="freecam-touch-controls"
        className="vw-panel-in fixed bottom-3 left-0 right-0 z-20 px-3 flex items-end justify-between pointer-events-none select-none sm:hidden"
      >
        <div className="pointer-events-auto grid grid-cols-3 gap-1.5">
          <div />
          {fcBtn('Move Forward', <ChevronUp className="w-5 h-5" />, () => onFreeCamMove({ forward: 1 }), () => onFreeCamMove({ forward: 0 }))}
          <div />
          {fcBtn('Move Left', <ChevronLeft className="w-5 h-5" />, () => onFreeCamMove({ right: -1 }), () => onFreeCamMove({ right: 0 }))}
          {fcBtn('Move Back', <ChevronDown className="w-5 h-5" />, () => onFreeCamMove({ forward: -1 }), () => onFreeCamMove({ forward: 0 }))}
          {fcBtn('Move Right', <ChevronRight className="w-5 h-5" />, () => onFreeCamMove({ right: 1 }), () => onFreeCamMove({ right: 0 }))}
        </div>

        <div className="pointer-events-auto flex flex-col gap-1.5 items-end">
          <div className="flex items-center gap-1.5">
            {fcBtn('Up', <span className="text-[11px] font-display font-bold">UP</span>, () => onFreeCamMove({ up: 1 }), () => onFreeCamMove({ up: 0 }))}
            {fcBtn('Down', <span className="text-[11px] font-display font-bold">DN</span>, () => onFreeCamMove({ up: -1 }), () => onFreeCamMove({ up: 0 }))}
            <button
              type="button"
              aria-label="Zoom In"
              onClick={() => onFreeCamZoom?.(-160)}
              className="vw-btn vw-surface w-11 h-11 rounded-xl flex items-center justify-center text-slate-100"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Zoom Out"
              onClick={() => onFreeCamZoom?.(160)}
              className="vw-btn vw-surface w-11 h-11 rounded-xl flex items-center justify-center text-slate-100"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Reset Free Camera"
              onClick={() => onFreeCamReset?.()}
              className="vw-btn vw-surface px-3 h-10 rounded-xl flex items-center gap-1 text-xs font-display font-bold text-slate-200"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
            <button
              type="button"
              aria-label="Exit Free Camera"
              onClick={() => onFreeCamExit?.()}
              className="vw-btn bg-amber-500 text-slate-950 px-3.5 h-10 rounded-xl flex items-center gap-1 text-xs font-display font-bold"
            >
              <X className="w-3.5 h-3.5" /> Exit
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (controls.showTouchControls === 'never') return null;
  if (controls.showTouchControls === 'auto' && !isTouchDevice) return null;

  const isLeftHanded = controls.touchLayout === 'left';
  const opacityStyle = { opacity: Math.max(0.35, Math.min(1, controls.touchOpacity)) };
  const btnScale = { transform: `scale(${controls.touchButtonScale})` };

  const syncSteer = () => {
    const dir = (rightPtrs.current.size > 0 ? 1 : 0) - (leftPtrs.current.size > 0 ? 1 : 0);
    setActiveSteerDir(dir);
    onTouchChange({ steer: dir });
  };

  const makeHoldHandlers = (
    setRef: React.MutableRefObject<Set<number>>,
    onUpdate: () => void
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Fallback for synthetic pointer events without capture support
      }
      setRef.current.add(e.pointerId);
      onUpdate();
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      onUpdate();
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      onUpdate();
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      onUpdate();
    },
  });

  const leftHandlers = makeHoldHandlers(leftPtrs, syncSteer);
  const rightHandlers = makeHoldHandlers(rightPtrs, syncSteer);
  const gasHandlers = makeHoldHandlers(gasPtrs, () => {
    const on = gasPtrs.current.size > 0;
    setActiveGas(on);
    onTouchChange({ throttle: on ? 1 : 0 });
  });
  const brakeHandlers = makeHoldHandlers(brakePtrs, () => {
    const on = brakePtrs.current.size > 0;
    setActiveBrake(on);
    onTouchChange({ brake: on ? 1 : 0 });
  });
  const driftHandlers = makeHoldHandlers(driftPtrs, () => {
    const on = driftPtrs.current.size > 0;
    setActiveDrift(on);
    onTouchChange({ handbrake: on });
  });

  const handleWheelPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const dx = (e.clientX - cx) / (rect.width * 0.48);
    const clamped = Math.max(-1, Math.min(1, dx));
    setSteerWheelAngle(clamped * 70);
    onTouchChange({ steer: clamped });
  };

  const resetWheel = () => {
    setSteerWheelAngle(0);
    onTouchChange({ steer: 0 });
  };

  const steerBlock =
    controls.touchSteeringType === 'wheel' ? (
      <div
        ref={wheelRef}
        data-testid="touch-steer-wheel"
        onPointerDown={(e) => {
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Synthetic event fallback
          }
          handleWheelPointer(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) handleWheelPointer(e);
        }}
        onPointerUp={resetWheel}
        onPointerCancel={resetWheel}
        onLostPointerCapture={resetWheel}
        className="w-28 h-28 rounded-full border-4 border-slate-200/80 bg-slate-950/65 flex items-center justify-center touch-none pointer-events-auto"
        style={{ transform: `rotate(${steerWheelAngle}deg) scale(${controls.touchButtonScale})` }}
        aria-label="Steering wheel"
      >
        <div className="w-full h-2 bg-slate-300/75" />
        <div className="absolute w-7 h-7 rounded-full bg-amber-500 border-2 border-slate-950" />
      </div>
    ) : (
      <div className="flex items-center gap-2 sm:gap-3 pointer-events-auto" style={btnScale}>
        <button
          type="button"
          data-testid="touch-steer-left"
          aria-label="Steer Left"
          aria-pressed={activeSteerDir < 0}
          {...leftHandlers}
          className={`vw-btn w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center touch-none ${
            activeSteerDir < 0 ? 'bg-amber-500 text-slate-950 border border-amber-300' : 'vw-surface text-slate-100'
          }`}
        >
          <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8" />
        </button>
        <button
          type="button"
          data-testid="touch-steer-right"
          aria-label="Steer Right"
          aria-pressed={activeSteerDir > 0}
          {...rightHandlers}
          className={`vw-btn w-12 h-12 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center touch-none ${
            activeSteerDir > 0 ? 'bg-amber-500 text-slate-950 border border-amber-300' : 'vw-surface text-slate-100'
          }`}
        >
          <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8" />
        </button>
      </div>
    );

  const pedalBlock = (
    <div className="flex items-end gap-1.5 sm:gap-2.5 pointer-events-auto" style={btnScale}>
      {controls.transmission === 'manual' && onShiftUp && onShiftDown && (
        <div className="flex flex-col gap-1 mr-0.5">
          <button
            type="button"
            aria-label="Shift Up"
            onPointerDown={(e) => {
              e.preventDefault();
              onShiftUp();
            }}
            className="vw-btn vw-surface w-9 h-9 rounded-lg flex items-center justify-center text-xs font-display font-bold text-amber-400 touch-none"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Shift Down"
            onPointerDown={(e) => {
              e.preventDefault();
              onShiftDown();
            }}
            className="vw-btn vw-surface w-9 h-9 rounded-lg flex items-center justify-center text-xs font-display font-bold text-sky-400 touch-none"
          >
            −
          </button>
        </div>
      )}
      <button
        type="button"
        data-testid="touch-horn"
        aria-label="Horn"
        onPointerDown={(e) => {
          e.preventDefault();
          onHorn();
        }}
        className="vw-btn vw-surface w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-slate-200 active:bg-slate-700 touch-none"
      >
        <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </button>
      <button
        type="button"
        data-testid="touch-drift"
        aria-label="Handbrake"
        aria-pressed={activeDrift}
        {...driftHandlers}
        className={`vw-btn w-11 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-[10px] sm:text-[11px] font-display font-bold touch-none ${
          activeDrift ? 'bg-amber-500 text-slate-950 border border-amber-300' : 'vw-surface text-amber-300'
        }`}
      >
        DRIFT
      </button>
      <button
        type="button"
        data-testid="touch-brake"
        aria-label="Brake or Reverse"
        aria-pressed={activeBrake}
        {...brakeHandlers}
        className={`vw-btn border border-red-500/60 w-12 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center text-[11px] sm:text-xs font-display font-bold touch-none ${
          activeBrake ? 'bg-red-600 text-white' : 'bg-red-950/85 text-red-100'
        }`}
      >
        BRK
      </button>
      <button
        type="button"
        data-testid="touch-gas"
        aria-label="Accelerate"
        aria-pressed={activeGas}
        {...gasHandlers}
        className={`vw-btn border border-amber-300/70 w-14 h-20 sm:w-16 sm:h-24 rounded-xl flex items-center justify-center text-[11px] sm:text-xs font-display font-bold text-slate-950 touch-none ${
          activeGas ? 'bg-amber-300' : 'bg-amber-500/90'
        }`}
      >
        GAS
      </button>
    </div>
  );

  return (
    <div
      className="fixed bottom-3 sm:bottom-16 left-0 right-0 z-20 px-2.5 sm:px-4 flex items-end justify-between pointer-events-none select-none"
      style={opacityStyle}
    >
      {isLeftHanded ? (
        <>
          {pedalBlock}
          {steerBlock}
        </>
      ) : (
        <>
          {steerBlock}
          {pedalBlock}
        </>
      )}
    </div>
  );
};

