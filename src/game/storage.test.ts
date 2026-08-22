import { describe, expect, it } from 'vitest';
import { BEST_SCORE_KEY, SETTINGS_KEY } from './constants';
import { readAudioSettings, readBestScore, writeAudioSettings, writeBestScore } from './storage';

describe('safe local storage', () => {
  it('reads and writes the versioned score key', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    writeBestScore(18.9, storage);
    expect(values.get(BEST_SCORE_KEY)).toBe('18');
    expect(readBestScore(storage)).toBe(18);
  });

  it('persists mute settings with the versioned settings key', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    writeAudioSettings({ muted: true }, storage);
    expect(values.has(SETTINGS_KEY)).toBe(true);
    expect(readAudioSettings(storage)).toEqual({ muted: true });
  });

  it('falls back safely when storage throws or contains invalid JSON', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readBestScore(broken)).toBe(0);
    expect(readAudioSettings(broken)).toEqual({ muted: false });
    expect(() => writeBestScore(10, broken)).not.toThrow();
    expect(() => writeAudioSettings({ muted: true }, broken)).not.toThrow();
  });
});
