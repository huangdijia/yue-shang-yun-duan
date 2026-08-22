import { useEffect, useState } from 'react';
import { GameBridge } from './game/bridge';
import { readAudioSettings, readBestScore, writeAudioSettings } from './game/storage';
import type { GamePhase, MissDirection, ScoreState } from './game/types';
import { GameCanvas } from './ui/GameCanvas';
import { GameHud } from './ui/GameHud';
import { GameOverlay } from './ui/GameOverlay';

const initialScore = (): ScoreState => ({
  score: 0,
  bestScore: readBestScore(),
  perfectStreak: 0,
  lastAward: 0,
});

export function App() {
  const [bridge] = useState(() => new GameBridge());
  const [phase, setPhase] = useState<GamePhase>('ready');
  const [score, setScore] = useState<ScoreState>(initialScore);
  const [charge, setCharge] = useState(0);
  const [muted, setMuted] = useState(() => readAudioSettings().muted);
  const [missDirection, setMissDirection] = useState<MissDirection | null>(null);
  const [assetError, setAssetError] = useState('');

  useEffect(() => {
    const unsubscribe = [
      bridge.on('phaseChanged', setPhase),
      bridge.on('scoreChanged', setScore),
      bridge.on('chargeChanged', setCharge),
      bridge.on('missChanged', setMissDirection),
      bridge.on('assetError', setAssetError),
    ];
    return () => unsubscribe.forEach((stop) => stop());
  }, [bridge]);

  const toggleMuted = () => {
    setMuted((current) => {
      const next = !current;
      writeAudioSettings({ muted: next });
      bridge.command({ type: 'setMuted', muted: next });
      return next;
    });
  };

  return (
    <main className="app-shell">
      <section className="game-shell" aria-label="跃上云端">
        <GameCanvas bridge={bridge} muted={muted} />
        <GameHud
          phase={phase}
          score={score}
          charge={charge}
          muted={muted}
          onPause={() => bridge.command({ type: 'pause' })}
          onToggleMuted={toggleMuted}
        />
        <GameOverlay
          phase={phase}
          score={score}
          muted={muted}
          assetError={assetError}
          missDirection={missDirection}
          onResume={() => bridge.command({ type: 'resume' })}
          onRestart={() => bridge.command({ type: 'restart' })}
          onHome={() => bridge.command({ type: 'home' })}
          onToggleMuted={toggleMuted}
        />
      </section>
    </main>
  );
}
