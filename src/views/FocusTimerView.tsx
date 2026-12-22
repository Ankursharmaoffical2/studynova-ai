import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { db } from '../lib/db';
import { Subject } from '../types';
import { PageHeader } from '../components/PageHeader';
import { 
  Timer, 
  Play, 
  Pause, 
  RotateCcw, 
  CheckCircle2, 
  Volume2, 
  VolumeX, 
  Maximize2, 
  Minimize2,
  BookOpen,
  Coffee,
  Sparkles,
  Award
} from 'lucide-react';

export const FocusTimerView: React.FC = () => {
  const { user, profile, updateProfile } = useAuth();
  const userId = user?.id || '';

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('Computer Science');
  
  // Timer modes
  const [mode, setMode] = useState<'focus' | 'shortBreak' | 'longBreak'>('focus');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  // Ambient Sound generator (Web Audio API)
  const [ambientActive, setAmbientActive] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  // Success banner
  const [sessionCompleted, setSessionCompleted] = useState(false);

  useEffect(() => {
    loadSubjects();
  }, [userId]);

  const loadSubjects = async () => {
    const list = await db.getSubjects(userId);
    if (list.length > 0) {
      setSubjects(list);
      setSelectedSubject(list[0].name);
    }
  };

  // Timer Tick
  useEffect(() => {
    let interval: any = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => t - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      handleTimerFinished();
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Procedural Web Audio Bell
  const playProceduralBell = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime); // 528Hz Solfeggio frequency
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.5);
    } catch (e) {
      console.warn('Audio context unavailable:', e);
    }
  };

  // Ambient Noise Generator (Brownian / Deep Study Noise)
  const toggleAmbientSound = () => {
    if (ambientActive) {
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
      setAmbientActive(false);
    } else {
      try {
        const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = ctx;
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + (0.02 * white)) / 1.02; // Brown noise approximation
          lastOut = data[i];
          data[i] *= 3.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        noise.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
        noiseNodeRef.current = noise;
        setAmbientActive(true);
      } catch (e) {
        console.warn('AudioContext failed:', e);
      }
    }
  };

  const handleTimerFinished = async () => {
    playProceduralBell();
    setSessionCompleted(true);
    if (mode === 'focus') {
      const actualMinutes = durationMinutes;
      await db.logStudySession(userId, actualMinutes, selectedSubject, 'pomodoro', 'Completed focus interval');
      
      // Award XP
      if (profile && updateProfile) {
        await updateProfile({
          xp: (profile.xp || 0) + (actualMinutes * 4)
        });
      }
    }
  };

  const switchMode = (newMode: 'focus' | 'shortBreak' | 'longBreak', minutes: number) => {
    setIsActive(false);
    setMode(newMode);
    setDurationMinutes(minutes);
    setTimeLeft(minutes * 60);
    setSessionCompleted(false);
  };

  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(durationMinutes * 60);
    setSessionCompleted(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = ((durationMinutes * 60 - timeLeft) / (durationMinutes * 60)) * 100;

  return (
    <div className={`space-y-6 animate-fadeIn pb-12 ${isFullscreen ? 'fixed inset-0 z-50 bg-white/60 dark:bg-[#070B1A]/85 p-8 overflow-y-auto' : ''}`}>
      {/* Unified Studio Header */}
      <PageHeader
        eyebrow="Productivity & Deep Work"
        title="Focus Pomodoro"
        highlight="Timer"
        subtitle="Stay locked in with timed deep-focus intervals, procedural alpha waves, and automatic study logging."
        icon={Timer}
        accentClass="from-[#22C55E] to-[#7C5CFC]"
        actions={
          <>
            <button
              onClick={toggleAmbientSound}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                ambientActive
                  ? 'bg-[#22C55E]/15 border-[#22C55E] text-[#22C55E]'
                  : 'bg-white/80 dark:bg-white/[0.04] border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] dark:text-[#8D98B2] hover:border-[#7C5CFC]'
              }`}
            >
              {ambientActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              <span>{ambientActive ? 'Alpha Noise On' : 'Alpha Waves'}</span>
            </button>
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="p-2 rounded-xl bg-white/80 dark:bg-white/[0.04] border border-[#7C5CFC]/15 dark:border-white/[0.08] text-[#64748B] dark:text-[#8D98B2] hover:border-[#7C5CFC]"
              title={isFullscreen ? 'Exit Fullscreen' : 'Zen Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </>
        }
      />

      {/* Main Timer Display Card */}
      <div className="nova-card p-8 sm:p-12 text-center space-y-8 max-w-2xl mx-auto border border-[#7C5CFC]/20 shadow-lg">
        {/* Mode Selector */}
        <div className="inline-flex p-1 rounded-2xl bg-[#F3F0FF] dark:bg-[#0D1328]/70 border border-[#7C5CFC]/15 dark:border-white/[0.08]">
          <button
            onClick={() => switchMode('focus', 25)}
            className={`px-4 sm:px-6 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'focus'
                ? 'bg-[#7C5CFC] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Deep Focus (25m)
          </button>
          <button
            onClick={() => switchMode('shortBreak', 5)}
            className={`px-4 sm:px-6 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'shortBreak'
                ? 'bg-[#7C5CFC] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Short Break (5m)
          </button>
          <button
            onClick={() => switchMode('longBreak', 15)}
            className={`px-4 sm:px-6 py-2 rounded-xl text-xs font-bold transition-all ${
              mode === 'longBreak'
                ? 'bg-[#7C5CFC] text-white shadow-sm'
                : 'text-[#64748B] hover:text-[#111827] dark:hover:text-white'
            }`}
          >
            Long Break (15m)
          </button>
        </div>

        {/* Circular Progress & Clock */}
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            {/* Background Ring */}
            <circle
              cx="50"
              cy="50"
              r="44"
              className="text-[#E4E7F0] dark:text-[#1F2940]"
              strokeWidth="6"
              stroke="currentColor"
              fill="transparent"
            />
            {/* Progress Ring */}
            <circle
              cx="50"
              cy="50"
              r="44"
              className="text-[#7C5CFC] transition-all duration-1000 ease-linear"
              strokeWidth="6"
              strokeDasharray={276.46}
              strokeDashoffset={276.46 - (276.46 * progress) / 100}
              strokeLinecap="round"
              stroke="currentColor"
              fill="transparent"
            />
          </svg>

          {/* Time digits */}
          <div className="absolute inset-0 flex flex-col items-center justify-center space-y-1">
            <span className="text-5xl sm:text-6xl font-black font-mono tracking-tight text-[#111827] dark:text-[#F3F5FA]">
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs uppercase font-bold tracking-widest text-[#64748B]">
              {mode === 'focus' ? 'Studying' : 'Resting'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4">
          <button
            onClick={() => {
              setIsActive(!isActive);
              if (!isActive) playProceduralBell();
            }}
            className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#7C5CFC] to-[#8B7CF6] text-white flex items-center justify-center shadow-lg shadow-[#7C5CFC]/30 hover:scale-105 active:scale-95 transition-all"
          >
            {isActive ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
          </button>

          <button
            onClick={resetTimer}
            className="p-3.5 rounded-2xl bg-[#F3F0FF] dark:bg-[#0D1328]/70 text-[#64748B] hover:text-[#111827] dark:hover:text-white border border-[#7C5CFC]/15 dark:border-white/[0.08] transition-colors"
            title="Reset interval"
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        </div>

        {/* Subject Association */}
        {mode === 'focus' && (
          <div className="pt-4 border-t border-[#7C5CFC]/15 dark:border-white/[0.08] flex flex-col sm:flex-row items-center justify-center gap-3">
            <span className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#7C5CFC]" />
              Tag Focus Session:
            </span>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="nova-input text-xs py-1.5 w-auto"
            >
              {subjects.length > 0 ? (
                subjects.map(s => <option key={s.id} value={s.name}>{s.name}</option>)
              ) : (
                <>
                  <option value="Computer Science">Computer Science</option>
                  <option value="Engineering Mathematics">Engineering Mathematics</option>
                  <option value="General Revision">General Revision</option>
                </>
              )}
            </select>
          </div>
        )}

        {/* Completed notification */}
        {sessionCompleted && (
          <div className="p-4 rounded-2xl bg-[#22C55E]/10 border border-[#22C55E]/30 text-[#22C55E] text-xs font-bold flex items-center justify-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4" />
            <span>Well done! Session logged to Study History (+{durationMinutes * 4} XP).</span>
          </div>
        )}
      </div>

      {/* Preset Duration Buttons */}
      <div className="max-w-2xl mx-auto grid grid-cols-4 gap-3 text-center">
        {[15, 25, 45, 60].map(mins => (
          <button
            key={mins}
            onClick={() => {
              setIsActive(false);
              setDurationMinutes(mins);
              setTimeLeft(mins * 60);
            }}
            className={`p-3 rounded-xl border text-xs font-bold transition-all ${
              durationMinutes === mins && mode === 'focus'
                ? 'border-[#7C5CFC] bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]'
                : 'border-[#7C5CFC]/15 dark:border-white/[0.08] hover:border-[#7C5CFC]/40 text-[#64748B]'
            }`}
          >
            {mins} Minutes
          </button>
        ))}
      </div>
    </div>
  );
};
export default FocusTimerView;
