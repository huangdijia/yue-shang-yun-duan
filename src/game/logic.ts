import {
  MAX_CHARGE_MS,
  MAX_JUMP_DISTANCE,
  MIN_CHARGE_MS,
  MIN_JUMP_DISTANCE,
  PLATFORM_KINDS,
} from './constants';
import type { JumpPoint, LandingResult, MissDirection, PlatformSpec, ScoreState } from './types';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function chargeToPower(durationMs: number): number {
  const clamped = clamp(durationMs, MIN_CHARGE_MS, MAX_CHARGE_MS);
  return (clamped - MIN_CHARGE_MS) / (MAX_CHARGE_MS - MIN_CHARGE_MS);
}

export function powerToDistance(power: number): number {
  const eased = 1 - Math.pow(1 - clamp(power, 0, 1), 1.18);
  return MIN_JUMP_DISTANCE + eased * (MAX_JUMP_DISTANCE - MIN_JUMP_DISTANCE);
}

export function pointAlongJump(
  start: JumpPoint,
  end: JumpPoint,
  progress: number,
  arcHeight: number,
): JumpPoint {
  const t = clamp(progress, 0, 1);
  return {
    x: start.x + (end.x - start.x) * t,
    y: start.y + (end.y - start.y) * t - Math.sin(Math.PI * t) * arcHeight,
  };
}

export function jumpEndpoint(start: JumpPoint, target: JumpPoint, power: number): JumpPoint {
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  const targetDistance = Math.hypot(dx, dy) || 1;
  const travelDistance = powerToDistance(power);
  return {
    x: start.x + (dx / targetDistance) * travelDistance,
    y: start.y + (dy / targetDistance) * travelDistance,
  };
}

export function classifyMiss(start: JumpPoint, target: JumpPoint, endpoint: JumpPoint): MissDirection {
  const axisX = target.x - start.x;
  const axisY = target.y - start.y;
  const axisLengthSquared = axisX * axisX + axisY * axisY || 1;
  const travelledX = endpoint.x - start.x;
  const travelledY = endpoint.y - start.y;
  const progressAlongAxis = (travelledX * axisX + travelledY * axisY) / axisLengthSquared;
  return progressAlongAxis < 1 ? 'short' : 'long';
}

export function evaluateLanding(endpoint: JumpPoint, platform: PlatformSpec): LandingResult {
  const dx = (endpoint.x - platform.x) / (platform.hitWidth / 2);
  const dy = (endpoint.y - platform.y) / platform.hitDepth;
  const normalizedDistance = Math.hypot(dx, dy);
  return {
    landed: normalizedDistance <= 1,
    perfect: normalizedDistance <= 0.24,
    normalizedDistance,
  };
}

export function applyLandingScore(state: ScoreState, perfect: boolean): ScoreState {
  const perfectStreak = perfect ? state.perfectStreak + 1 : 0;
  const lastAward = perfect ? Math.min(perfectStreak * 2, 10) : 1;
  const score = state.score + lastAward;
  return {
    score,
    bestScore: Math.max(state.bestScore, score),
    perfectStreak,
    lastAward,
  };
}

export function createPlatformSpec(
  current: PlatformSpec,
  score: number,
  id: number,
  random: () => number = Math.random,
): PlatformSpec {
  const difficulty = clamp(score / 60, 0, 1);
  const gapY = 160 + random() * (50 + difficulty * 16);
  const maxOffsetX = 82 + difficulty * 40;
  const direction = random() < 0.5 ? -1 : 1;
  const offsetX = direction * (38 + random() * maxOffsetX);
  const x = clamp(current.x + offsetX, 66, 324);
  const hitWidth = 92 - difficulty * 18 + random() * 20;
  const visualWidth = hitWidth + 70;

  return {
    id,
    kind: PLATFORM_KINDS[Math.floor(random() * PLATFORM_KINDS.length)],
    x,
    y: current.y - gapY,
    hitWidth,
    hitDepth: 28 - difficulty * 5,
    visualWidth,
  };
}

export function isReachable(from: PlatformSpec, to: PlatformSpec): boolean {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return distance >= MIN_JUMP_DISTANCE && distance <= MAX_JUMP_DISTANCE - 4;
}
