import { useEffect, useRef } from 'react';
import { GameBridge } from '../game/bridge';
import { createGame } from '../game/createGame';

interface GameCanvasProps {
  bridge: GameBridge;
  muted: boolean;
}

export function GameCanvas({ bridge, muted }: GameCanvasProps) {
  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!parentRef.current) return;
    const runtime = createGame(parentRef.current, bridge, muted);
    return () => runtime.destroy();
  }, [bridge]);

  useEffect(() => {
    bridge.command({ type: 'setMuted', muted });
  }, [bridge, muted]);

  return <div className="game-canvas" ref={parentRef} aria-label="跃上云端游戏画面" />;
}
