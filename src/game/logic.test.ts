import { describe, expect, it } from 'vitest';
import {
  applyLandingScore,
  chargeToPower,
  classifyMiss,
  createPlatformSpec,
  evaluateLanding,
  isReachable,
  jumpEndpoint,
  pointAlongJump,
  powerToDistance,
} from './logic';
import type { PlatformSpec, ScoreState } from './types';

const platform: PlatformSpec = {
  id: 1,
  kind: 'lotus',
  x: 200,
  y: 400,
  hitWidth: 100,
  hitDepth: 25,
  visualWidth: 170,
};

describe('jump charge and trajectory', () => {
  it('clamps charge duration and maps it to the jump range', () => {
    expect(chargeToPower(0)).toBe(0);
    expect(chargeToPower(1200)).toBe(1);
    expect(chargeToPower(5000)).toBe(1);
    expect(powerToDistance(1)).toBeCloseTo(286);
  });

  it('creates a parabolic arc that starts and ends on the baseline', () => {
    const start = { x: 0, y: 100 };
    const end = { x: 100, y: 0 };
    expect(pointAlongJump(start, end, 0, 80)).toEqual(start);
    expect(pointAlongJump(start, end, 1, 80).x).toBeCloseTo(end.x);
    expect(pointAlongJump(start, end, 1, 80).y).toBeCloseTo(end.y);
    expect(pointAlongJump(start, end, 0.5, 80).y).toBeLessThan(0);
  });

  it('travels toward the target without in-air steering', () => {
    const endpoint = jumpEndpoint({ x: 0, y: 0 }, { x: 0, y: -200 }, 1);
    expect(endpoint.x).toBe(0);
    expect(endpoint.y).toBeLessThan(-200);
  });

  it('distinguishes short and long misses by their position along the jump axis', () => {
    const start = { x: 100, y: 600 };
    const target = { x: 200, y: 400 };
    expect(classifyMiss(start, target, { x: 175, y: 450 })).toBe('short');
    expect(classifyMiss(start, target, { x: 225, y: 350 })).toBe('long');
  });
});

describe('landing and score', () => {
  it('recognizes perfect, normal, and missed landings', () => {
    expect(evaluateLanding({ x: 200, y: 400 }, platform)).toMatchObject({ landed: true, perfect: true });
    expect(evaluateLanding({ x: 235, y: 400 }, platform)).toMatchObject({ landed: true, perfect: false });
    expect(evaluateLanding({ x: 280, y: 400 }, platform).landed).toBe(false);
  });

  it('awards escalating perfect bonuses capped at ten and resets on normal landings', () => {
    let score: ScoreState = { score: 0, bestScore: 0, perfectStreak: 0, lastAward: 0 };
    const awards: number[] = [];
    for (let i = 0; i < 7; i += 1) {
      score = applyLandingScore(score, true);
      awards.push(score.lastAward);
    }
    expect(awards).toEqual([2, 4, 6, 8, 10, 10, 10]);
    score = applyLandingScore(score, false);
    expect(score.lastAward).toBe(1);
    expect(score.perfectStreak).toBe(0);
    expect(score.bestScore).toBe(score.score);
  });
});

describe('platform generation', () => {
  it('always produces a reachable next platform at increasing difficulty', () => {
    let seed = 123456;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    let current = platform;
    for (let score = 0; score <= 100; score += 2) {
      const next = createPlatformSpec(current, score, score + 2, random);
      expect(isReachable(current, next)).toBe(true);
      expect(next.x).toBeGreaterThanOrEqual(66);
      expect(next.x).toBeLessThanOrEqual(324);
      current = next;
    }
  });
});
