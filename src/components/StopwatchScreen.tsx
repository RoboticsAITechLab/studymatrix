import React, { useState, useEffect, useRef } from 'react';
import { Subject } from '../types';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { Play, Pause, RotateCcw, Timer, CheckCircle, Flame, Plus, X, AudioLines, Music, Wind, VolumeX } from 'lucide-react';

interface StopwatchScreenProps {
  subjects: Subject[];
  onRefresh: () => void;
}

// Web Audio Ambient Synthesizer
class AmbientAudioSynth {
  private ctx: AudioContext | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lofiInterval: NodeJS.Timeout | null = null;
  private gainNode: GainNode | null = null;
  public isDndActive: boolean = false;

  public start(type: 'rain' | 'noise' | 'lofi') {
    this.stop();
    if (this.isDndActive) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      const ctx = this.ctx;

      this.gainNode = ctx.createGain();
      this.gainNode.gain.setValueAtTime(0.06, ctx.currentTime);
      this.gainNode.connect(ctx.destination);

      if (type === 'noise' || type === 'rain') {
        // Generate noise buffer
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        this.sourceNode = ctx.createBufferSource();
        this.sourceNode.buffer = noiseBuffer;
        this.sourceNode.loop = true;

        if (type === 'rain') {
          // Lowpass filter for muffled rain sound
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(450, ctx.currentTime);
          
          this.sourceNode.connect(filter);
          filter.connect(this.gainNode);
        } else {
          this.sourceNode.connect(this.gainNode);
        }

        this.sourceNode.start();
      } else if (type === 'lofi') {
        // Play slow relaxing synthesized minor chord progression
        const chords = [
          [261.63, 311.13, 392.00, 466.16], // Cmin7 (C4, Eb4, G4, Bb4)
          [349.23, 415.30, 523.25, 622.25], // Fmin7 (F4, Ab4, C5, Eb5)
          [293.66, 349.23, 440.00, 523.25], // Dmin7 (D4, F4, A4, C5)
          [329.63, 392.00, 493.88, 587.33]  // Emin7 (E4, G4, B4, D5)
        ];
        let chordIndex = 0;

        const playChord = () => {
          if (!this.ctx || this.ctx.state === 'closed') return;
          const now = this.ctx.currentTime;
          const currentChord = chords[chordIndex];
          chordIndex = (chordIndex + 1) % chords.length;

          // Play 4 notes simultaneously
          currentChord.forEach(freq => {
            if (!this.ctx || !this.gainNode) return;
            const osc = this.ctx.createOscillator();
            const oscGain = this.ctx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);

            // Envelope: slow rise, long sustain, fade out
            oscGain.gain.setValueAtTime(0, now);
            oscGain.gain.linearRampToValueAtTime(0.03, now + 1.5);
            oscGain.gain.setValueAtTime(0.03, now + 3.5);
            oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 5.5);

            osc.connect(oscGain);
            oscGain.connect(this.gainNode);

            osc.start(now);
            osc.stop(now + 6);
          });
        };

        playChord();
        this.lofiInterval = setInterval(playChord, 6000);
      }
    } catch (e) {
      console.error('Failed to play ambient synthesis:', e);
    }
  }

  public stop() {
    if (this.lofiInterval) {
      clearInterval(this.lofiInterval);
      this.lofiInterval = null;
    }
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch (e) {}
      this.sourceNode = null;
    }
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch (e) {}
      this.ctx = null;
    }
    this.gainNode = null;
  }
}

const ambientSynth = new AmbientAudioSynth();

