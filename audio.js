class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.04 * white) / 1.04; // тёплый розовый шум
        last = data[i];
        data[i] *= 2.5;
      }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  playTone({ freq, endFreq = null, type = 'sine', dur = 0.2, vol = 0.2, filterFreq = 2000, delay = 0 }) {
    if (this.muted) return;
    this.init();
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playNoise({ dur = 0.25, vol = 0.25, filterFreq = 800, filterType = 'bandpass', delay = 0 }) {
    if (this.muted) return;
    this.init();
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    filter.Q.value = 1.5;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    src.start(t);
    src.stop(t + dur + 0.02);
  }

  // Реалистичная трель свистка с шариком внутри
  whistle() {
    if (this.muted) return;
    this.init();
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2450, t);
    osc.frequency.linearRampToValueAtTime(2650, t + 0.1);
    osc.frequency.linearRampToValueAtTime(2350, t + 0.45);

    lfo.frequency.value = 34; // трель шарика
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t); lfo.start(t);
    osc.stop(t + 0.46); lfo.stop(t + 0.46);
  }

  // Мягкий прыжок + хрюк с низким фильтром
  oinkJump() {
    this.playTone({ freq: 130, endFreq: 280, type: 'triangle', dur: 0.16, vol: 0.25, filterFreq: 700 });
    this.playTone({ freq: 175, endFreq: 135, type: 'sawtooth', dur: 0.12, vol: 0.12, filterFreq: 550, delay: 0.06 });
  }

  // Шуршание гравия при подкате
  slide() {
    this.playNoise({ dur: 0.28, vol: 0.35, filterFreq: 1100, filterType: 'bandpass' });
    this.playTone({ freq: 180, endFreq: 75, type: 'sine', dur: 0.2, vol: 0.18, filterFreq: 400 });
  }

  // Мягкий свист перестроения
  step() {
    this.playNoise({ dur: 0.09, vol: 0.18, filterFreq: 900, filterType: 'lowpass' });
  }

  // Приятный звон жёлудя
  coin() {
    this.playTone({ freq: 1046, type: 'sine', dur: 0.12, vol: 0.16, filterFreq: 4000 });
    this.playTone({ freq: 1568, type: 'sine', dur: 0.22, vol: 0.14, filterFreq: 4000, delay: 0.065 });
  }

  // Глубокий тифон поезда «Сапсан»
  sapsanHorn() {
    this.playTone({ freq: 185, endFreq: 182, type: 'sawtooth', dur: 0.65, vol: 0.18, filterFreq: 480 });
    this.playTone({ freq: 233, endFreq: 230, type: 'sawtooth', dur: 0.65, vol: 0.15, filterFreq: 550 });
    this.playTone({ freq: 370, endFreq: 366, type: 'triangle', dur: 0.65, vol: 0.1, filterFreq: 800 });
  }

  // Глухой стук колёсных пар по стыкам
  railClack() {
    this.playNoise({ dur: 0.06, vol: 0.14, filterFreq: 260, filterType: 'lowpass' });
    this.playNoise({ dur: 0.06, vol: 0.11, filterFreq: 220, filterType: 'lowpass', delay: 0.11 });
  }

  // Порыв ветра на крыше
  windWarn() {
    this.playNoise({ dur: 0.55, vol: 0.4, filterFreq: 650, filterType: 'bandpass' });
    this.playTone({ freq: 320, endFreq: 440, type: 'sine', dur: 0.25, vol: 0.09, filterFreq: 900 });
  }

  // Плотный удар при аварии
  crash() {
    this.playNoise({ dur: 0.4, vol: 0.5, filterFreq: 350, filterType: 'lowpass' });
    this.playTone({ freq: 110, endFreq: 32, type: 'sine', dur: 0.35, vol: 0.35, filterFreq: 250 });
  }

  // Разлёт деталей
  shatter() {
    this.crash();
    for (let i = 0; i < 5; i++) {
      this.playTone({ freq: 300 + i * 90, endFreq: 120, type: 'triangle', dur: 0.14, vol: 0.12, filterFreq: 1200, delay: i * 0.035 });
    }
  }
}

export const sfx = new SoundEngine();