import React, { useEffect, useState } from 'react';
import { TimetableSlot, Subject, AlarmConfig } from '../types';
import { notificationService } from '../services/notificationService';
import { Bell, Clock, MapPin, CheckCircle, AlarmClock, Volume2, X, ShieldAlert, Sparkles } from 'lucide-react';

interface AlarmOverlayModalProps {
  slot: TimetableSlot;
  subject: Subject;
  alarmConfig?: AlarmConfig;
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
  onComplete: () => void;
}

export const AlarmOverlayModal: React.FC<AlarmOverlayModalProps> = ({
  slot,
  subject,
  alarmConfig,
  onDismiss,
  onSnooze,
  onComplete,
}) => {
  const ringtone = alarmConfig?.ringtone || 'bell';
  const challengeType = alarmConfig?.challengeType || 'none';

  // Challenge state
  const [mathProblem, setMathProblem] = useState({ num1: 0, num2: 0, operator: '+', answer: 0 });
  const [userAnswer, setUserAnswer] = useState('');
  const [shakeCount, setShakeCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(challengeType === 'none');

  useEffect(() => {
    // Generate math problem if needed
    if (challengeType === 'math') {
      const ops = ['+', '-', '*'];
      const op = ops[Math.floor(Math.random() * ops.length)];
      let n1 = 0, n2 = 0, ans = 0;
      if (op === '+') {
        n1 = Math.floor(Math.random() * 80) + 10;
        n2 = Math.floor(Math.random() * 80) + 10;
        ans = n1 + n2;
      } else if (op === '-') {
        n1 = Math.floor(Math.random() * 90) + 10;
        n2 = Math.floor(Math.random() * (n1 - 5)) + 5;
        ans = n1 - n2;
      } else {
        n1 = Math.floor(Math.random() * 12) + 2;
        n2 = Math.floor(Math.random() * 12) + 2;
        ans = n1 * n2;
      }
      setMathProblem({ num1: n1, num2: n2, operator: op, answer: ans });
    }
  }, [challengeType]);

  useEffect(() => {
    // Start Alarm Ringtone and Haptics when overlay opens
    notificationService.playRingtoneSound(ringtone, alarmConfig?.customAudioData);
    notificationService.triggerHapticFeedback([200, 100, 200, 100, 300]);

    return () => {
      notificationService.stopRingtoneSound();
    };
  }, [ringtone, alarmConfig?.customAudioData]);

  const verifyMathAnswer = () => {
    const parsed = parseInt(userAnswer.trim(), 10);
    if (parsed === mathProblem.answer) {
      setIsUnlocked(true);
      setErrorMsg('');
      notificationService.triggerHapticFeedback([50, 50, 150]);
    } else {
      setErrorMsg('Incorrect answer. Try again!');
      notificationService.triggerHapticFeedback([300]);
    }
  };

  const handleSimulateShake = () => {
    const nextCount = shakeCount + 1;
    setShakeCount(nextCount);
    notificationService.triggerHapticFeedback([70]);
    if (nextCount >= 5) {
      setIsUnlocked(true);
      notificationService.triggerHapticFeedback([100, 100, 200]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-slate-950/98 backdrop-blur-md text-white p-6 overflow-y-auto animate-in fade-in zoom-in-95 duration-300">
      {/* Top Header Status */}
      <div className="w-full flex justify-between items-center pt-8">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 text-[10px] font-semibold tracking-wide uppercase">
          <Volume2 className="w-3.5 h-3.5 animate-pulse" />
          <span>Full-Screen Alarm Active ({ringtone})</span>
        </div>
        <button
          onClick={onDismiss}
          className="p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white transition-colors"
          title="Close Alarm"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Main Pulsing Alarm Display */}
      <div className="flex flex-col items-center text-center w-full max-w-sm my-auto py-4 space-y-4">
        <div className="relative">
          <div className="absolute -inset-4 rounded-full bg-indigo-600/30 animate-ping" />
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center shadow-lg shadow-indigo-500/50">
            <Bell className="w-10 h-10 text-white animate-bounce" />
          </div>
        </div>

        <div className="flex flex-col">
          <span className="text-3xl font-extrabold tracking-tight">
            {slot.startTime} - {slot.endTime}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Upcoming Class Alert
          </span>
        </div>

        {/* Subject Card Banner */}
        <div
          className="w-full p-4 rounded-2xl border text-left shadow-xl transition-all"
          style={{
            backgroundColor: `${subject.colorCode}15`,
            borderColor: `${subject.colorCode}50`,
          }}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className="text-[10px] px-2 py-0.5 rounded-md font-bold uppercase"
              style={{ backgroundColor: subject.colorCode, color: '#FFF' }}
            >
              {subject.code || 'CLASS'}
            </span>
            <span className="text-[10px] capitalize px-2 py-0.5 rounded bg-slate-800 text-slate-300">
              {slot.type}
            </span>
          </div>

          <h2 className="text-base font-bold text-white mb-1">{subject.name}</h2>

          <div className="space-y-1 text-xs text-slate-300">
            {slot.room && (
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{slot.room}</span>
              </div>
            )}
            {subject.teacherName && (
              <div className="flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{subject.teacherName}</span>
              </div>
            )}
            {slot.notes && (
              <p className="mt-1.5 text-[11px] italic text-slate-400 bg-slate-900/60 p-2 rounded-lg border border-slate-800">
                "{slot.notes}"
              </p>
            )}
          </div>
        </div>

        {/* Challenge Section */}
        {!isUnlocked && (
          <div className="w-full p-4 bg-slate-900/90 border border-slate-800 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
              <ShieldAlert className="w-4 h-4" />
              <span>Wake Up Challenge Active!</span>
            </div>

            {challengeType === 'math' && (
              <div className="space-y-2">
                <p className="text-slate-300 text-xs">Solve this equation to unlock options:</p>
                <div className="flex items-center justify-center gap-3 text-lg font-extrabold text-white bg-slate-950 py-2 rounded-xl border border-slate-800">
                  <span>{mathProblem.num1}</span>
                  <span>{mathProblem.operator}</span>
                  <span>{mathProblem.num2}</span>
                  <span>=</span>
                  <input
                    type="number"
                    value={userAnswer}
                    onChange={e => setUserAnswer(e.target.value)}
                    placeholder="?"
                    className="w-16 bg-slate-900 border border-slate-700 text-center text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 py-1"
                    onKeyDown={e => e.key === 'Enter' && verifyMathAnswer()}
                  />
                </div>
                {errorMsg && <p className="text-rose-500 text-[10px] font-semibold">{errorMsg}</p>}
                <button
                  onClick={verifyMathAnswer}
                  className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                >
                  Verify Answer
                </button>
              </div>
            )}

            {challengeType === 'shake' && (
              <div className="space-y-2">
                <p className="text-slate-300 text-xs">Simulate phone shakes to unlock options:</p>
                <div className="bg-slate-950 py-2 rounded-xl border border-slate-800 text-center font-bold text-sm text-indigo-400">
                  Shaked: {shakeCount} / 5 times
                </div>
                <button
                  onClick={handleSimulateShake}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 animate-pulse"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Tap to Shake Phone!</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Thumb-Zone Action Buttons */}
      <div className="w-full max-w-sm space-y-3 pb-6">
        <button
          onClick={onComplete}
          disabled={!isUnlocked}
          className={`w-full h-14 rounded-2xl text-white font-bold text-base flex items-center justify-center gap-3 shadow-lg active:scale-98 transition-all ${
            isUnlocked
              ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/30'
              : 'bg-slate-800 text-slate-500 border border-slate-700 shadow-none cursor-not-allowed'
          }`}
        >
          <CheckCircle className="w-6 h-6" />
          <span>Attending / Complete Slot</span>
        </button>

        <button
          onClick={() => onSnooze(15)}
          disabled={!isUnlocked}
          className={`w-full h-12 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 border active:scale-98 transition-all ${
            isUnlocked
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              : 'bg-slate-900/50 text-slate-600 border-slate-800/80 cursor-not-allowed'
          }`}
        >
          <AlarmClock className="w-5 h-5 text-amber-500" />
          <span>Snooze Alarm (15 Mins)</span>
        </button>
      </div>
    </div>
  );
};
