import React, { useState, useEffect } from 'react';
import { TimetableSlot, Subject, AlarmConfig, StudyTask, ActivityLog, UserStats, AppNotification } from '../types';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { TimetableScreen } from './TimetableScreen';
import { SubjectsScreen } from './SubjectsScreen';
import { TasksScreen } from './TasksScreen';
import { ActivityLogScreen } from './ActivityLogScreen';
import { AlarmOverlayModal } from './AlarmOverlayModal';
import { TechStackModal } from './TechStackModal';
import { StopwatchScreen } from './StopwatchScreen';
import {
  Calendar,
  BookOpen,
  CheckSquare,
  TrendingUp,
  Sun,
  Moon,
  Wifi,
  Battery,
  ShieldCheck,
  Cpu,
  Bell,
  Timer,
  X
} from 'lucide-react';

export const MobileFrame: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'timetable' | 'subjects' | 'tasks' | 'activity' | 'stopwatch'>('timetable');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [showTechModal, setShowTechModal] = useState(false);

  // App Data State
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [alarms, setAlarms] = useState<AlarmConfig[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({ xp: 0, level: 1, streak: 0 });

  // Android System Optimization States
  const [showAndroidSettings, setShowAndroidSettings] = useState(false);
  const [isWakeLockEnabled, setIsWakeLockEnabled] = useState(false);
  const [isDndActive, setIsDndActive] = useState(false);
  const [isBatterySaverActive, setIsBatterySaverActive] = useState(false);
  const [hapticIntensity, setHapticIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [screenBrightness, setScreenBrightness] = useState(100);

  // OTA Auto-Update States
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'checking' | 'available' | 'downloading' | 'ready'>('idle');
  const [updateProgress, setUpdateProgress] = useState(0);
  const [newVersion, setNewVersion] = useState('1.0.0');

  // In-app Notification State
  const [activeNotification, setActiveNotification] = useState<AppNotification | null>(null);

  // Triggered Alarm State
  const [triggeredSlot, setTriggeredSlot] = useState<TimetableSlot | null>(null);

  // Time & Status
  const [currentTimeStr, setCurrentTimeStr] = useState('');

  const refreshData = () => {
    setSubjects(storageService.getSubjects());
    setSlots(storageService.getSlots());
    setAlarms(storageService.getAlarms());
    setTasks(storageService.getTasks());
    setLogs(storageService.getLogs());
    setUserStats(storageService.getUserStats());
  };

  useEffect(() => {
    refreshData();

    // Clock update interval
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  // Sync states to notification service
  useEffect(() => {
    notificationService.isDndActive = isDndActive;
  }, [isDndActive]);

  useEffect(() => {
    notificationService.hapticIntensity = hapticIntensity;
  }, [hapticIntensity]);

  // Battery saver constraints
  useEffect(() => {
    if (isBatterySaverActive) {
      setIsDarkMode(true);
      setScreenBrightness(45);
    }
  }, [isBatterySaverActive]);

  // Simulated Update Checker
  const checkUpdates = async (manual = false) => {
    setUpdateStatus('checking');
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setNewVersion('1.1.0');
      setUpdateStatus('available');
    } catch (e) {
      setUpdateStatus('idle');
    }
  };

  const startDownloadUpdate = () => {
    setUpdateStatus('downloading');
    setUpdateProgress(0);
    
    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setUpdateProgress(progress);
      if (progress >= 100) {
        clearInterval(interval);
        setUpdateStatus('ready');
      }
    }, 150);
  };

  const handleInstallAndRestart = () => {
    notificationService.triggerHapticFeedback([100, 100, 200]);
    setUpdateStatus('idle');
    alert("🎉 Update installed successfully! System restarting...");
    window.location.reload();
  };

  const handleTriggerTestAlarm = (slot: TimetableSlot) => {
    const alarmConfig = storageService.getAlarmBySlotId(slot.id);
    const isFullScreen = alarmConfig?.isFullScreenAlarm ?? true;

    if (isFullScreen) {
      setTriggeredSlot(slot);
    } else {
      const subject = getSubjectForSlot(slot);
      const notif = notificationService.scheduleAlarm(slot.id, subject.name, slot.startTime, alarmConfig);
      
      // Save notification to IndexedDB/LocalStorage
      storageService.addNotification(notif);
      
      // Play a soft preview ringtone tone for standard notification (e.g. chime)
      notificationService.playRingtoneSound(alarmConfig?.ringtone || 'chime', alarmConfig?.customAudioData);
      setTimeout(() => {
        notificationService.stopRingtoneSound();
      }, 2500);

      // Trigger the slide-down banner
      setActiveNotification(notif);
      notificationService.triggerHapticFeedback([80, 80]);

      // Auto-hide the banner
      setTimeout(() => {
        setActiveNotification(null);
      }, 4500);
    }
  };

  const handleDismissAlarm = () => {
    setTriggeredSlot(null);
  };

  const handleSnoozeAlarm = (minutes: number) => {
    if (triggeredSlot) {
      storageService.addLog({
        slotId: triggeredSlot.id,
        status: 'snoozed',
        durationMinutes: minutes,
        notes: `Snoozed alarm by ${minutes} minutes`
      });
      refreshData();
    }
    setTriggeredSlot(null);
  };

  const handleCompleteAlarm = () => {
    if (triggeredSlot) {
      storageService.addLog({
        slotId: triggeredSlot.id,
        status: 'completed',
        durationMinutes: 90,
        notes: 'Session completed via Alarm Overlay'
      });
      const res = storageService.rewardXP(200); // 200 XP for attending class slot
      if (res.levelUp) {
        notificationService.triggerHapticFeedback([100, 100, 200, 100, 300]);
        setTimeout(() => {
          alert(`🎉 Level Up! You reached Level ${res.stats.level}! Keep focusing!`);
        }, 100);
      }
      refreshData();
    }
    setTriggeredSlot(null);
  };

  const getSubjectForSlot = (slot: TimetableSlot): Subject => {
    return subjects.find(s => s.id === slot.subjectId) || {
      id: 'gen',
      name: 'General Study',
      colorCode: '#6366F1',
      teacherName: 'Staff'
    };
  };

  return (
    <div className={`min-h-screen flex items-center justify-center p-0 md:p-6 transition-colors ${
      isDarkMode ? 'bg-slate-950 text-slate-100' : 'bg-slate-200 text-slate-800'
    }`}>
      {/* Smartphone Device Frame Container */}
      <div className={`w-full max-w-md h-[100vh] md:h-[840px] md:rounded-[48px] shadow-2xl flex flex-col relative overflow-hidden border ${
        isDarkMode ? 'bg-slate-900 border-slate-800 shadow-indigo-950/30' : 'bg-white border-slate-300 shadow-slate-400/40'
      }`}>

        {/* Simulated Screen Dimming Brightness Overlay */}
        <div
          className="absolute inset-0 bg-black pointer-events-none z-50 transition-opacity"
          style={{ opacity: (100 - screenBrightness) / 100 * 0.8 }}
        />

        {/* In-App Notification Dropdown Banner */}
        {activeNotification && (
          <div 
            onClick={() => {
              setActiveNotification(null);
              setActiveTab('activity');
            }}
            className="absolute top-12 left-3 right-3 z-45 bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md text-white border border-indigo-500/30 p-3.5 rounded-2xl flex items-start gap-3 shadow-xl cursor-pointer hover:border-indigo-500 active:scale-[0.99] transition-all animate-in slide-in-from-top duration-300"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-650/20 border border-indigo-500 flex items-center justify-center text-indigo-400">
              <Bell className="w-4 h-4 animate-bounce" />
            </div>
            <div className="flex-1 space-y-0.5 text-left">
              <h4 className="text-[11px] font-extrabold text-white flex justify-between items-center">
                <span>{activeNotification.title}</span>
                <span className="text-[9px] text-slate-400 font-mono font-semibold">Just Now</span>
              </h4>
              <p className="text-[10px] text-slate-350 leading-normal font-medium">
                {activeNotification.body}
              </p>
            </div>
          </div>
        )}
        
        {/* Status Bar */}
        <div
          onClick={() => setShowAndroidSettings(!showAndroidSettings)}
          className="flex justify-between items-center px-6 pt-3 pb-2 text-[11px] font-bold tracking-tight select-none z-30 cursor-pointer hover:bg-slate-800/10 dark:hover:bg-slate-700/15 transition-colors"
          title="Click to toggle Android system settings"
        >
          <div className="flex items-center gap-1">
            <span>{currentTimeStr || '09:41'}</span>
            {isWakeLockEnabled && <span className="text-[10px] text-amber-500" title="Wake Lock active">👁️</span>}
            {isDndActive && <span className="text-[10px] text-rose-500" title="DND active">⛔</span>}
            {isBatterySaverActive && <span className="text-[10px] text-orange-500" title="Battery Optimizer active">🔋</span>}
          </div>
          
          {/* Camera Notch Simulation */}
          <div className="w-20 h-4 bg-black rounded-full flex items-center justify-center gap-1">
            <div className="w-2 h-2 rounded-full bg-slate-800" />
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-900" />
          </div>

          <div className="flex items-center gap-1.5">
            <Wifi className="w-3.5 h-3.5" />
            <span className="text-[10px]">5G</span>
            <Battery className={`w-4 h-4 ${isBatterySaverActive ? 'text-amber-500 animate-pulse' : 'text-emerald-500'}`} />
          </div>
        </div>

        {/* Android Quick Settings Dropdown Panel */}
        {showAndroidSettings && (
          <div className="absolute top-10 left-0 right-0 z-40 bg-slate-950 text-white border-b border-slate-800 p-5 shadow-2xl space-y-4 animate-in slide-in-from-top duration-250">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-400">Android System Status Drawer</span>
              <button
                onClick={() => setShowAndroidSettings(false)}
                className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Tiles Grid */}
            <div className="grid grid-cols-3 gap-2.5 text-center text-[10px] font-bold">
              {/* Battery Saver */}
              <button
                type="button"
                onClick={() => {
                  setIsBatterySaverActive(!isBatterySaverActive);
                  notificationService.triggerHapticFeedback([40]);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-colors ${
                  isBatterySaverActive ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Battery className="w-5 h-5" />
                <span>Battery Saver</span>
              </button>

              {/* Do Not Disturb */}
              <button
                type="button"
                onClick={() => {
                  setIsDndActive(!isDndActive);
                  notificationService.triggerHapticFeedback([40]);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-colors ${
                  isDndActive ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Bell className="w-5 h-5" />
                <span>DND Mode</span>
              </button>

              {/* Wake Lock */}
              <button
                type="button"
                onClick={() => {
                  setIsWakeLockEnabled(!isWakeLockEnabled);
                  notificationService.triggerHapticFeedback([40]);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center gap-1.5 transition-colors ${
                  isWakeLockEnabled ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Sun className="w-5 h-5" />
                <span>Wake Lock</span>
              </button>
            </div>

            {/* Haptic Strength */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400">Haptic Strength</span>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as const).map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => {
                      setHapticIntensity(level);
                      notificationService.triggerHapticFeedback([60]);
                    }}
                    className={`flex-1 py-1.5 rounded-xl capitalize font-bold text-[10px] border ${
                      hapticIntensity === level
                        ? 'border-indigo-500 bg-indigo-650 text-white'
                        : 'border-slate-800 bg-slate-850 text-slate-300'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Brightness Slider */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                <span>Display Brightness</span>
                <span>{screenBrightness}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={screenBrightness}
                onChange={e => setScreenBrightness(Number(e.target.value))}
                className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* OTA Update Section */}
            <div className="pt-2.5 border-t border-slate-800 flex justify-between items-center select-none">
              <span className="text-[10px] font-bold text-slate-400">OTA Auto-Updater</span>
              <button
                type="button"
                onClick={() => checkUpdates()}
                disabled={updateStatus === 'checking' || updateStatus === 'downloading'}
                className="px-3 py-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[9px] font-bold active:scale-95 transition-transform"
              >
                {updateStatus === 'checking' ? 'Checking...' : 'Check Updates'}
              </button>
            </div>
          </div>
        )}

        {/* Mobile Header Bar */}
        <header className="px-5 py-3 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/80 z-20">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-sky-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/30">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                StudyMatrix
              </h1>
              <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-widest leading-none">
                Android Alarm Engine
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowTechModal(true)}
              className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold flex items-center gap-1 active:scale-95 transition-transform"
              title="Phase 1 Specifications"
            >
              <Cpu className="w-3 h-3" />
              <span>Specs</span>
            </button>

            <button
              disabled={isBatterySaverActive}
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-500 transition-colors ${
                isBatterySaverActive ? 'opacity-50 cursor-not-allowed' : ''
              }`}
              title="Toggle Light/Dark Theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* User Leveling & Streaks Sub-header bar */}
        <div className="px-5 py-2 bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between text-xs font-semibold select-none z-20">
          <div className="flex items-center gap-1.5">
            <span className="bg-indigo-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
              Lvl {userStats.level}
            </span>
            <div className="w-24 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-sky-400 transition-all duration-300"
                style={{ width: `${Math.min(100, (userStats.xp / (userStats.level * 1000)) * 100)}%` }}
              />
            </div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 font-bold font-mono">
              {userStats.xp} / {userStats.level * 1000} XP
            </span>
          </div>

          <div className="flex items-center gap-0.5 text-[10px] text-amber-500 font-extrabold" title="Daily study streak">
            <span>🔥</span>
            <span>{userStats.streak} Days</span>
          </div>
        </div>

        {/* Main Body Screen Views */}
        <main className="flex-1 relative overflow-hidden">
          {activeTab === 'timetable' && (
            <TimetableScreen
              slots={slots}
              subjects={subjects}
              alarms={alarms}
              onRefresh={refreshData}
              onTriggerTestAlarm={handleTriggerTestAlarm}
            />
          )}

          {activeTab === 'subjects' && (
            <SubjectsScreen
              subjects={subjects}
              slots={slots}
              onRefresh={refreshData}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksScreen
              tasks={tasks}
              subjects={subjects}
              onRefresh={refreshData}
            />
          )}

          {activeTab === 'activity' && (
            <ActivityLogScreen
              logs={logs}
              slots={slots}
              subjects={subjects}
            />
          )}

          {activeTab === 'stopwatch' && (
            <StopwatchScreen
              subjects={subjects}
              onRefresh={refreshData}
            />
          )}
        </main>

        {/* Bottom Navigation Bar */}
        <nav className="absolute bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1">
          <button
            onClick={() => {
              setActiveTab('timetable');
              notificationService.triggerHapticFeedback([20]);
            }}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-2xl transition-all ${
              activeTab === 'timetable'
                ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
            }`}
          >
            <Calendar className="w-4.5 h-4.5 mb-0.5" />
            <span className="text-[9px]">Schedule</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('subjects');
              notificationService.triggerHapticFeedback([20]);
            }}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-2xl transition-all ${
              activeTab === 'subjects'
                ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
            }`}
          >
            <BookOpen className="w-4.5 h-4.5 mb-0.5" />
            <span className="text-[9px]">Courses</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('stopwatch');
              notificationService.triggerHapticFeedback([20]);
            }}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-2xl transition-all ${
              activeTab === 'stopwatch'
                ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
            }`}
          >
            <Timer className="w-4.5 h-4.5 mb-0.5" />
            <span className="text-[9px]">Focus</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tasks');
              notificationService.triggerHapticFeedback([20]);
            }}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-2xl transition-all ${
              activeTab === 'tasks'
                ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
            }`}
          >
            <CheckSquare className="w-4.5 h-4.5 mb-0.5" />
            <span className="text-[9px]">Tasks</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('activity');
              notificationService.triggerHapticFeedback([20]);
            }}
            className={`flex flex-col items-center justify-center w-14 h-12 rounded-2xl transition-all ${
              activeTab === 'activity'
                ? 'text-indigo-600 dark:text-indigo-400 font-bold scale-105'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-medium'
            }`}
          >
            <TrendingUp className="w-4.5 h-4.5 mb-0.5" />
            <span className="text-[9px]">Stats</span>
          </button>
        </nav>

        {/* OTA Update Dialog Overlay */}
        {updateStatus !== 'idle' && updateStatus !== 'checking' && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in">
            <div className="w-full max-w-sm bg-slate-900 text-white rounded-3xl border border-slate-800 p-6 shadow-2xl space-y-4 text-xs">
              <div className="flex items-center gap-2 text-indigo-450 font-bold text-sm">
                <Cpu className="w-5 h-5 text-indigo-500 animate-pulse" />
                <span>System Update Available</span>
              </div>
              
              <p className="text-slate-350 leading-relaxed text-[11px]">
                A new system update **v{newVersion}** is ready for StudyMatrix. This update contains new features and performance optimizations for Android devices.
              </p>

              {updateStatus === 'available' && (
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setUpdateStatus('idle')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-755 text-slate-300 font-semibold"
                  >
                    Later
                  </button>
                  <button
                    type="button"
                    onClick={startDownloadUpdate}
                    className="px-4 py-2 rounded-xl bg-indigo-650 hover:bg-indigo-600 text-white font-bold"
                  >
                    Install Update
                  </button>
                </div>
              )}

              {updateStatus === 'downloading' && (
                <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400">
                    <span>Downloading update package...</span>
                    <span>{updateProgress}%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-500 transition-all duration-150"
                      style={{ width: `${updateProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {updateStatus === 'ready' && (
                <div className="space-y-3 pt-2">
                  <p className="text-emerald-400 font-bold text-[11px] flex items-center gap-1">
                    <span>✓</span> Update download complete. Ready to install.
                  </p>
                  <button
                    type="button"
                    onClick={handleInstallAndRestart}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-650 text-white font-bold"
                  >
                    Restart & Finish Installation
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Full-Screen Alarm Overlay Modal */}
        {triggeredSlot && (
          <AlarmOverlayModal
            slot={triggeredSlot}
            subject={getSubjectForSlot(triggeredSlot)}
            alarmConfig={storageService.getAlarmBySlotId(triggeredSlot.id)}
            onDismiss={handleDismissAlarm}
            onSnooze={handleSnoozeAlarm}
            onComplete={handleCompleteAlarm}
          />
        )}

        {/* Technical Stack Specifications Modal */}
        {showTechModal && (
          <TechStackModal onClose={() => setShowTechModal(false)} />
        )}
      </div>
    </div>
  );
};
