import {
  THEME_MUSIC_URL,
  type MusicPlaybackStatus,
} from './audioSettings';

export type UiSfxKind = 'copy' | 'tab';

interface AudioContextConstructorLike {
  new (): AudioContext;
}

const TARGET_MUSIC_VOLUME = 0.32;
const FADE_IN_MS = 650;

class PoeAudioEngine {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private musicEnabled = true;
  private sfxEnabled = true;
  private status: MusicPlaybackStatus = 'muted';
  private statusListeners = new Set<(status: MusicPlaybackStatus) => void>();
  private unlockBound = false;
  private fadeFrameId: number | null = null;
  private lastSfx: { kind: UiSfxKind; at: number } | null = null;

  private emitStatus(next: MusicPlaybackStatus) {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }

  public subscribeStatus(listener: (status: MusicPlaybackStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public getStatus(): MusicPlaybackStatus {
    return this.status;
  }

  public getLastSfx(): { kind: UiSfxKind; at: number } | null {
    return this.lastSfx;
  }

  public getMusicElement(): HTMLAudioElement | null {
    return this.audioEl;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.audioEl) {
      const el = new Audio(THEME_MUSIC_URL);
      el.loop = true;
      el.preload = 'auto';
      el.volume = TARGET_MUSIC_VOLUME;
      el.setAttribute('data-testid', 'poe2-theme-music');
      // Attach to body (visually hidden) so DOM state and media checks stay transparent
      el.style.display = 'none';
      if (document.body) {
        document.body.appendChild(el);
      }
      this.audioEl = el;
    }
    return this.audioEl;
  }

  private cancelFade() {
    if (this.fadeFrameId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.fadeFrameId);
      this.fadeFrameId = null;
    }
  }

  private fadeInMusic(el: HTMLAudioElement) {
    this.cancelFade();
    if (typeof window === 'undefined' || typeof performance === 'undefined') {
      el.volume = TARGET_MUSIC_VOLUME;
      return;
    }
    const start = performance.now();
    el.volume = 0.04;
    const step = (now: number) => {
      if (!this.musicEnabled || el.paused) {
        this.fadeFrameId = null;
        return;
      }
      const progress = Math.min(1, (now - start) / FADE_IN_MS);
      el.volume = 0.04 + (TARGET_MUSIC_VOLUME - 0.04) * progress;
      if (progress < 1) {
        this.fadeFrameId = window.requestAnimationFrame(step);
      } else {
        el.volume = TARGET_MUSIC_VOLUME;
        this.fadeFrameId = null;
      }
    };
    this.fadeFrameId = window.requestAnimationFrame(step);
  }

  private handleUserGestureUnlock = (event: Event) => {
    if (!this.musicEnabled) {
      this.unbindUnlockListeners();
      return;
    }
    // If the user is clicking directly on the music toggle button to mute it,
    // let the button's onClick handler manage playback without starting first.
    const target = event.target as HTMLElement | null;
    if (target && typeof target.closest === 'function') {
      if (target.closest('[data-audio-control="music"]')) {
        return;
      }
    }
    this.unbindUnlockListeners();
    void this.tryStartMusic();
  };

