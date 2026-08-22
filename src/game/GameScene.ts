import Phaser from 'phaser';
import { AudioEngine } from './audio';
import { GameBridge } from './bridge';
import { GAME_HEIGHT, GAME_WIDTH, MAX_CHARGE_MS } from './constants';
import {
  applyLandingScore,
  chargeToPower,
  classifyMiss,
  createPlatformSpec,
  evaluateLanding,
  jumpEndpoint,
  pointAlongJump,
} from './logic';
import { readBestScore, writeBestScore } from './storage';
import type {
  GameCommand,
  GamePhase,
  MissDirection,
  PlatformKind,
  PlatformSpec,
  PlayerState,
  ScoreState,
} from './types';

interface RenderedPlatform extends PlatformSpec {
  sprite: Phaser.GameObjects.Image;
}

const PLATFORM_TEXTURES: Record<PlatformKind, string> = {
  lotus: 'platform-lotus',
  drum: 'platform-drum',
  bambooStone: 'platform-bamboo-stone',
  blossom: 'platform-blossom',
  water: 'platform-water',
  bridge: 'platform-bridge',
};

const PLAYER_TEXTURES: Record<PlayerState, string> = {
  idle: 'rabbit-idle',
  charge: 'rabbit-charge',
  jump: 'rabbit-jump',
  descend: 'rabbit-descend',
  perfect: 'rabbit-perfect',
  fall: 'rabbit-fall',
};

export class GameScene extends Phaser.Scene {
  private readonly bridge: GameBridge;
  private readonly audio: AudioEngine;
  private phase: GamePhase = 'ready';
  private phaseBeforePause: GamePhase = 'ready';
  private scoreState: ScoreState = {
    score: 0,
    bestScore: 0,
    perfectStreak: 0,
    lastAward: 0,
  };
  private background!: Phaser.GameObjects.Image;
  private player!: Phaser.GameObjects.Image;
  private platforms: RenderedPlatform[] = [];
  private currentPlatform!: RenderedPlatform;
  private targetPlatform!: RenderedPlatform;
  private previewPlatform!: RenderedPlatform;
  private chargeStartedAt = 0;
  private activePointerId: number | null = null;
  private playerBaseWidth = 0;
  private playerBaseHeight = 0;
  private nextPlatformId = 1;
  private assetErrors: string[] = [];
  private unsubscribeCommand: (() => void) | null = null;
  private unsubscribeInput: (() => void) | null = null;

  constructor(bridge: GameBridge, audio: AudioEngine) {
    super('main');
    this.bridge = bridge;
    this.audio = audio;
  }

