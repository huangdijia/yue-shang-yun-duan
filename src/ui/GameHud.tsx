import type { GamePhase, ScoreState } from '../game/types';
import { PauseIcon, TouchIcon, VolumeIcon } from './Icons';

interface GameHudProps {
  phase: GamePhase;
  score: ScoreState;
  charge: number;
  muted: boolean;
  onPause: () => void;
  onToggleMuted: () => void;
}

export function GameHud({ phase, score, charge, muted, onPause, onToggleMuted }: GameHudProps) {
  const charging = phase === 'charging';
  const controlsDisabled = phase === 'gameOver' || phase === 'assetError';

  return (
    <div className="hud" aria-live="polite">
      <div className="brand" aria-label="跃上云端">
        <span>跃上</span>
        <span>云端</span>
      </div>

      <div className="score-board">
        <strong>{score.score}</strong>
        <span>最高 {score.bestScore}</span>
      </div>

      <div className="hud-actions">
        <button className="round-control" onClick={onPause} disabled={controlsDisabled} aria-label="暂停游戏">
          <PauseIcon />
        </button>
        <button className="round-control small" onClick={onToggleMuted} aria-label={muted ? '开启声音' : '关闭声音'}>
          <VolumeIcon muted={muted} />
        </button>
      </div>

      <div className={`charge-cluster ${charging ? 'is-active' : ''}`}>
        <span className="charge-label">{charging ? '蓄力中…' : '蓄力'}</span>
        <div className="charge-track">
          <div
            className="charge-fill"
            style={charging ? undefined : { height: `${Math.max(charge * 100, 4)}%` }}
          />
          <div className="charge-bunny">兔</div>
        </div>
      </div>

      {score.lastAward > 1 && phase === 'landed' && (
        <div className="perfect-toast">精准落地 · +{score.lastAward}</div>
      )}

      <div className="instruction">
        <TouchIcon />
        <span>长按蓄力 · 松手起跳</span>
      </div>
    </div>
  );
}
