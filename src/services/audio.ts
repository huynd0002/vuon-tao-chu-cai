import { LetterTarget } from '../types/game';
import { getAssetUrl } from '../core/assetUrl';

export type DeviceSoundRole = 'teacher-tv' | 'student-ipad';

/**
 * SoundService:
 * - Nhạc nền: Phát file `nhacnen.mp3` (MỞ SẴN mặc định khi vào game, lặp vô hạn, có thể bật/tắt bất cứ lúc nào trong Menu).
 * - Âm hiệu ứng (SFX): Tổng hợp tức thì qua Web Audio API, không dùng giọng đọc TTS.
 */
class SoundService {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.85;
  private bgMusicEnabled = true; // Mở sẵn nhạc nền khi vào game
  private bgAudio: HTMLAudioElement | null = null;
  private role: DeviceSoundRole = 'teacher-tv';
  private unlockListenersBound = false;

  constructor() {
    this.bindFirstGestureAutoplay();
  }

  private bindFirstGestureAutoplay(): void {
    if (typeof window === 'undefined' || this.unlockListenersBound) return;
    this.unlockListenersBound = true;

    const handleFirstGesture = () => {
      if (this.bgMusicEnabled) {
        this.startBgMusic();
      }
      // Giữ listener đến khi audio thực sự phát được (tránh trường hợp trình duyệt từ chối lần đầu)
      if (this.bgAudio && !this.bgAudio.paused) {
        window.removeEventListener('pointerdown', handleFirstGesture);
        window.removeEventListener('keydown', handleFirstGesture);
      }
    };

    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
  }

  setRole(role: DeviceSoundRole): void {
    this.role = role;
    if (this.bgAudio) {
      this.bgAudio.volume = this.computeBgVolume();
    }
    if (this.bgMusicEnabled) {
      this.startBgMusic();
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getBgAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgAudio) {
      const audio = new Audio(getAssetUrl('nhacnen.mp3'));
      audio.loop = true;
      audio.preload = 'metadata';
      audio.volume = this.computeBgVolume();
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  private computeBgVolume(): number {
    // Giữ nhạc nền êm dịu để các hiệu ứng âm thanh khi hái táo vẫn nghe rõ ràng
    const roleFactor = this.role === 'student-ipad' ? 0.25 : 0.4;
    return Math.max(0, Math.min(1, this.volume * roleFactor));
  }

  /**
   * Mở khóa âm thanh trên Safari iPad khi chạm nút "Sẵn sàng" hoặc khi cô bấm "Thử tiếng" / "Vào Vườn Táo"
   */
  unlockAudio(playTestTone = false): void {
    const ctx = this.getContext();
    if (ctx) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      gain.gain.value = playTestTone && !this.muted ? 0.16 * this.volume : 0.0001;
      osc.frequency.value = 523.25; // C5
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + (playTestTone ? 0.16 : 0.02));

      if (playTestTone && !this.muted) {
        setTimeout(() => {
          this.playNote(659.25, 0.14, 'sine', 0.18);
          setTimeout(() => this.playNote(783.99, 0.22, 'sine', 0.22), 110);
        }, 110);
      }
    }

    if (this.bgMusicEnabled) {
      this.startBgMusic();
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.bgAudio) {
      this.bgAudio.volume = this.computeBgVolume();
    }
  }

  getVolume(): number {
    return this.volume;
  }

  setBgMusicEnabled(enabled: boolean): void {
    this.bgMusicEnabled = enabled;
    if (enabled) {
      this.startBgMusic();
    } else {
      this.stopBgMusic();
    }
  }

  isBgMusicEnabled(): boolean {
    return this.bgMusicEnabled;
  }

  private playNote(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    baseGain = 0.2,
    delaySec = 0
  ): void {
    if (this.muted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const roleMultiplier = this.role === 'student-ipad' ? 0.65 : 1.0;
    const effectiveGain = Math.max(0.001, baseGain * this.volume * roleMultiplier);

    const startTime = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(effectiveGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.02);
  }

  /**
   * 1. Đè/chạm vào quả táo: Tiếng bật "pop" trong trẻo
   */
  playPickApple(): void {
    this.playNote(493.88, 0.07, 'sine', 0.16, 0);
    this.playNote(659.25, 0.09, 'triangle', 0.15, 0.03);
  }

  /**
   * 2. Hái đúng vào giỏ: Tiếng "ting-ling" lấp lánh
   */
  playHarvestCorrect(_letter?: LetterTarget): void {
    this.playNote(587.33, 0.11, 'triangle', 0.22, 0); // D5
    this.playNote(880, 0.18, 'sine', 0.25, 0.07); // A5
    this.playNote(1174.66, 0.22, 'sine', 0.2, 0.14); // D6
  }

  /**
   * 3. Chọn nhầm chữ: Hiệu ứng âm "boing" trầm nhẹ
   */
  playHarvestWrong(_targetLetter?: LetterTarget): void {
    this.playNote(349.23, 0.13, 'sine', 0.16, 0);
    this.playNote(293.66, 0.18, 'sine', 0.16, 0.1);
  }

  /**
   * 4. Hoàn thành 10/10 của một đội: Hợp âm chiến thắng ngắn
   */
  playTeamCompleted(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playNote(n, 0.25, 'triangle', 0.24, idx * 0.09);
    });
  }

  /**
   * 5. Cả lớp hoàn thành 30/30: Nhạc hiệu chúc mừng
   */
  playAllCompletedFanfare(): void {
    const melody = [
      { f: 523.25, d: 0.16, t: 0 },
      { f: 659.25, d: 0.16, t: 0.15 },
      { f: 783.99, d: 0.16, t: 0.3 },
      { f: 1046.5, d: 0.32, t: 0.45 },
      { f: 880.0, d: 0.18, t: 0.8 },
      { f: 1046.5, d: 0.45, t: 0.98 },
    ];
    melody.forEach((m) => {
      this.playNote(m.f, m.d, 'triangle', 0.26, m.t);
    });
  }

  /**
   * 6. Hiệu ứng âm thanh khi bấm nút Reset
   */
  playResetEffect(): void {
    this.playNote(659.25, 0.08, 'sine', 0.16, 0);
    this.playNote(523.25, 0.08, 'sine', 0.16, 0.06);
    this.playNote(783.99, 0.16, 'triangle', 0.2, 0.12);
  }

  /**
   * Đếm ngược 3 - 2 - 1 - Bắt đầu
   */
  playCountdownTick(isFinalGo = false): void {
    if (isFinalGo) {
      this.playNote(880, 0.28, 'triangle', 0.26, 0);
    } else {
      this.playNote(523.25, 0.14, 'sine', 0.2, 0);
    }
  }

  private startBgMusic(): void {
    const audio = this.getBgAudio();
    if (!audio) return;
    audio.volume = this.computeBgVolume();
    if (!audio.paused) return;
    audio.play().catch(() => {
      // Nếu trình duyệt chặn autoplay trước khi chạm, listener pointerdown sẽ tự kích hoạt ngay khi có thao tác chạm đầu tiên
    });
  }

  private stopBgMusic(): void {
    if (!this.bgAudio) return;
    this.bgAudio.pause();
  }
}

export const soundService = new SoundService();
