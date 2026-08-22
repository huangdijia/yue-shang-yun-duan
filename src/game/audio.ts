type SoundName = 'charge' | 'jump' | 'land' | 'perfect' | 'fall';

export class AudioEngine {
  private context: AudioContext | null = null;
  private musicTimer: number | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.context) {
      void this.context.resume();
    }
  }

  async unlock(): Promise<void> {
    if (!this.context) {
      this.context = new AudioContext();
    }
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
    if (this.musicTimer === null) {
      this.playMusicPhrase();
      this.musicTimer = window.setInterval(() => this.playMusicPhrase(), 6200);
    }
  }

  play(name: SoundName): void {
    if (!this.context || this.muted) return;
    const sounds: Record<SoundName, [number, number, number, OscillatorType]> = {
      charge: [190, 260, 0.12, 'sine'],
      jump: [290, 620, 0.22, 'triangle'],
      land: [170, 120, 0.12, 'sine'],
      perfect: [620, 980, 0.34, 'sine'],
      fall: [330, 90, 0.52, 'sawtooth'],
    };
    const [from, to, duration, type] = sounds[name];
    this.tone(from, to, duration, 0.055, type);
  }

  destroy(): void {
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    this.musicTimer = null;
    void this.context?.close();
    this.context = null;
  }

  private playMusicPhrase(): void {
    if (!this.context || this.muted) return;
    const notes = [261.63, 329.63, 392, 523.25, 392, 329.63];
    notes.forEach((frequency, index) => {
      window.setTimeout(() => this.tone(frequency, frequency, 0.58, 0.018, 'sine'), index * 690);
    });
  }

  private tone(
    startFrequency: number,
    endFrequency: number,
    duration: number,
    volume: number,
    type: OscillatorType,
  ): void {
    if (!this.context || this.muted) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(startFrequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(endFrequency, 1), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.02);
  }
}
