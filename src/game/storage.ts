import { BEST_SCORE_KEY, SETTINGS_KEY } from './constants';
import type { AudioSettings } from './types';

export function readBestScore(storage: Pick<Storage, 'getItem'> = window.localStorage): number {
  try {
    const value = Number(storage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
  } catch {
    return 0;
  }
}

export function writeBestScore(score: number, storage: Pick<Storage, 'setItem'> = window.localStorage): void {
  try {
    storage.setItem(BEST_SCORE_KEY, String(Math.max(0, Math.floor(score))));
  } catch {
    // Storage can be unavailable in privacy mode. Gameplay remains functional.
  }
}

export function readAudioSettings(storage: Pick<Storage, 'getItem'> = window.localStorage): AudioSettings {
  try {
    const parsed = JSON.parse(storage.getItem(SETTINGS_KEY) ?? '{}') as Partial<AudioSettings>;
    return { muted: parsed.muted === true };
  } catch {
    return { muted: false };
  }
}

export function writeAudioSettings(
  settings: AudioSettings,
  storage: Pick<Storage, 'setItem'> = window.localStorage,
): void {
  try {
    storage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage failures must never interrupt the game loop.
  }
}
