/**
 * StudyNova AI - Procedural Web Audio Synthesizer & Web Speech Engine
 * 100% self-contained: No external audio dependencies!
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.ambientSource = null;
    this.ambientGain = null;
    this.activeAmbientType = null;
    this.volume = 0.5;
    this.isMuted = false;

    // Speech Recognition
    this.recognition = null;
    this.isListening = false;
    this.initSpeechRecognition();
  }

  getAudioContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  // Play subtle UI click
  playClick() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.04);
      
      gain.gain.setValueAtTime(0.08 * this.volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch (e) {
      console.warn("Audio click failed:", e);
    }
  }

  // Play celestial success chord / chime
  playSuccessChime() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);
        
        const startTime = ctx.currentTime + idx * 0.06;
        gain.gain.setValueAtTime(0.12 * this.volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.2);
        
        osc.connect(gain);
        gain.connect(ctx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + 1.25);
      });
    } catch (e) {
      console.warn("Success chime error:", e);
    }
  }

  // Tibetan Singing Bowl chime for Pomodoro completion
  playPomodoroBell() {
    if (this.isMuted) return;
    try {
      const ctx = this.getAudioContext();
      if (!ctx) return;
      
      // Fundamental + overtones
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
      console.warn("Pomodoro bell error:", e);
    }
  }

  // Procedural Ambient Background Sounds
  setAmbientVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ambientGain) {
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

  startAmbient(type) {
    this.stopAmbient();
    const ctx = this.getAudioContext();
    if (!ctx) return;

    this.activeAmbientType = type;
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.setValueAtTime(this.volume * 0.4, ctx.currentTime);
    this.ambientGain.connect(ctx.destination);

    if (type === 'rain') {
      this._generateRain(ctx);
    } else if (type === 'waves') {
      this._generateBinauralAlpha(ctx);
    } else if (type === 'lofi') {
      this._generateLoFiProgression(ctx);
    } else if (type === 'whitenoise') {
      this._generateWhiteNoise(ctx);
    }
  }

  // Procedural Rain Synthesizer
  _generateRain(ctx) {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Pink noise generation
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

    // Filter to simulate soft rainfall
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime);

    noise.connect(filter);
    filter.connect(this.ambientGain);
    noise.start();
    this.ambientSource = noise;
  }

  // Binaural Beat: 10Hz Alpha Focus (Left: 216Hz, Right: 226Hz)
  _generateBinauralAlpha(ctx) {
    const merger = ctx.createChannelMerger(2);

    const oscL = ctx.createOscillator();
    const oscR = ctx.createOscillator();
    oscL.type = 'sine';
    oscR.type = 'sine';

    oscL.frequency.setValueAtTime(216, ctx.currentTime); // Left
    oscR.frequency.setValueAtTime(226, ctx.currentTime); // Right (+10Hz Alpha)

    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);

    merger.connect(this.ambientGain);

    oscL.start();
    oscR.start();

    this.ambientSource = {
      stop: () => {
        oscL.stop();
        oscR.stop();
      },
      disconnect: () => {
        oscL.disconnect();
        oscR.disconnect();
        merger.disconnect();
      }
    };
  }

  // Procedural Lo-Fi Mellow Chord progression
  _generateLoFiProgression(ctx) {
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
        // subtle tape wow/flutter vibrato
        osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 1.5, ctx.currentTime);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(650, ctx.currentTime);

        gain.gain.setValueAtTime(0.06 * this.volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.8);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ambientGain);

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

  _generateWhiteNoise(ctx) {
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
    filter.connect(this.ambientGain);
    noise.start();
    this.ambientSource = noise;
  }

  // -------------------------------------------------------------
  // Web Speech API: Voice-based AI Tutor & Speech-to-Text
  // -------------------------------------------------------------

  initSpeechRecognition() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false;
      this.recognition.interimResults = true;
      this.recognition.lang = 'en-US';
    } else {
      console.info("SpeechRecognition is not natively supported in this browser engine.");
    }
  }

  startListening(onResult, onStatusChange, lang = 'en-US') {
    if (!this.recognition) {
      if (onStatusChange) onStatusChange('unsupported', 'Speech recognition is not supported in this browser.');
      return false;
    }

    try {
      this.recognition.lang = lang;
      this.isListening = true;
      if (onStatusChange) onStatusChange('listening');

      this.recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (onResult) onResult(transcript, event.results[0].isFinal);
      };

      this.recognition.onerror = (err) => {
        this.isListening = false;
        if (onStatusChange) onStatusChange('error', err.error);
      };

      this.recognition.onend = () => {
        this.isListening = false;
        if (onStatusChange) onStatusChange('idle');
      };

      this.recognition.start();
      return true;
    } catch (e) {
      this.isListening = false;
      if (onStatusChange) onStatusChange('error', e.message);
      return false;
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }

  // Text-to-Speech synthesis with Hindi & English voice adaptation
  speak(text, lang = 'en-US', onStart = null, onEnd = null) {
    if (!('speechSynthesis' in window)) {
      console.warn("Speech synthesis not supported");
      return;
    }

    window.speechSynthesis.cancel(); // Stop any currently playing audio

    // Clean text: strip markdown symbols and LaTeX backslashes for natural reading
    const cleanText = text
      .replace(/\$\$[\s\S]*?\$\$/g, ' mathematical equation ')
      .replace(/\$([^\$]+)\$/g, ' equation $1 ')
      .replace(/[#*`_~]/g, '')
      .replace(/\\(frac|int|partial|alpha|beta|theta|hbar)/g, ' $1 ')
      .slice(0, 450); // limit sample to prevent runaway speech

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    utterance.rate = 1.0;
    utterance.pitch = 1.05;

    // Pick appropriate voice
    const voices = window.speechSynthesis.getVoices();
    if (lang === 'hi-IN' || lang.startsWith('hi')) {
      const hindiVoice = voices.find(v => v.lang.includes('hi') || v.name.toLowerCase().includes('hindi') || v.name.toLowerCase().includes('india'));
      if (hindiVoice) utterance.voice = hindiVoice;
    } else {
      const englishVoice = voices.find(v => (v.lang === 'en-US' || v.lang === 'en-GB' || v.lang.includes('en')) && (v.name.includes('Natural') || v.name.includes('Google') || v.name.includes('Samantha')));
      if (englishVoice) utterance.voice = englishVoice;
    }

    if (onStart) utterance.onstart = onStart;
    if (onEnd) utterance.onend = onEnd;

    window.speechSynthesis.speak(utterance);
  }

  stopSpeaking() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }
}

// Global sound engine instance
window.soundEngine = new SoundEngine();
