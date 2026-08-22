import Phaser from 'phaser';
import { AudioEngine } from './audio';
import { GameBridge } from './bridge';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { GameScene } from './GameScene';

export interface GameRuntime {
  game: Phaser.Game;
  destroy: () => void;
}

export function createGame(parent: HTMLElement, bridge: GameBridge, muted: boolean): GameRuntime {
  const audio = new AudioEngine();
  audio.setMuted(muted);

  class BoundGameScene extends GameScene {
    constructor() {
      super(bridge, audio);
    }
  }

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    transparent: true,
    backgroundColor: '#72c8ef',
    scene: [BoundGameScene],
    render: {
      antialias: true,
      pixelArt: false,
      roundPixels: false,
    },
    input: {
      activePointers: 3,
    },
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
  });

  return {
    game,
    destroy: () => {
      game.destroy(true);
      audio.destroy();
    },
  };
}
