import { LetterTarget } from '../types/game';
import { getAssetUrl } from '../core/assetUrl';

export type DeviceSoundRole = 'teacher-tv' | 'student-ipad';

/**
 * SoundService:
 * - Nhạc nền (`nhacnen.mp3`): CHỈ phát khi bắt đầu trò chơi (3-2-1), âm lượng tăng dần từ từ (fade-in 3 giây)
 *   và duy trì trong lúc chơi; có thể bật/tắt bất cứ lúc nào trong Menu.
 * - Âm hiệu ứng (SFX): Tổng hợp tức thì qua Web Audio API, không dùng giọng đọc TTS.
 */
class SoundService {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.85;
  private bgMusicEnabled = true; // Sẵn sàng phát khi bắt đầu 3-2-1 (không phát trước khi vào lượt)
  private bgPlaybackAllowed = false; // Chỉ true khi phòng đang ở trạng thái countdown / playing
  private bgAudio: HTMLAudioElement | null = null;
  private bgPrimed = false;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private fadeStartedAt = 0;
  private role: DeviceSoundRole = 'teacher-tv';

  setRole(role: DeviceSoundRole): void {
    this.role = role;
    if (this.bgAudio && !this.fadeTimer) {
      this.bgAudio.volume = this.computeBgVolume();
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
      audio.volume = 0;
      this.bgAudio = audio;
    }
    return this.bgAudio;
  }

  private computeBgVolume(): number {
    const roleFactor = this.role === 'student-ipad' ? 0.25 : 0.42;
    return Math.max(0, Math.min(1, this.volume * roleFactor));
  }

  private clearFadeTimer(): void {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }

  /**
   * Mở khóa Web Audio & mồi im lặng thẻ <audio> trên Safari iPad trong thao tác chạm ("Sẵn sàng", "Vào Vườn Táo")
   * KHÔNG phát nhạc nền sớm — chỉ mồi quyền phát để khi 3-2-1 bắt đầu nhạc sẽ lên từ từ mượt mà.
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

    // Mồi im lặng HTMLAudioElement trên iPad Safari (chỉ làm 1 lần khi chưa phát)
    if (!this.bgPrimed && !this.bgPlaybackAllowed) {
      const audio = this.getBgAudio();
      if (audio) {
        this.bgPrimed = true;
        audio.muted = true;
        audio.volume = 0;
        audio
          .play()
          .then(() => {
            if (!this.bgPlaybackAllowed) {
              audio.pause();
              audio.currentTime = 0;
            }
            audio.muted = false;
          })
          .catch(() => {
            audio.muted = false;
            this.bgPrimed = false;
          });
      }
    }
  }

  /**
   * Bắt đầu phát nhạc nền tăng âm lượng từ từ (fade-in) khi trò chơi đếm ngược 3-2-1 hoặc tiếp tục chơi.
   */
  fadeInBgMusic(durationMs = 3000, restartFromBeginning = false): void {
    this.bgPlaybackAllowed = true;
    if (!this.bgMusicEnabled) return;

    const audio = this.getBgAudio();
    if (!audio) return;

    // Tránh giật/khởi động lại 2 lần khi nút BẮT ĐẦU kích hoạt fade-in và server trả về status 'countdown' ngay sau đó (~50-200ms)
    if (
      restartFromBeginning &&
      this.fadeTimer !== null &&
      Date.now() - this.fadeStartedAt < 1000 &&
      !audio.paused
    ) {
      return;
    }

    const targetVol = this.computeBgVolume();
    this.clearFadeTimer();
    this.fadeStartedAt = Date.now();

    if (restartFromBeginning) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore if metadata not yet loaded
      }
    }

    const startVol = audio.paused || restartFromBeginning ? 0.005 : audio.volume;
    audio.muted = false;
    audio.volume = startVol;

    audio.play().catch(() => {
      // ignore if autoplay blocked before user gesture
    });

    const stepMs = 50;
    const totalSteps = Math.max(1, Math.round(durationMs / stepMs));
    let currentStep = 0;

    this.fadeTimer = setInterval(() => {
      currentStep++;
      const progress = Math.min(1, currentStep / totalSteps);
      // Đường cong tăng âm lượng mượt mà (ease-in-out nhẹ) để nhạc lên từ từ tự nhiên trong 3-2-1
      const eased = progress * progress * (3 - 2 * progress);
      const nextVol = startVol + (targetVol - startVol) * eased;
      audio.volume = Math.max(0, Math.min(1, nextVol));

      if (progress >= 1) {
        this.clearFadeTimer();
        audio.volume = targetVol;
      }
    }, stepMs);
  }

  /**
   * Dừng nhạc nền (dùng khi về phòng chờ, trạng thái staging, tạm dừng hoặc reset).
   */
  stopBgMusic(resetPosition = false): void {
    this.bgPlaybackAllowed = false;
    this.clearFadeTimer();
    if (!this.bgAudio) return;
    this.bgAudio.pause();
    if (resetPosition) {
      try {
        this.bgAudio.currentTime = 0;
      } catch {
        // ignore
      }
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
    if (this.bgAudio && !this.fadeTimer) {
      this.bgAudio.volume = this.computeBgVolume();
    }
  }

  getVolume(): number {
    return this.volume;
  }

  setBgMusicEnabled(enabled: boolean): void {
    this.bgMusicEnabled = enabled;
    if (!enabled) {
      this.clearFadeTimer();
      this.bgAudio?.pause();
    } else if (this.bgPlaybackAllowed) {
      // Chỉ phát ngay nếu đang trong lượt chơi (countdown / playing)
      this.fadeInBgMusic(800, false);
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

  playPickApple(): void {
    this.playNote(493.88, 0.07, 'sine', 0.16, 0);
    this.playNote(659.25, 0.09, 'triangle', 0.15, 0.03);
  }

  playHarvestCorrect(_letter?: LetterTarget): void {
    this.playNote(587.33, 0.11, 'triangle', 0.22, 0); // D5
    this.playNote(880, 0.18, 'sine', 0.25, 0.07); // A5
    this.playNote(1174.66, 0.22, 'sine', 0.2, 0.14); // D6
  }

  playHarvestWrong(_targetLetter?: LetterTarget): void {
    this.playNote(349.23, 0.13, 'sine', 0.16, 0);
    this.playNote(293.66, 0.18, 'sine', 0.16, 0.1);
  }

  playTeamCompleted(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playNote(n, 0.25, 'triangle', 0.24, idx * 0.09);
    });
  }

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

  playResetEffect(): void {
    this.playNote(659.25, 0.08, 'sine', 0.16, 0);
    this.playNote(523.25, 0.08, 'sine', 0.16, 0.06);
    this.playNote(783.99, 0.16, 'triangle', 0.2, 0.12);
  }

  playCountdownTick(isFinalGo = false): void {
    if (isFinalGo) {
      this.playNote(880, 0.28, 'triangle', 0.26, 0);
    } else {
      this.playNote(523.25, 0.14, 'sine', 0.2, 0);
    }
  }
}

export const soundService = new SoundService();
