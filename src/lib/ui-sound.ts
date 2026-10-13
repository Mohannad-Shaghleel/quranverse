import { createSoundEngine, type UiSoundEngine, type SoundDiagnostic } from './ui-sound-engine.ts';

export type UiSoundKind = 'select' | 'station' | 'navigate' | 'press' | 'open' | 'close';
export type SoundPreference = { version: 1; enabled: boolean; volume: number };
export const SOUND_STORAGE_KEY = 'quranverse.ui-sound.v1';
const defaults: SoundPreference = { version: 1, enabled: false, volume: 0.22 };

export function parseSoundPreference(raw: string | null): SoundPreference {
  try {
    if (!raw || raw.length > 256) return { ...defaults };
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return { ...defaults };
    const item = value as Partial<SoundPreference>;
    if (item.version !== 1 || typeof item.enabled !== 'boolean' || typeof item.volume !== 'number' || !Number.isFinite(item.volume) || item.volume < 0 || item.volume > 1) return { ...defaults };
    return { version: 1, enabled: item.enabled, volume: item.volume };
  } catch { return { ...defaults }; }
}

export function createUiSoundController(environment: {
  load: () => UiSoundEngine | null | Promise<UiSoundEngine | null>;
  persist: (value: SoundPreference) => void;
  visible: () => boolean;
  activated: () => boolean;
  now: () => number;
  trace?: (event: SoundDiagnostic) => void;
}) {
  let preference = { ...defaults };
  let engine: UiSoundEngine | null = null;
  let loading: Promise<UiSoundEngine | null> | null = null;
  let generation = 0;
  let lastPlay = -Infinity;
  let lastKind: UiSoundKind | null = null;
  let request = 0;
  let disposed = false;
  const listeners = new Set<() => void>();
  function notify() { for (const listener of listeners) listener(); }
  function save() { try { environment.persist(preference); } catch { /* private/full storage */ } }
  async function play(kind: UiSoundKind): Promise<boolean> {
    const trace = (stage: SoundDiagnostic['stage'], reason?: string) => environment.trace?.({ stage, kind, at: environment.now(), reason });
    trace('request');
    if (disposed || !preference.enabled || preference.volume === 0 || !environment.visible() || !environment.activated()) {
      trace('skipped', disposed ? 'disposed' : !preference.enabled ? 'muted' : preference.volume === 0 ? 'zero-volume' : !environment.visible() ? 'hidden' : 'no-gesture'); return false;
    }
    const now = environment.now();
    // Suppress a duplicate of the same action, never a different action after enable.
    if (kind === lastKind && now - lastPlay < 40) { trace('skipped', 'rate-limit'); return false; }
    lastPlay = now; lastKind = kind;
    const token = generation;
    const latest = ++request;
    try {
      // Production allocation is synchronous in the gesture. Async loaders remain
      // supported, with latest-request-wins rather than a delayed playback queue.
      if (!engine && !loading) {
        const loaded = environment.load();
        if (loaded instanceof Promise) loading = loaded;
        else engine = loaded;
      }
      const loaded = engine ?? (loading ? await loading : null);
      if (disposed) { loaded?.dispose(); return false; }
      engine = loaded;
      loading = null;
      if (latest !== request) { trace('skipped', 'superseded'); return false; }
      if (token !== generation || !preference.enabled || !environment.visible()) { engine?.pause(); return false; }
      if (!engine) { trace('rejected', 'unsupported'); return false; }
      return await engine.play(kind, preference.volume);
    } catch (error) { loading = null; trace('rejected', error instanceof Error ? error.name : 'load-failed'); return false; }
  }
  return {
    getSnapshot: () => preference,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    restore(raw: string | null) { preference = parseSoundPreference(raw); notify(); },
    setEnabled(enabled: boolean) {
      preference = { ...preference, enabled }; generation++; save(); notify();
      if (!enabled) engine?.pause();
      else { lastPlay = -Infinity; lastKind = null; void play('open'); }
    },
    setVolume(volume: number) {
      if (!Number.isFinite(volume)) return;
      preference = { ...preference, volume: Math.min(1, Math.max(0, volume)) }; save(); notify();
      if (preference.volume === 0) { generation++; engine?.pause(); }
    },
    play,
    pause() { generation++; engine?.pause(); },
    dispose() { disposed = true; generation++; engine?.dispose(); listeners.clear(); },
  };
}

function diagnostic(event: SoundDiagnostic) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('quranverse:sfx', { detail: event }));
}
const browserController = createUiSoundController({
  load() {
    if (typeof window === 'undefined' || !window.AudioContext) return null;
    if (!uiSound.getSnapshot().enabled || document.visibilityState === 'hidden') return null;
    return createSoundEngine(new window.AudioContext({ latencyHint: 'interactive' }), diagnostic);
  },
  persist(value) { if (typeof window !== 'undefined') window.localStorage.setItem(SOUND_STORAGE_KEY, JSON.stringify(value)); },
  visible: () => typeof document !== 'undefined' && document.visibilityState !== 'hidden',
  activated: () => typeof navigator !== 'undefined' && (!navigator.userActivation || navigator.userActivation.hasBeenActive),
  now: () => performance.now(),
  trace: diagnostic,
});

export const uiSound = browserController;
/** Call from an actual action, never hover or a rendering effect. */
export function playUiSound(kind: UiSoundKind) { void uiSound.play(kind); }