export const StopwatchScreen: React.FC<StopwatchScreenProps> = ({ subjects, onRefresh }) => {
  const [screenMode, setScreenMode] = useState<'stopwatch' | 'pomodoro'>('stopwatch');

  // --- Common Timer States ---
  const [time, setTime] = useState(0); // in ms
  const [isRunning, setIsRunning] = useState(false);
  const [laps, setLaps] = useState<number[]>([]);
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [sessionNotes, setSessionNotes] = useState('');

  // --- Pomodoro specific states ---
  const [pomoFocusTime, setPomoFocusTime] = useState(25); // minutes
  const [pomoBreakTime, setPomoBreakTime] = useState(5); // minutes
  const [isPomoFocusPhase, setIsPomoFocusPhase] = useState(true);
  const [pomoDurationMs, setPomoDurationMs] = useState(25 * 60 * 1000);

  // --- Ambient Sound States ---
  const [ambientSound, setAmbientSound] = useState<'none' | 'rain' | 'noise' | 'lofi'>('none');

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // Sync DND state to Ambient Sound Engine
  useEffect(() => {
    ambientSynth.isDndActive = notificationService.isDndActive;
    if (notificationService.isDndActive) {
      ambientSynth.stop();
      setAmbientSound('none');
    }
  }, [notificationService.isDndActive]);

  // Main Timer loop
  useEffect(() => {
    if (isRunning) {
      if (screenMode === 'stopwatch') {
        startTimeRef.current = Date.now() - time;
        timerRef.current = setInterval(() => {
          setTime(Date.now() - startTimeRef.current);
        }, 10);
      } else {
        // Pomodoro Countdown
        startTimeRef.current = Date.now() + time; // target end timestamp
        timerRef.current = setInterval(() => {
          const remaining = startTimeRef.current - Date.now();
          if (remaining <= 0) {
            // Pomodoro Finished!
            clearInterval(timerRef.current!);
            setIsRunning(false);
            setTime(0);
            handlePomodoroFinished();
          } else {
            setTime(remaining);
          }
        }, 100);
      }
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, screenMode]);

  // Manage Ambient Audio Loop
  useEffect(() => {
    if (isRunning && ambientSound !== 'none') {
      ambientSynth.start(ambientSound);
    } else {
      ambientSynth.stop();
    }
    return () => ambientSynth.stop();
  }, [isRunning, ambientSound]);

  const handlePomodoroFinished = () => {
    notificationService.triggerHapticFeedback([200, 100, 200, 100, 300]);
    notificationService.playRingtoneSound('chime');

    const minutesCompleted = isPomoFocusPhase ? pomoFocusTime : pomoBreakTime;
    
    // Reward XP: 250 XP for Focus completion, 50 XP for Break
    const xpReward = isPomoFocusPhase ? 250 : 50;
    const res = storageService.rewardXP(xpReward);

    storageService.addLog({
      slotId: isPomoFocusPhase ? 'pomodoro-focus' : 'pomodoro-break',
      status: 'completed',
      durationMinutes: minutesCompleted,
      notes: isPomoFocusPhase ? 'Completed Pomodoro Focus Session!' : 'Finished Pomodoro Break block'
    });

    if (res.levelUp) {
      setTimeout(() => {
        alert(`🎉 LEVEL UP! You reached Level ${res.stats.level} by completing Pomodoro!`);
      }, 300);
    } else {
      setTimeout(() => {
        alert(isPomoFocusPhase ? `💪 Pomodoro Session Complete! Earned ${xpReward} XP.` : 'Break finished! Time to focus.');
      }, 300);
    }

    // Toggle Phase
    const nextPhaseIsFocus = !isPomoFocusPhase;
    setIsPomoFocusPhase(nextPhaseIsFocus);
    const nextDuration = (nextPhaseIsFocus ? pomoFocusTime : pomoBreakTime) * 60 * 1000;
    setPomoDurationMs(nextDuration);
    setTime(nextDuration);
    onRefresh();
  };

  const handleStartPause = () => {
    setIsRunning(!isRunning);
    notificationService.triggerHapticFeedback([40]);
  };

  const handleReset = () => {
    setIsRunning(false);
    if (screenMode === 'stopwatch') {
      setTime(0);
      setLaps([]);
    } else {
      const resetTime = (isPomoFocusPhase ? pomoFocusTime : pomoBreakTime) * 60 * 1000;
      setTime(resetTime);
    }
    notificationService.triggerHapticFeedback([100]);
  };

  const handleLap = () => {
    if (isRunning && screenMode === 'stopwatch') {
      setLaps([time, ...laps]);
      notificationService.triggerHapticFeedback([30]);
    }
  };

  const changeMode = (mode: 'stopwatch' | 'pomodoro') => {
    setIsRunning(false);
    setScreenMode(mode);
    setAmbientSound('none');
    ambientSynth.stop();
    if (mode === 'stopwatch') {
      setTime(0);
    } else {
      const pTime = (isPomoFocusPhase ? pomoFocusTime : pomoBreakTime) * 60 * 1000;
      setTime(pTime);
      setPomoDurationMs(pTime);
    }
  };

  const updatePomodoroSettings = (focus: number, breakM: number) => {
    setPomoFocusTime(focus);
    setPomoBreakTime(breakM);
    const newDuration = (isPomoFocusPhase ? focus : breakM) * 60 * 1000;
    setPomoDurationMs(newDuration);
    if (!isRunning) {
      setTime(newDuration);
    }
  };

  const openSaveModal = () => {
    setIsRunning(false);
    setSelectedSubjectId(subjects[0]?.id || '');
    setSessionNotes('');
    setIsSaveModalOpen(true);
    notificationService.triggerHapticFeedback([60]);
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (time < 1000) return;

    const durationMinutes = Math.max(1, Math.round(time / 60000));
    
    // Reward XP based on elapsed time: 10 XP per minute
    const xpReward = Math.max(10, durationMinutes * 10);
    const res = storageService.rewardXP(xpReward);

    storageService.addLog({
      slotId: 'custom-focus-session',
      status: 'completed',
      durationMinutes,
      notes: `Focus stopwatch: ${sessionNotes.trim() || 'Studied subject course block'}`
    });

    setIsSaveModalOpen(false);
    setTime(0);
    setLaps([]);
    onRefresh();

    if (res.levelUp) {
      setTimeout(() => {
        alert(`🎉 LEVEL UP! You reached Level ${res.stats.level}! Keep up the great work!`);
      }, 100);
    }
  };

  // Clock formatters
  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSecs / 60);
    const seconds = totalSecs % 60;
    const centiseconds = Math.floor((ms % 1000) / 10);

    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
  };

  const formatPomoTime = (ms: number) => {
    const totalSecs = Math.ceil(ms / 1000);
    const minutes = Math.floor(totalSecs / 60);
    const seconds = totalSecs % 60;
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(minutes)}:${pad(seconds)}`;
  };

  // SVG circular calculations
  const progressPct = screenMode === 'pomodoro' ? Math.max(0, Math.min(100, (time / pomoDurationMs) * 100)) : 100;
  const strokeCircumference = 2 * Math.PI * 45; // ~282.74
  const strokeOffset = strokeCircumference - (strokeCircumference * progressPct) / 100;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-4 pb-24 overflow-y-auto">
      {/* Header & Sub-Toggle */}
      <div className="flex justify-between items-center mb-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Timer className="w-6 h-6 text-indigo-500" />
            <span>Focus Center</span>
          </h2>
        </div>

        {/* Stopwatch vs Pomodoro Toggle */}
        <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl">
          <button
            onClick={() => changeMode('stopwatch')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
              screenMode === 'stopwatch'
                ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-indigo-350 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Stopwatch
          </button>
          <button
            onClick={() => changeMode('pomodoro')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
              screenMode === 'pomodoro'
                ? 'bg-white dark:bg-slate-700 text-indigo-650 dark:text-indigo-350 shadow-sm'
                : 'text-slate-500'
            }`}
          >
            Pomodoro
          </button>
        </div>
      </div>

      {screenMode === 'stopwatch' ? (
        /* --- STOPWATCH SCREEN --- */
        <>
          <div className="bg-white dark:bg-slate-800/90 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-700/60 shadow-sm flex flex-col items-center justify-center my-2 relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="text-4xl md:text-5xl font-mono font-bold tracking-tight text-indigo-600 dark:text-indigo-400 relative z-10 py-4">
              {formatTime(time)}
            </div>
            <div className="flex gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400 mt-2 z-10">
              <div className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                <span>{Math.round(time / 60000)} min focus</span>
              </div>
              <span>•</span>
              <div>{laps.length} Laps</div>
            </div>
          </div>

          <div className="flex justify-center items-center gap-4 my-3">
            <button
              onClick={handleReset}
              className="w-11 h-11 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:scale-95 transition-transform"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
            <button
              onClick={handleStartPause}
              className={`w-15 h-15 rounded-full flex items-center justify-center text-white shadow-lg active:scale-95 transition-transform ${
                isRunning ? 'bg-amber-500' : 'bg-indigo-650'
              }`}
            >
              {isRunning ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 pl-0.5" />}
            </button>
            <button
              onClick={handleLap}
              disabled={!isRunning}
              className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                isRunning ? 'bg-slate-200 dark:bg-slate-800 text-slate-600' : 'bg-slate-100 dark:bg-slate-900 text-slate-300 dark:text-slate-700'
              }`}
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {time > 1000 && (
            <button
              onClick={openSaveModal}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-650 text-white font-bold text-xs flex items-center justify-center gap-2 mb-3"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Save Focus Session (Earn XP)</span>
            </button>
          )}

          {laps.length > 0 && (
            <div className="flex-1 min-h-[140px] bg-white dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/50 rounded-2xl p-4 overflow-y-auto space-y-1.5">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Laps</span>
              {laps.map((lapTime, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center text-xs py-1 border-b border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-350 font-mono"
                >
                  <span>Lap {laps.length - i}</span>
                  <span>{formatTime(lapTime)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* --- POMODORO TIMER SCREEN --- */
        <>
          <div className="bg-white dark:bg-slate-850 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-750 shadow-sm flex flex-col items-center justify-center my-1.5 relative overflow-hidden">
            {/* SVG Circular Progress Ring */}
            <div className="relative w-44 h-44 flex items-center justify-center z-10">
              <svg className="w-full h-full transform -rotate-90">
                {/* Background Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="45"
                  className="stroke-slate-200 dark:stroke-slate-750 fill-none"
                  strokeWidth="8"
                />
                {/* Active Ring */}
                <circle
                  cx="88"
                  cy="88"
                  r="45"
                  className={`${isPomoFocusPhase ? 'stroke-indigo-500' : 'stroke-emerald-500'} fill-none transition-all duration-300`}
                  strokeWidth="8"
                  strokeDasharray={strokeCircumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                />
              </svg>
              {/* Timing Numbers overlay */}
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-3xl font-mono font-extrabold text-slate-850 dark:text-white">
                  {formatPomoTime(time)}
                </span>
                <span className={`text-[9px] font-bold uppercase tracking-wider ${isPomoFocusPhase ? 'text-indigo-500' : 'text-emerald-500'}`}>
                  {isPomoFocusPhase ? 'Focusing' : 'Taking Break'}
                </span>
              </div>
            </div>
          </div>

          {/* Quick presets */}
          <div className="flex justify-center gap-1.5 mb-3">
            <button
              onClick={() => updatePomodoroSettings(25, 5)}
              className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-650 dark:text-slate-350 text-[10px] font-semibold"
            >
              25m / 5m Presets
            </button>
            <button
              onClick={() => updatePomodoroSettings(50, 10)}
              className="px-2.5 py-1 rounded bg-slate-200 dark:bg-slate-800 text-slate-650 dark:text-slate-350 text-[10px] font-semibold"
            >
              50m / 10m Presets
            </button>
          </div>

          {/* Control bar */}
          <div className="flex justify-center items-center gap-4 my-2">
            <button
              onClick={handleReset}
              className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={handleStartPause}
              className={`w-14 h-14 rounded-full flex items-center justify-center text-white shadow-lg active:scale-95 ${
                isRunning ? 'bg-amber-500' : isPomoFocusPhase ? 'bg-indigo-650' : 'bg-emerald-600'
              }`}
            >
              {isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 pl-0.5" />}
            </button>
          </div>

          {/* Ambient Sound Selector Widget */}
          <div className="p-3 bg-white dark:bg-slate-850 rounded-2xl border border-slate-200/80 dark:border-slate-750/60 mt-2 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-[10px] text-slate-500 dark:text-slate-400">
              <AudioLines className="w-3.5 h-3.5 text-indigo-500" />
              <span>Synthesized Ambient Audio Loop</span>
            </div>
            
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setAmbientSound('none')}
                className={`py-1.5 rounded-lg text-[9px] font-bold flex flex-col items-center gap-1 transition-colors ${
                  ambientSound === 'none' ? 'bg-slate-900 text-white dark:bg-slate-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>Off</span>
              </button>

              <button
                type="button"
                onClick={() => setAmbientSound('rain')}
                className={`py-1.5 rounded-lg text-[9px] font-bold flex flex-col items-center gap-1 transition-colors ${
                  ambientSound === 'rain' ? 'bg-indigo-650 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                <Wind className="w-3.5 h-3.5" />
                <span>Rain Sound</span>
              </button>

              <button
                type="button"
                onClick={() => setAmbientSound('noise')}
                className={`py-1.5 rounded-lg text-[9px] font-bold flex flex-col items-center gap-1 transition-colors ${
                  ambientSound === 'noise' ? 'bg-indigo-650 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                <AudioLines className="w-3.5 h-3.5" />
                <span>White Noise</span>
              </button>

              <button
                type="button"
                onClick={() => setAmbientSound('lofi')}
                className={`py-1.5 rounded-lg text-[9px] font-bold flex flex-col items-center gap-1 transition-colors ${
                  ambientSound === 'lofi' ? 'bg-indigo-650 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                }`}
              >
                <Music className="w-3.5 h-3.5" />
                <span>LoFi Chords</span>
              </button>
            </div>
          </div>
        </>
      )}

      {/* Log Save Modal Popup */}
      {isSaveModalOpen && (
        <div className="fixed inset-0 z-45 bg-black/60 backdrop-blur-sm flex justify-center items-end animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-t-3xl p-6 shadow-2xl border-t border-slate-200 dark:border-slate-700 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-slate-850 dark:text-white">Save Study Session</h3>
              <button
                onClick={() => setIsSaveModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSession} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Which course did you study?</label>
                <select
                  value={selectedSubjectId}
                  onChange={e => setSelectedSubjectId(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-850 dark:text-white text-xs font-semibold outline-none"
                  required
                >
                  {subjects.map(sub => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Session Notes (optional)</label>
                <textarea
                  placeholder="e.g. Practiced dynamic programming algorithms"
                  value={sessionNotes}
                  onChange={e => setSessionNotes(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-850 dark:text-white text-xs outline-none"
                  rows={3}
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsSaveModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Log Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
