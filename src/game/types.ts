export type GamePhase =
  | 'ready'
  | 'charging'
  | 'jumping'
  | 'landed'
  | 'paused'
  | 'gameOver'
  | 'assetError';

export type PlayerState = 'idle' | 'charge' | 'jump' | 'descend' | 'perfect' | 'fall';

export type PlatformKind = 'lotus' | 'drum' | 'bambooStone' | 'blossom' | 'water' | 'bridge';

export interface ScoreState {
  score: number;
  bestScore: number;
  perfectStreak: number;
  lastAward: number;
}

export interface AudioSettings {
  muted: boolean;
}

export interface PlatformSpec {
  id: number;
  kind: PlatformKind;
  x: number;
  y: number;
  hitWidth: number;
  hitDepth: number;
  visualWidth: number;
}

export interface LandingResult {
  landed: boolean;
  perfect: boolean;
  normalizedDistance: number;
}

export interface JumpPoint {
  x: number;
  y: number;
}

export type MissDirection = 'short' | 'long';

export type GameCommand =
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'restart' }
  | { type: 'home' }
  | { type: 'setMuted'; muted: boolean };

export interface GameEventMap {
  phaseChanged: GamePhase;
  scoreChanged: ScoreState;
  chargeChanged: number;
  missChanged: MissDirection | null;
  assetError: string;
}