  private bindUnlockListeners() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    window.addEventListener('pointerdown', this.handleUserGestureUnlock, { capture: true });
    window.addEventListener('keydown', this.handleUserGestureUnlock, { capture: true });
  }

  private unbindUnlockListeners() {
    if (!this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = false;
    window.removeEventListener('pointerdown', this.handleUserGestureUnlock, { capture: true });
    window.removeEventListener('keydown', this.handleUserGestureUnlock, { capture: true });
  }

  private async tryStartMusic(): Promise<void> {
    if (!this.musicEnabled) {
      this.emitStatus('muted');
      return;
    }
    const el = this.ensureAudioElement();
    if (!el) return;

    el.loop = true;
    if (!el.paused) {
      el.volume = TARGET_MUSIC_VOLUME;
      this.emitStatus('playing');
      return;
    }

    try {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        await playPromise;
      }
      if (!this.musicEnabled) {
        el.pause();
        this.emitStatus('muted');
        return;
      }
      this.unbindUnlockListeners();
      this.fadeInMusic(el);
      this.emitStatus('playing');
    } catch {
      if (this.musicEnabled) {
        this.emitStatus('awaiting-interaction');
        this.bindUnlockListeners();
      }
    }
  }

  public setMusicEnabled(enabled: boolean): void {
    this.musicEnabled = enabled;
    const el = this.ensureAudioElement();

    if (!enabled) {
      this.unbindUnlockListeners();
      this.cancelFade();
      if (el) {
        el.pause();
      }
      this.emitStatus('muted');
      return;
    }

    void this.tryStartMusic();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {
          // Ignore resume errors before user gesture
        });
      }
      return this.audioCtx;
    }

    const win = window as unknown as {
      AudioContext?: AudioContextConstructorLike;
      webkitAudioContext?: AudioContextConstructorLike;
    };
    const Ctor = win.AudioContext ?? win.webkitAudioContext;
    if (!Ctor) return null;

    try {
      this.audioCtx = new Ctor();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {
          // Ignore resume errors
        });
      }
      return this.audioCtx;
    } catch {
      return null;
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Atmospheric gothic rune/gold-seal chime when copying a dictionary term.
   */
  public playCopySfx(): void {
    if (!this.sfxEnabled) return;
    this.lastSfx = { kind: 'copy', at: Date.now() };
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Master warm filter so the chime sits softly inside the dark ARPG soundscape
    const masterFilter = ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(3200, now);
    masterFilter.connect(ctx.destination);

    // 1. Subtle metallic seal click at onset
    const clickSource = ctx.createBufferSource();
    clickSource.buffer = this.createNoiseBuffer(ctx, 0.03);
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(2200, now);
    clickFilter.Q.setValueAtTime(2.6, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(0.065, now + 0.004);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    clickSource.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(masterFilter);
    clickSource.start(now);
    clickSource.stop(now + 0.032);

    // 2. Warm dark-fantasy fifth chime (D5 -> A5)
    const notes: Array<{ freq: number; delay: number; peak: number; decay: number }> = [
      { freq: 587.33, delay: 0.0, peak: 0.085, decay: 0.22 },
      { freq: 880.0, delay: 0.042, peak: 0.062, decay: 0.28 },
    ];

    for (const note of notes) {
      const startAt = now + note.delay;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, startAt);

      const overtone = ctx.createOscillator();
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(note.freq * 2, startAt);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(note.peak, startAt + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.decay);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.0001, startAt);
      overtoneGain.gain.linearRampToValueAtTime(note.peak * 0.22, startAt + 0.006);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.decay * 0.65);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      gain.connect(masterFilter);
      overtoneGain.connect(masterFilter);

      osc.start(startAt);
      overtone.start(startAt);
      osc.stop(startAt + note.decay + 0.02);
      overtone.stop(startAt + note.decay + 0.02);
    }
  }

  /**
   * Weighty carved-obsidian stone slide & muted bronze latch on tab transitions.
   */
  public playTabSwitchSfx(): void {
    if (!this.sfxEnabled) return;
    this.lastSfx = { kind: 'tab', at: Date.now() };
    const ctx = this.getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Soft stone/parchment slide brush
    const brushSource = ctx.createBufferSource();
    brushSource.buffer = this.createNoiseBuffer(ctx, 0.11);
    const brushFilter = ctx.createBiquadFilter();
    brushFilter.type = 'bandpass';
    brushFilter.frequency.setValueAtTime(480, now);
    brushFilter.frequency.exponentialRampToValueAtTime(175, now + 0.095);
    brushFilter.Q.setValueAtTime(1.4, now);
    const brushGain = ctx.createGain();
    brushGain.gain.setValueAtTime(0.0001, now);
    brushGain.gain.linearRampToValueAtTime(0.095, now + 0.016);
    brushGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);
    brushSource.connect(brushFilter);
    brushFilter.connect(brushGain);
    brushGain.connect(ctx.destination);
    brushSource.start(now);
    brushSource.stop(now + 0.11);

    // 2. Deep stone resonance thud
    const thudOsc = ctx.createOscillator();
    thudOsc.type = 'triangle';
    thudOsc.frequency.setValueAtTime(124, now);
    thudOsc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
    const thudFilter = ctx.createBiquadFilter();
    thudFilter.type = 'lowpass';
    thudFilter.frequency.setValueAtTime(310, now);
    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.0001, now);
    thudGain.gain.linearRampToValueAtTime(0.14, now + 0.01);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.125);
    thudOsc.connect(thudFilter);
    thudFilter.connect(thudGain);
    thudGain.connect(ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.13);

    // 3. Subtle gilded metallic latch accent
    const latchOsc = ctx.createOscillator();
    latchOsc.type = 'sine';
    latchOsc.frequency.setValueAtTime(740, now + 0.012);
    latchOsc.frequency.exponentialRampToValueAtTime(520, now + 0.065);
    const latchGain = ctx.createGain();
    latchGain.gain.setValueAtTime(0.0001, now + 0.012);
    latchGain.gain.linearRampToValueAtTime(0.028, now + 0.018);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);
    latchOsc.connect(latchGain);
    latchGain.connect(ctx.destination);
    latchOsc.start(now + 0.012);
    latchOsc.stop(now + 0.08);
  }

  public dispose(): void {
    this.unbindUnlockListeners();
    this.cancelFade();
    if (this.audioEl) {
      this.audioEl.pause();
      if (this.audioEl.parentNode) {
        this.audioEl.parentNode.removeChild(this.audioEl);
      }
      this.audioEl = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.emitStatus('muted');
  }
}

export const poeAudioEngine = new PoeAudioEngine();
