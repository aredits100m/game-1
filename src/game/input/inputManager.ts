import { clamp } from '../core/math';
import type { InputState } from '../core/types';

export interface TouchInputPayload {
  throttle: number;
  brake: number;
  steer: number;
  handbrake: boolean;
}

export class InputManager {
  private readonly held = new Set<string>();
  private readonly justPressed = new Set<string>();
  private touch: TouchInputPayload = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  private attached = false;
  private onAnyGesture?: () => void;

  constructor(onAnyGesture?: () => void) {
    this.onAnyGesture = onAnyGesture;
  }

  public attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    this.attached = true;
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  public detach(): void {
    if (!this.attached || typeof window === 'undefined') return;
    this.attached = false;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  public setTouchInput(partial: Partial<TouchInputPayload>): void {
    this.touch = { ...this.touch, ...partial };
    this.onAnyGesture?.();
  }

  public triggerAction(
    action: 'camera' | 'pause' | 'horn' | 'map' | 'phone' | 'interact' | 'mute' | 'reset' | 'shiftUp' | 'shiftDown'
  ): void {
    if (action === 'camera') this.justPressed.add('KeyC');
    else if (action === 'pause') this.justPressed.add('Escape');
    else if (action === 'horn') this.justPressed.add('KeyH');
    else if (action === 'map') this.justPressed.add('KeyM');
    else if (action === 'phone') this.justPressed.add('Tab');
    else if (action === 'interact') this.justPressed.add('KeyE');
    else if (action === 'mute') this.justPressed.add('KeyU');
    else if (action === 'reset') this.justPressed.add('KeyR');
    else if (action === 'shiftUp') this.justPressed.add('ShiftLeft');
    else if (action === 'shiftDown') this.justPressed.add('ControlLeft');
    this.onAnyGesture?.();
  }

  public getFreeCamMove(): { forward: number; right: number; up: number; sprint: boolean } {
    let forward = 0;
    let right = 0;
    let up = 0;
    if (this.held.has('KeyW') || this.held.has('ArrowUp')) forward += 1;
    if (this.held.has('KeyS') || this.held.has('ArrowDown')) forward -= 1;
    if (this.held.has('KeyD') || this.held.has('ArrowRight')) right += 1;
    if (this.held.has('KeyA') || this.held.has('ArrowLeft')) right -= 1;
    if (this.held.has('KeyE')) up += 1;
    if (this.held.has('KeyQ')) up -= 1;
    return {
      forward,
      right,
      up,
      sprint: this.held.has('ShiftLeft') || this.held.has('ShiftRight'),
    };
  }

  public clearHeld(): void {
    this.held.clear();
    this.justPressed.clear();
    this.touch = { throttle: 0, brake: 0, steer: 0, handbrake: false };
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.onAnyGesture?.();
    if (!e.repeat && !this.held.has(code)) {
      this.justPressed.add(code);
    }
    this.held.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private handleBlur = (): void => {
    this.clearHeld();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearHeld();
    }
  };

  public poll(): InputState {
    // Keyboard
    let throttle = this.held.has('KeyW') || this.held.has('ArrowUp') ? 1 : 0;
    let brake = this.held.has('KeyS') || this.held.has('ArrowDown') ? 1 : 0;
    let steer = 0;
    if (this.held.has('KeyA') || this.held.has('ArrowLeft')) steer -= 1;
    if (this.held.has('KeyD') || this.held.has('ArrowRight')) steer += 1;
    let handbrake = this.held.has('Space');

    // Merge Touch
    throttle = Math.max(throttle, clamp(this.touch.throttle, 0, 1));
    brake = Math.max(brake, clamp(this.touch.brake, 0, 1));
    if (Math.abs(this.touch.steer) > 0.05) {
      steer = clamp(this.touch.steer, -1, 1);
    }
    handbrake = handbrake || this.touch.handbrake;

    // Optional Gamepad API merge
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const gp = navigator.getGamepads()[0];
      if (gp) {
        const ax = gp.axes[0] ?? 0;
        if (Math.abs(ax) > 0.12) steer = clamp(ax, -1, 1);
        const rt = gp.buttons[7]?.value ?? 0;
        const lt = gp.buttons[6]?.value ?? 0;
        if (rt > 0.05) throttle = Math.max(throttle, rt);
        if (lt > 0.05) brake = Math.max(brake, lt);
        if (gp.buttons[0]?.pressed) handbrake = true;
      }
    }

    const state: InputState = {
      throttle,
      brake,
      steer,
      handbrake,
      horn: this.justPressed.has('KeyH'),
      cameraJustPressed: this.justPressed.has('KeyC'),
      pauseJustPressed: this.justPressed.has('Escape') || this.justPressed.has('KeyP'),
      shiftUpJustPressed: this.justPressed.has('KeyE') || this.justPressed.has('ShiftLeft'),
      shiftDownJustPressed: this.justPressed.has('KeyQ') || this.justPressed.has('ControlLeft'),
      interactJustPressed: this.justPressed.has('KeyF') || this.justPressed.has('KeyE'),
      resetJustPressed: this.justPressed.has('KeyR'),
      mapJustPressed: this.justPressed.has('KeyM'),
      phoneJustPressed: this.justPressed.has('Tab'),
      muteJustPressed: this.justPressed.has('KeyU'),
    };

    this.justPressed.clear();
    return state;
  }
}
