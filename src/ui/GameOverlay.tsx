import type { GamePhase, MissDirection, ScoreState } from '../game/types';
import { VolumeIcon } from './Icons';

interface GameOverlayProps {
  phase: GamePhase;
  score: ScoreState;
  muted: boolean;
  assetError: string;
  missDirection: MissDirection | null;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMuted: () => void;
}

export function GameOverlay({
  phase,
  score,
  muted,
  assetError,
  missDirection,
  onResume,
  onRestart,
  onHome,
  onToggleMuted,
}: GameOverlayProps) {
  if (phase === 'ready' && score.score === 0) {
    return <div className="start-hint">长按屏幕开始</div>;
  }

  if (phase === 'paused') {
    return (
      <div className="overlay dimmed">
        <section className="modal-panel pause-panel" aria-modal="true" aria-label="游戏已暂停">
          <h2>云间小憩</h2>
          <p>慢一点，也能跳得更远</p>
          <button className="primary-button" onClick={onResume}>继续游戏</button>
          <button className="secondary-button" onClick={onRestart}>重新开始</button>
          <button className="sound-row" onClick={onToggleMuted}>
            <VolumeIcon muted={muted} />
            {muted ? '开启声音' : '关闭声音'}
          </button>
        </section>
      </div>
    );
  }

  if (phase === 'gameOver') {
    return (
      <div className="overlay game-over-overlay">
        <section className="modal-panel result-panel" aria-modal="true" aria-label="本局结束">
          <div className="result-rabbit" aria-hidden="true" />
          <h2>本局得分</h2>
          <strong className="result-score">{score.score}</strong>
          <span className="best-score">最高 {score.bestScore}</span>
          {missDirection && (
            <span className={`miss-reason is-${missDirection}`}>
              {missDirection === 'short' ? '蓄力不足 · 再多一点' : '蓄力过猛 · 少一点点'}
            </span>
          )}
          <button className="primary-button" onClick={onRestart}>再来一局</button>
          <button className="secondary-button" onClick={onHome}>返回首页</button>
        </section>
      </div>
    );
  }

  if (phase === 'assetError') {
    return (
      <div className="overlay dimmed">
        <section className="modal-panel error-panel" role="alert">
          <h2>云路暂时断开</h2>
          <p>{assetError || '游戏资源没有完整载入，请刷新后重试。'}</p>
          <button className="primary-button" onClick={() => window.location.reload()}>刷新重试</button>
        </section>
      </div>
    );
  }

  return null;
}
