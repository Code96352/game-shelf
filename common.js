// どのゲームでも使う共通の道具
const $ = id => document.getElementById(id);

// 記録の保存と読み込み
const Store = {
  load(key) { try { return Number(localStorage.getItem(key)) || 0; } catch (e) { return 0; } },
  save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
};

// 無音の音声データ（1秒）を作る
function silentWav() {
  const size = 8000;
  const bytes = new Uint8Array(44 + size).fill(128, 44);
  const view = new DataView(bytes.buffer);
  const text = (at, s) => [...s].forEach((c, i) => bytes[at + i] = c.charCodeAt(0));
  text(0, 'RIFF'); view.setUint32(4, 36 + size, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true); view.setUint32(28, 8000, true);
  view.setUint16(32, 1, true); view.setUint16(34, 8, true);
  text(36, 'data'); view.setUint32(40, size, true);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes));
}

// 音（音声ファイルを使わず、ブラウザで作る）
class Sound {
  constructor() {
    this.context = null;
    this.mute = false;
    // 無音を流し続けると、古いiPhoneでもマナーモード中に鳴りやすくなる
    this.silent = new Audio(silentWav());
    this.silent.loop = true;
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.silent.pause(); });
    ['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => addEventListener(n, () => this.wake()));
  }
  // ブラウザは、画面を操作したあとでないと音を出せない
  wake() {
    if (this.mute) this.silent.pause();
    else if (this.silent.paused) this.silent.play().catch(() => {});
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (navigator.audioSession) navigator.audioSession.type = 'playback'; // iPhoneのマナーモード対策
    this.context = this.context || new AudioContextClass();
    if (this.context.state !== 'running') this.context.resume();
  }
  tone(from, to, length, type = 'square', delay = 0, volume = 0.07) {
    if (!this.context || this.mute) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const t = this.context.currentTime + delay;
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(this.context.destination);
    osc.start(t);
    osc.stop(t + length);
  }
  jump() { this.tone(280, 620, 0.15); }
  fire() { this.tone(900, 180, 0.18, 'sawtooth', 0, 0.05); }
  kill() { this.tone(220, 880, 0.1); this.tone(880, 1320, 0.12, 'square', 0.1); }
  clear() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.25, 'square', i * 0.15)); }
  over() { [392, 294, 196].forEach((f, i) => this.tone(f, f * 0.8, 0.3, 'sawtooth', i * 0.22)); }
}
