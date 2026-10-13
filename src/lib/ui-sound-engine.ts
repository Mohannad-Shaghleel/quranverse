import type { UiSoundKind } from './ui-sound.ts';

export interface UiSoundEngine {
  play: (kind: UiSoundKind, volume: number) => Promise<boolean>;
  pause: () => void;
  dispose: () => void;
}
export type SoundDiagnostic = { stage: 'request' | 'skipped' | 'context' | 'scheduled' | 'rejected'; at: number; kind?: UiSoundKind; reason?: string; state?: AudioContextState; audioAt?: number; baseLatency?: number; outputLatency?: number };

/** Original, quiet ceramic/wood-like UI motifs. No samples, network or music. */
export function createSoundEngine(context: AudioContext, trace?: (event: SoundDiagnostic) => void): UiSoundEngine {
  const voices = new Set<OscillatorNode>();
  const gains = new Set<GainNode>();
  let disposed = false;
  let generation = 0;
  let paused = false;
  let suspension: Promise<void> | null = null;
  function suspend() {
    const pending = context.suspend().catch(() => {});
    suspension = pending;
    void pending.then(() => { if (suspension === pending) suspension = null; });
  }
  function stop() {
    generation++;
    for (const voice of voices) {
      voice.onended = null;
      try { voice.stop(); } catch { /* already ended */ }
      voice.disconnect();
    }
    for (const gain of gains) gain.disconnect();
    voices.clear();
    gains.clear();
  }
  return {
    async play(kind, volume) {
      if (disposed || context.state === 'closed') return false;
      stop();
      paused = false;
      const token = generation;
      try {
        trace?.({ stage: 'context', kind, at: performance.now(), state: context.state });
        if (context.state !== 'running' || suspension) await context.resume();
        if (disposed || token !== generation || context.state !== 'running') {
          // An obsolete resume must not suspend the newer request's context.
          if (paused && !disposed && context.state === 'running') suspend();
          trace?.({ stage: 'skipped', kind, at: performance.now(), reason: 'superseded-or-paused', state: context.state });
          return false;
        }
        const motifs: Record<UiSoundKind, { notes: number[]; duration: number; spacing: number; wave: OscillatorType }> = {
          press: { notes: [247], duration: .08, spacing: 0, wave: 'sine' },
          navigate: { notes: [330, 495], duration: .11, spacing: .035, wave: 'sine' },
          select: { notes: [330, 660], duration: .16, spacing: .04, wave: 'triangle' },
          station: { notes: [523.25, 784.88], duration: .19, spacing: .07, wave: 'sine' },
          open: { notes: [392, 523.25], duration: .12, spacing: .025, wave: 'sine' },
          close: { notes: [293.66], duration: .1, spacing: 0, wave: 'triangle' },
        };
        const start = context.currentTime;
        const motif = motifs[kind];
        motif.notes.forEach((frequency, index) => {
          const oscillator = context.createOscillator();
          const gain = context.createGain();
          const at = start + index * motif.spacing;
          const duration = motif.duration;
          oscillator.type = motif.wave;
          oscillator.frequency.setValueAtTime(frequency, at);
          oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.985, at + duration);
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * (motif.wave === 'triangle' ? .08 : .12) / (index + 1)), at + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
          oscillator.connect(gain);
          gain.connect(context.destination);
          voices.add(oscillator);
          gains.add(gain);
          oscillator.onended = () => {
            oscillator.disconnect(); gain.disconnect(); voices.delete(oscillator); gains.delete(gain);
          };
          oscillator.start(at);
          oscillator.stop(at + duration + 0.01);
        });
        trace?.({ stage: 'scheduled', kind, at: performance.now(), state: context.state, audioAt: start, baseLatency: context.baseLatency, outputLatency: context.outputLatency });
        return true;
      } catch (error) { stop(); trace?.({ stage: 'rejected', kind, at: performance.now(), state: context.state, reason: error instanceof Error ? error.name : 'playback-failed' }); return false; }
    },
    pause() {
      paused = true;
      stop();
      if (!disposed && context.state === 'running') suspend();
    },
    dispose() {
      disposed = true;
      stop();
      if (context.state !== 'closed') void context.close().catch(() => {});
    },
  };
}