  preload(): void {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.assetErrors.push(file.key);
    });

    this.load.image('cloudscape', '/assets/backgrounds/cloudscape.webp');
    Object.entries(PLAYER_TEXTURES).forEach(([state, key]) => {
      this.load.image(key, `/assets/characters/rabbit-${state}.png`);
    });
    Object.entries(PLATFORM_TEXTURES).forEach(([kind, key]) => {
      const fileName = kind === 'bambooStone' ? 'bamboo-stone' : kind;
      this.load.image(key, `/assets/platforms/${fileName}.png`);
    });
  }

  create(): void {
    if (this.assetErrors.length > 0) {
      this.phase = 'assetError';
      const message = `资源加载失败：${this.assetErrors.join('、')}`;
      this.bridge.emit('assetError', message);
      this.bridge.emit('phaseChanged', 'assetError');
      return;
    }

    this.background = this.add
      .image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'cloudscape')
      .setDisplaySize(GAME_WIDTH, GAME_HEIGHT)
      .setDepth(-100);

    this.scoreState = {
      score: 0,
      bestScore: readBestScore(),
      perfectStreak: 0,
      lastAward: 0,
    };

    this.createInitialPlatforms();
    this.player = this.add.image(this.currentPlatform.x, this.currentPlatform.y + 5, PLAYER_TEXTURES.idle);
    this.player.setOrigin(0.5, 0.92).setDepth(1000);
    this.setPlayerState('idle');

    this.bindCanvasInput();
    this.input.keyboard?.on('keydown-SPACE', this.beginCharge, this);
    this.input.keyboard?.on('keyup-SPACE', this.releaseCharge, this);

    this.unsubscribeCommand = this.bridge.onCommand((command) => this.handleCommand(command));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeCommand?.();
      this.unsubscribeCommand = null;
      this.unsubscribeInput?.();
      this.unsubscribeInput = null;
    });

    this.bridge.emit('scoreChanged', this.scoreState);
    this.bridge.emit('chargeChanged', 0);
    this.bridge.emit('missChanged', null);
    this.setPhase('ready');
  }

  update(time: number): void {
    if (this.phase !== 'charging') return;
    const elapsed = performance.now() - this.chargeStartedAt;
    const power = chargeToPower(elapsed);
    this.bridge.emit('chargeChanged', power);
    const pulse = Math.sin(time / 80) * 0.012;
    this.player.setDisplaySize(
      this.playerBaseWidth * (1 + power * 0.08 + pulse),
      this.playerBaseHeight * (1 - power * 0.22 - pulse),
    );
    if (elapsed >= MAX_CHARGE_MS) this.releaseCharge();
  }

  private createInitialPlatforms(): void {
    const currentSpec: PlatformSpec = {
      id: this.nextPlatformId++,
      kind: 'bambooStone',
      x: 195,
      y: 690,
      hitWidth: 112,
      hitDepth: 29,
      visualWidth: 184,
    };
    let targetSpec = createPlatformSpec(currentSpec, 0, this.nextPlatformId++);
    targetSpec = { ...targetSpec, kind: 'drum' };
    const previewSpec = createPlatformSpec(targetSpec, 0, this.nextPlatformId++);

    this.currentPlatform = this.renderPlatform(currentSpec);
    this.targetPlatform = this.renderPlatform(targetSpec);
    this.previewPlatform = this.renderPlatform(previewSpec);
    this.platforms = [this.currentPlatform, this.targetPlatform, this.previewPlatform];
  }

  private renderPlatform(spec: PlatformSpec): RenderedPlatform {
    const sprite = this.add.image(spec.x, spec.y, PLATFORM_TEXTURES[spec.kind]);
    const source = sprite.texture.getSourceImage() as HTMLImageElement;
    const ratio = source.height / source.width;
    sprite.setDisplaySize(spec.visualWidth, spec.visualWidth * ratio);
    sprite.setOrigin(0.5, 0.28).setDepth(Math.round(spec.y));
    return { ...spec, sprite };
  }

  private beginCharge(): void {
    if (this.phase !== 'ready') return;
    void this.audio.unlock();
    this.chargeStartedAt = performance.now();
    this.setPlayerState('charge');
    this.audio.play('charge');
    this.setPhase('charging');
  }

  private releaseCharge(): void {
    if (this.phase !== 'charging') return;
    const duration = performance.now() - this.chargeStartedAt;
    const power = chargeToPower(duration);
    this.bridge.emit('chargeChanged', power);
    this.performJump(power);
  }

  private bindCanvasInput(): void {
    const canvas = this.game.canvas;
    const preventContextMenu = (event: Event) => event.preventDefault();

    if ('PointerEvent' in window) {
      const onPointerDown = (event: PointerEvent) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        this.activePointerId = event.pointerId;
        canvas.setPointerCapture?.(event.pointerId);
        this.beginCharge();
      };
      const onPointerUp = (event: PointerEvent) => {
        if (event.pointerId !== this.activePointerId) return;
        event.preventDefault();
        this.activePointerId = null;
        this.releaseCharge();
      };

      canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
      canvas.addEventListener('pointerup', onPointerUp, { passive: false });
      canvas.addEventListener('pointercancel', onPointerUp, { passive: false });
      canvas.addEventListener('contextmenu', preventContextMenu);
      this.unsubscribeInput = () => {
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        canvas.removeEventListener('contextmenu', preventContextMenu);
      };
      return;
    }

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      event.preventDefault();
      this.beginCharge();
    };
    const onTouchEnd = (event: TouchEvent) => {
      event.preventDefault();
      this.releaseCharge();
    };

    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', onTouchEnd, { passive: false });
    canvas.addEventListener('contextmenu', preventContextMenu);
    this.unsubscribeInput = () => {
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
      canvas.removeEventListener('contextmenu', preventContextMenu);
    };
  }

  private performJump(power: number): void {
    this.setPhase('jumping');
    this.setPlayerState('jump');
    this.audio.play('jump');

    const start = { x: this.player.x, y: this.player.y };
    const target = { x: this.targetPlatform.x, y: this.targetPlatform.y + 5 };
    const endpoint = jumpEndpoint(start, target, power);
    const duration = 500 + power * 170;
    const arcHeight = 92 + power * 42;

    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const progress = tween.getValue() ?? 0;
        const point = pointAlongJump(start, endpoint, progress, arcHeight);
        this.player.setPosition(point.x, point.y);
        this.player.setAngle((this.targetPlatform.x - start.x) * 0.025 * Math.sin(Math.PI * progress));
        if (progress > 0.56 && this.player.texture.key !== PLAYER_TEXTURES.descend) {
          this.setPlayerState('descend');
        }
      },
      onComplete: () => this.finishJump(start, endpoint),
    });
  }

  private finishJump(start: { x: number; y: number }, endpoint: { x: number; y: number }): void {
    const result = evaluateLanding(endpoint, this.targetPlatform);
    if (!result.landed) {
      const target = { x: this.targetPlatform.x, y: this.targetPlatform.y + 5 };
      const missDirection = classifyMiss(start, target, endpoint);
      this.bridge.emit('missChanged', missDirection);
      this.failJump(endpoint, missDirection);
      return;
    }

    this.bridge.emit('missChanged', null);
    this.player.setPosition(this.targetPlatform.x, this.targetPlatform.y + 5).setAngle(0);
    this.scoreState = applyLandingScore(this.scoreState, result.perfect);
    if (this.scoreState.score >= this.scoreState.bestScore) {
      writeBestScore(this.scoreState.bestScore);
    }
    this.bridge.emit('scoreChanged', this.scoreState);
    this.audio.play(result.perfect ? 'perfect' : 'land');
    this.setPlayerState(result.perfect ? 'perfect' : 'idle');
    this.setPhase('landed');

    // Hold the front-facing landing pose long enough to make the orientation change readable.
    this.time.delayedCall(result.perfect ? 420 : 320, () => this.advanceWorld());
  }

  private advanceWorld(): void {
    const previous = this.currentPlatform;
    this.currentPlatform = this.targetPlatform;
    this.targetPlatform = this.previewPlatform;
    const shift = 625 - this.currentPlatform.y;
    const movingTargets: Phaser.GameObjects.Image[] = [...this.platforms.map((platform) => platform.sprite), this.player];

    this.tweens.add({
      targets: movingTargets,
      y: `+=${shift}`,
      duration: 430,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        this.platforms.forEach((platform) => platform.sprite.setDepth(Math.round(platform.sprite.y)));
        this.player.setDepth(1000);
      },
      onComplete: () => {
        this.platforms.forEach((platform) => {
          platform.x = platform.sprite.x;
          platform.y = platform.sprite.y;
        });
        previous.sprite.destroy();
        this.platforms = this.platforms.filter((platform) => platform.id !== previous.id);

        const nextSpec = createPlatformSpec(
          this.targetPlatform,
          this.scoreState.score,
          this.nextPlatformId++,
        );
        this.previewPlatform = this.renderPlatform(nextSpec);
        this.platforms.push(this.previewPlatform);
        this.setPlayerState('idle');
        this.bridge.emit('chargeChanged', 0);
        this.setPhase('ready');
      },
    });

    this.tweens.add({
      targets: this.background,
      y: GAME_HEIGHT / 2 + 7,
      duration: 215,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  private failJump(endpoint: { x: number; y: number }, missDirection: MissDirection): void {
    this.audio.play('fall');
    const axis = new Phaser.Math.Vector2(
      this.targetPlatform.x - this.currentPlatform.x,
      this.targetPlatform.y - this.currentPlatform.y,
    ).normalize();
    const isLong = missDirection === 'long';
    const coastDistance = isLong ? 48 : 7;
    const coastX = endpoint.x + axis.x * coastDistance;
    const coastY = endpoint.y + axis.y * coastDistance + (isLong ? 8 : 22);

    const missMarker = this.add
      .ellipse(endpoint.x, endpoint.y + 7, isLong ? 38 : 27, 11, isLong ? 0xff705d : 0xffcf65, 0.3)
      .setStrokeStyle(2, 0xfff3c1, 0.72)
      .setDepth(995);
    this.tweens.add({
      targets: missMarker,
      alpha: 0,
      scaleX: 1.7,
      scaleY: 1.7,
      duration: 520,
      ease: 'Quad.easeOut',
      onComplete: () => missMarker.destroy(),
    });

    this.tweens.add({
      targets: this.player,
      x: coastX,
      y: coastY,
      angle: isLong ? axis.x * 16 : -axis.x * 8,
      duration: isLong ? 190 : 115,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.setPlayerState('fall');
        const fallDrift = axis.x * (isLong ? 48 : -14);
        this.tweens.add({
          targets: this.player,
          x: `+=${fallDrift}`,
          y: GAME_HEIGHT + 160,
          angle: isLong ? 96 : -72,
          alpha: 0.58,
          duration: isLong ? 780 : 660,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.bridge.emit('chargeChanged', 0);
            this.setPhase('gameOver');
          },
        });
      },
    });
  }

  private setPlayerState(state: PlayerState): void {
    this.player.setTexture(PLAYER_TEXTURES[state]);
    const source = this.player.texture.getSourceImage() as HTMLImageElement;
    const desiredHeight = state === 'charge' ? 91 : state === 'fall' ? 104 : 110;
    const ratio = source.width / source.height;
    this.playerBaseWidth = desiredHeight * ratio;
    this.playerBaseHeight = desiredHeight;
    this.player.setDisplaySize(this.playerBaseWidth, this.playerBaseHeight);
    this.player.setOrigin(0.5, 0.92);
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    this.bridge.emit('phaseChanged', phase);
  }

  private handleCommand(command: GameCommand): void {
    switch (command.type) {
      case 'pause':
        if (this.phase === 'gameOver' || this.phase === 'assetError' || this.phase === 'paused') return;
        this.phaseBeforePause = this.phase === 'charging' ? 'ready' : this.phase;
        if (this.phase === 'charging') {
          this.setPlayerState('idle');
          this.bridge.emit('chargeChanged', 0);
        }
        this.setPhase('paused');
        this.scene.pause();
        break;
      case 'resume':
        if (this.phase !== 'paused') return;
        this.scene.resume();
        this.setPhase(this.phaseBeforePause);
        break;
      case 'restart':
      case 'home':
        this.scene.resume();
        this.scene.restart();
        break;
      case 'setMuted':
        this.audio.setMuted(command.muted);
        break;
    }
  }
}
