// Web Audio API Synthesizers & Web Speech API Engine (Zero external audio files required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  private ambientSource: any = null;
  private ambientGain: GainNode | null = null;
  private ambientInterval: any = null;
  private volume: number = 0.5;
  public activeAmbientType: string | null = null;
  private recognition: any = null;
  public isListening: boolean = false;

  constructor() {
    this.initSpeechRecognition();
  }

  private getAudioContext(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  playClick() {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.035);
    } catch (e) {
      console.warn('Audio click error:', e);
    }
  }

  playSuccessChime() {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const startTime = ctx.currentTime + idx * 0.06;
        osc.frequency.setValueAtTime(freq, startTime);
        gain.gain.setValueAtTime(0.12 * this.volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + 1.25);
      });
    } catch (e) {
      console.warn('Success chime error:', e);
    }
  }

  playPomodoroBell() {
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const partials = [
        { freq: 216, gain: 0.35, decay: 4.5 },
        { freq: 594, gain: 0.22, decay: 3.8 },
        { freq: 940, gain: 0.12, decay: 2.8 },
        { freq: 1420, gain: 0.06, decay: 1.8 }
      ];
      partials.forEach(p => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
        gain.gain.setValueAtTime(p.gain * this.volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + p.decay);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + p.decay + 0.1);
      });
    } catch (e) {
      console.warn('Pomodoro bell error:', e);
    }
  }

  setAmbientVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setValueAtTime(this.volume * 0.4, this.ctx.currentTime);
    }
  }

  stopAmbient() {
    if (this.ambientSource) {
      try {
        if (this.ambientSource.stop) this.ambientSource.stop();
        if (this.ambientSource.disconnect) this.ambientSource.disconnect();
      } catch (e) {}
      this.ambientSource = null;
    }
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    this.activeAmbientType = null;
  }

  startAmbient(type: string) {
    this.stopAmbient();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    this.activeAmbientType = type;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.volume * 0.4, ctx.currentTime);
    this.ambientGain.connect(ctx.destination);

    if (type === 'rain') {
      this.generateRain(ctx);
    } else if (type === 'waves') {
      this.generateBinauralAlpha(ctx);
    } else if (type === 'lofi') {
      this.generateLoFiProgression(ctx);
    } else if (type === 'whitenoise') {
      this.generateWhiteNoise(ctx);
    }
  }

  private generateRain(ctx: AudioContext) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime);

    noise.connect(filter);
    if (this.ambientGain) filter.connect(this.ambientGain);
    noise.start();
    this.ambientSource = noise;
  }

  private generateBinauralAlpha(ctx: AudioContext) {
    const merger = ctx.createChannelMerger(2);
    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';
    oscL.frequency.setValueAtTime(216, ctx.currentTime);
    oscR.frequency.setValueAtTime(226, ctx.currentTime); // 10Hz Alpha difference
    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);
    if (this.ambientGain) merger.connect(this.ambientGain);
    oscL.start();
    oscR.start();
    this.ambientSource = {
      stop: () => { oscL.stop(); oscR.stop(); },
      disconnect: () => { oscL.disconnect(); oscR.disconnect(); merger.disconnect(); }
    };
  }

  private generateLoFiProgression(ctx: AudioContext) {
    const chords = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7
      [220.00, 261.63, 329.63, 392.00], // Am7
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [196.00, 246.94, 293.66, 349.23]  // G7
    ];
    let chordIdx = 0;

    const playChord = () => {
      if (this.activeAmbientType !== 'lofi') return;
      const current = chords[chordIdx];
      chordIdx = (chordIdx + 1) % chords.length;

      current.forEach(freq => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 1.5, ctx.currentTime);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, ctx.currentTime);
        gain.gain.setValueAtTime(0.06 * this.volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.8);
        osc.connect(filter);
        filter.connect(gain);
        if (this.ambientGain) gain.connect(this.ambientGain);
        osc.start();
        osc.stop(ctx.currentTime + 3.9);
      });
    };

    playChord();
    this.ambientInterval = setInterval(playChord, 4000);
    this.ambientSource = {
      stop: () => clearInterval(this.ambientInterval),
      disconnect: () => {}
    };
  }

  private generateWhiteNoise(ctx: AudioContext) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.08;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.Q.setValueAtTime(0.6, ctx.currentTime);
    noise.connect(filter);
    if (this.ambientGain) filter.connect(this.ambientGain);
    noise.start();
    this.ambientSource = noise;
  }

  // Web Speech API: Text-to-Speech
  speak(text: string, language: string = 'en') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const clean = text
      .replace(/\$\$[\s\S]*?\$\$/g, ' mathematical expression ')
      .replace(/\$([^\$]+)\$/g, ' $1 ')
      .replace(/[#*`_~]/g, '')
      .slice(0, 400);

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    if (language === 'hi') {
      const hiVoice = voices.find(v => v.lang.includes('hi') || v.name.toLowerCase().includes('hindi'));
      if (hiVoice) utterance.voice = hiVoice;
    } else {
      const enVoice = voices.find(v => (v.lang === 'en-US' || v.lang.includes('en')) && (v.name.includes('Natural') || v.name.includes('Google')));
      if (enVoice) utterance.voice = enVoice;
    }

    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  // Web Speech API: Speech Recognition
  private initSpeechRecognition() {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
    }
  }

  startListening(onResult: (text: string, isFinal: boolean) => void, onStatusChange?: (status: string) => void, lang: string = 'en-US'): boolean {
    if (!this.recognition) {
      if (onStatusChange) onStatusChange('unsupported');
      return false;
    }

    try {
      this.recognition.lang = lang;
      this.isListening = true;
      if (onStatusChange) onStatusChange('listening');

      this.recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        onResult(transcript, event.results[0].isFinal);
      };

      this.recognition.onerror = () => {
        this.isListening = false;
        if (onStatusChange) onStatusChange('error');
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (onStatusChange) onStatusChange('idle');
      };

      this.recognition.start();
      return true;
    } catch {
      this.isListening = false;
      return false;
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }
}

export const soundEngine = new SoundEngine();
