import React, { useState } from 'react';
import { TimetableSlot, Subject, DayOfWeek, SlotType, AlarmConfig } from '../types';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { Plus, Clock, MapPin, ExternalLink, Bell, BellOff, Trash2, Edit2, Play, BookOpen, AlertCircle, X, Calendar, List, AlertTriangle, Volume2 } from 'lucide-react';

interface TimetableScreenProps {
  slots: TimetableSlot[];
  subjects: Subject[];
  alarms: AlarmConfig[];
  onRefresh: () => void;
  onTriggerTestAlarm: (slot: TimetableSlot) => void;
}

const DAYS: DayOfWeek[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const RINGTONES = [
  { id: 'bell', name: '🔔 Classic Bell' },
  { id: 'digital', name: '📟 Retro Digital' },
  { id: 'chime', name: '🎵 Gentle Chime' },
  { id: 'gentle', name: '🍃 Soft Breeze' },
  { id: 'epic', name: '🎻 Epic Orchestral' },
  { id: 'custom', name: '📂 Custom Upload (.mp3)' }
];

const CHALLENGES = [
  { id: 'none', name: 'Tap to Dismiss (Standard)' },
  { id: 'math', name: 'Solve Math Equation (Wake-Up)' },
  { id: 'shake', name: 'Shake Phone 5x (Energy boost)' }
];

export const TimetableScreen: React.FC<TimetableScreenProps> = ({
  slots,
  subjects,
  alarms,
  onRefresh,
  onTriggerTestAlarm
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>('Monday');
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimetableSlot | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Form State
  const [formSubjectName, setFormSubjectName] = useState<string>('');
  const [formDays, setFormDays] = useState<DayOfWeek[]>(['Monday']);
  const [formStartTime, setFormStartTime] = useState<string>('09:00');
  const [formEndTime, setFormEndTime] = useState<string>('10:00');
  const [formType, setFormType] = useState<SlotType>('lecture');
  const [formRoom, setFormRoom] = useState<string>('');
  const [formLink, setFormLink] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formPreAlert, setFormPreAlert] = useState<number>(10);
  const [formFullScreen, setFormFullScreen] = useState<boolean>(true);
  const [formRingtone, setFormRingtone] = useState<string>('bell');
  const [formChallengeType, setFormChallengeType] = useState<'none' | 'math' | 'shake'>('none');
  const [formCustomAudio, setFormCustomAudio] = useState<string>('');

  const playPreview = (ringtoneType: string, customAudio?: string) => {
    notificationService.playRingtoneSound(ringtoneType, customAudio || formCustomAudio);
    setTimeout(() => {
      notificationService.stopRingtoneSound();
    }, 3000);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setFormCustomAudio(result);
        playPreview('custom', result);
      }
    };
    reader.readAsDataURL(file);
  };

  const getSubject = (subjectId: string): Subject => {
    return subjects.find(s => s.id === subjectId) || {
      id: 'unknown',
      name: 'General Study',
      colorCode: '#6366F1',
      teacherName: 'Staff'
    };
  };

  const getAlarm = (slotId: string): AlarmConfig | undefined => {
    return alarms.find(a => a.slotId === slotId);
  };

  const daySlots = slots.filter(slot => slot.days.includes(selectedDay))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Conflict Detection Engine
  const getConflictingSlot = (): TimetableSlot | null => {
    if (!formSubjectName.trim()) return null;
    const conflict = slots.find(s => {
      if (editingSlot && s.id === editingSlot.id) return false;
      // Check day intersection
      const dayMatches = s.days.some(d => formDays.includes(d));
      if (!dayMatches) return false;
      // Check time overlap: s.startTime < formEndTime && formStartTime < s.endTime
      return s.startTime < formEndTime && formStartTime < s.endTime;
    });
    return conflict || null;
  };

  const conflictingSlot = getConflictingSlot();

  const openAddSlotModal = () => {
    setEditingSlot(null);
    setFormSubjectName('');
    setFormDays([selectedDay]);
    setFormStartTime('09:00');
    setFormEndTime('10:30');
    setFormType('lecture');
    setFormRoom('');
    setFormLink('');
    setFormNotes('');
    setFormPreAlert(10);
    setFormFullScreen(true);
    setFormRingtone('bell');
    setFormCustomAudio('');
    setFormChallengeType('none');
    setIsBottomSheetOpen(true);
  };

  const openEditSlotModal = (slot: TimetableSlot) => {
    setEditingSlot(slot);
    const subject = getSubject(slot.subjectId);
    setFormSubjectName(subject.name);
    setFormDays(slot.days);
    setFormStartTime(slot.startTime);
    setFormEndTime(slot.endTime);
    setFormType(slot.type);
    setFormRoom(slot.room || '');
    setFormLink(slot.link || '');
    setFormNotes(slot.notes || '');

    const alarm = getAlarm(slot.id);
    setFormPreAlert(alarm?.preAlertMinutes || 10);
    setFormFullScreen(alarm?.isFullScreenAlarm ?? true);
    setFormRingtone(alarm?.ringtone || 'bell');
    setFormCustomAudio(alarm?.customAudioData || '');
    setFormChallengeType(alarm?.challengeType || 'none');

    setIsBottomSheetOpen(true);
  };

  const handleSaveSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSubjectName.trim()) return;

    // Find or create subject
    let finalSubjectId = '';
    const existingSub = subjects.find(s => s.name.toLowerCase() === formSubjectName.trim().toLowerCase());
    if (existingSub) {
      finalSubjectId = existingSub.id;
    } else {
      const randomColor = '#6366F1';
      const newSub = storageService.addSubject({
        name: formSubjectName.trim(),
        teacherName: 'Staff',
        colorCode: randomColor
      });
      finalSubjectId = newSub.id;
    }

    if (editingSlot) {
      const updated: TimetableSlot = {
        ...editingSlot,
        subjectId: finalSubjectId,
        days: formDays,
        startTime: formStartTime,
        endTime: formEndTime,
        type: formType,
        room: formRoom || undefined,
        link: formLink || undefined,
        notes: formNotes || undefined,
      };
      storageService.updateSlot(updated);
      storageService.addOrUpdateAlarmConfig({
        slotId: editingSlot.id,
        preAlertMinutes: formPreAlert,
        isFullScreenAlarm: formFullScreen,
        ringtone: formRingtone,
        customAudioData: formRingtone === 'custom' ? formCustomAudio : undefined,
        challengeType: formChallengeType,
        enabled: true
      });
    } else {
      const newSlot = storageService.addSlot({
        subjectId: finalSubjectId,
        days: formDays,
        startTime: formStartTime,
        endTime: formEndTime,
        type: formType,
        room: formRoom || undefined,
        link: formLink || undefined,
        notes: formNotes || undefined,
      });
      storageService.addOrUpdateAlarmConfig({
        slotId: newSlot.id,
        preAlertMinutes: formPreAlert,
        isFullScreenAlarm: formFullScreen,
        ringtone: formRingtone,
        customAudioData: formRingtone === 'custom' ? formCustomAudio : undefined,
        challengeType: formChallengeType,
        enabled: true
      });
    }

    notificationService.triggerHapticFeedback([100, 100]);
    setIsBottomSheetOpen(false);
    onRefresh();
  };

  const handleDeleteSlot = (id: string) => {
    storageService.deleteSlot(id);
    notificationService.triggerHapticFeedback([150]);
    onRefresh();
  };

  const toggleAlarmEnabled = (slot: TimetableSlot) => {
    const alarm = getAlarm(slot.id);
    const updatedEnabled = !alarm?.enabled;
    storageService.addOrUpdateAlarmConfig({
      slotId: slot.id,
      preAlertMinutes: alarm?.preAlertMinutes || 10,
      isFullScreenAlarm: alarm?.isFullScreenAlarm ?? true,
      ringtone: alarm?.ringtone || 'bell',
      challengeType: alarm?.challengeType || 'none',
      enabled: updatedEnabled
    });
    notificationService.triggerHapticFeedback([50]);
    onRefresh();
  };

  const toggleDayInForm = (day: DayOfWeek) => {
    if (formDays.includes(day)) {
      if (formDays.length > 1) {
        setFormDays(formDays.filter(d => d !== day));
      }
    } else {
      setFormDays([...formDays, day]);
    }
  };

  // Grid/Timeline Helper Calculations
  const START_HOUR = 8;
  const END_HOUR = 20;
  const timeToMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  const startTimelineMin = START_HOUR * 60;
  const totalTimelineMin = (END_HOUR - START_HOUR) * 60;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 pb-24">
      {/* Day Navigation Bar */}
      <div className="sticky top-0 z-10 bg-slate-50/90 dark:bg-slate-900/90 backdrop-blur-md pt-2 pb-3 px-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Select Day</span>
          
          {/* View Toggle */}
          <div className="flex items-center bg-slate-200 dark:bg-slate-850 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-[11px] font-bold transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-[11px] font-bold transition-all ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
          {DAYS.map(day => {
            const isSelected = day === selectedDay;
            const count = slots.filter(s => s.days.includes(day)).length;
            return (
              <button
                key={day}
                onClick={() => {
                  setSelectedDay(day);
                  notificationService.triggerHapticFeedback([30]);
                }}
                className={`flex flex-col items-center min-w-[64px] py-2 px-3 rounded-2xl text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60'
                }`}
              >
                <span>{day.slice(0, 3)}</span>
                <span className={`text-[10px] mt-0.5 px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-indigo-700 text-indigo-100' : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen Views */}
      <div className="p-4 flex-1 overflow-y-auto">
        {daySlots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400 dark:text-slate-500">
            <BookOpen className="w-12 h-12 mb-3 stroke-[1.5] text-indigo-400" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">No classes for {selectedDay}</h3>
            <p className="text-xs max-w-xs mt-1">
              Tap the + button below to add lectures, labs, or personal study blocks.
            </p>
          </div>
        ) : viewMode === 'list' ? (
          /* List View */
          <div className="space-y-3">
            {daySlots.map(slot => {
              const subject = getSubject(slot.subjectId);
              const alarm = getAlarm(slot.id);
              const isAlarmEnabled = alarm?.enabled ?? true;

              return (
                <div
                  key={slot.id}
                  className="group relative bg-white dark:bg-slate-800/90 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700/60 shadow-sm hover:shadow-md transition-all overflow-hidden"
                >
                  <div
                    className="absolute left-0 top-0 bottom-0 w-2"
                    style={{ backgroundColor: subject.colorCode }}
                  />

                  <div className="pl-2">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white uppercase tracking-wider"
                          style={{ backgroundColor: subject.colorCode }}
                        >
                          {subject.code || 'SUBJECT'}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium capitalize">
                          {slot.type}
                        </span>
                      </div>

                      {/* Alarm Actions */}
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => onTriggerTestAlarm(slot)}
                          className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition-colors"
                          title="Simulate Native Alarm"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleAlarmEnabled(slot)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isAlarmEnabled
                              ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/40'
                              : 'text-slate-400 bg-slate-100 dark:bg-slate-700'
                          }`}
                          title={isAlarmEnabled ? 'Alarm Enabled' : 'Alarm Muted'}
                        >
                          {isAlarmEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">
                      {subject.name}
                    </h3>

                    <div className="flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        <span>{slot.startTime} - {slot.endTime}</span>
                      </div>
                      {slot.room && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-500" />
                          <span>{slot.room}</span>
                        </div>
                      )}
                    </div>

                    {slot.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 bg-slate-50 dark:bg-slate-900/50 p-2 rounded-xl border border-slate-100 dark:border-slate-800">
                        {slot.notes}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-700/50">
                      <div>
                        {slot.link ? (
                          <a
                            href={slot.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Join Online Class</span>
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {subject.teacherName ? `Instructor: ${subject.teacherName}` : 'In-person lecture'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditSlotModal(slot)}
                          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSlot(slot.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Visual Timeline Grid View */
          <div className="relative flex border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-850 p-3 h-[600px] overflow-y-auto">
            {/* Timeline Hour Gridlines */}
            <div className="w-12 border-r border-slate-100 dark:border-slate-800 flex flex-col justify-between pr-2 text-[9px] font-bold text-slate-400 select-none">
              {Array.from({ length: END_HOUR - START_HOUR + 1 }).map((_, i) => {
                const hr = START_HOUR + i;
                const formattedHour = `${hr.toString().padStart(2, '0')}:00`;
                return (
                  <div key={hr} className="h-[45px] flex items-start justify-end pt-1">
                    {formattedHour}
                  </div>
                );
              })}
            </div>

            {/* Timeline Cards Board */}
            <div className="flex-1 relative ml-3 h-[585px]">
              {/* Horizontal gridlines */}
              {Array.from({ length: END_HOUR - START_HOUR + 1 }).map((_, i) => {
                const topPct = (i / (END_HOUR - START_HOUR)) * 100;
                return (
                  <div
                    key={i}
                    className="absolute left-0 right-0 border-t border-dashed border-slate-100 dark:border-slate-800/80"
                    style={{ top: `${topPct}%` }}
                  />
                );
              })}

              {/* Dynamic Absolute Cards */}
              {daySlots.map(slot => {
                const subject = getSubject(slot.subjectId);
                const startMin = Math.max(startTimelineMin, timeToMin(slot.startTime));
                const endMin = Math.min(startTimelineMin + totalTimelineMin, timeToMin(slot.endTime));
                const topPct = ((startMin - startTimelineMin) / totalTimelineMin) * 100;
                const heightPct = ((endMin - startMin) / totalTimelineMin) * 100;

                return (
                  <div
                    key={slot.id}
                    onClick={() => openEditSlotModal(slot)}
                    className="absolute left-2 right-2 rounded-xl p-2.5 border text-left shadow-sm hover:scale-[1.01] hover:shadow-md hover:z-10 cursor-pointer active:scale-95 transition-all overflow-hidden"
                    style={{
                      top: `${topPct}%`,
                      height: `${Math.max(12, heightPct)}%`,
                      backgroundColor: `${subject.colorCode}18`,
                      borderColor: subject.colorCode,
                    }}
                  >
                    <div className="flex justify-between items-start mb-0.5">
                      <span
                        className="text-[9px] font-bold px-1.5 py-0.2 rounded text-white uppercase"
                        style={{ backgroundColor: subject.colorCode }}
                      >
                        {subject.code || 'CLASS'}
                      </span>
                      <span className="text-[8px] opacity-75 font-semibold text-slate-600 dark:text-slate-300">
                        {slot.startTime} - {slot.endTime}
                      </span>
                    </div>
                    <h4 className="text-[11px] font-bold text-slate-800 dark:text-white truncate">
                      {subject.name}
                    </h4>
                    {slot.room && (
                      <div className="flex items-center gap-1 text-[8px] text-slate-500 dark:text-slate-400 mt-0.5">
                        <MapPin className="w-2 h-2 text-indigo-500" />
                        <span className="truncate">{slot.room}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <button
        onClick={openAddSlotModal}
        className="fixed bottom-20 right-6 z-20 w-14 h-14 rounded-full bg-gradient-to-tr from-indigo-600 to-sky-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/40 active:scale-95 transition-transform"
        aria-label="Add Timetable Slot"
      >
        <Plus className="w-7 h-7" />
      </button>

      {/* Bottom Sheet Modal for Creating/Editing Timetable Slot */}
      {isBottomSheetOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-center items-end animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-t-3xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto border-t border-slate-200 dark:border-slate-700 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                {editingSlot ? 'Edit Class Slot' : 'Add Timetable Slot'}
              </h2>
              <button
                onClick={() => setIsBottomSheetOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSlot} className="space-y-4 text-xs">
              
              {/* Conflict Warnings */}
              {conflictingSlot && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/30 rounded-xl border border-rose-100 dark:border-rose-900/50 flex items-start gap-2 text-rose-800 dark:text-rose-200 animate-pulse">
                  <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0 text-rose-500" />
                  <div>
                    <span className="font-bold">Schedule Conflict Warning:</span> Overlaps with {getSubject(conflictingSlot.subjectId).name} ({conflictingSlot.startTime} - {conflictingSlot.endTime}) on {conflictingSlot.days.filter(d => formDays.includes(d)).join(', ')}.
                  </div>
                </div>
              )}

              {/* Subject Selection */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Subject Name</label>
                <input
                  type="text"
                  placeholder="e.g. Advanced Calculus"
                  value={formSubjectName}
                  onChange={e => setFormSubjectName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
                  list="subjects-list"
                />
                <datalist id="subjects-list">
                  {subjects.map(sub => (
                    <option key={sub.id} value={sub.name} />
                  ))}
                </datalist>
              </div>

              {/* Days Multi-Select */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Repeat Days</label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map(day => {
                    const active = formDays.includes(day);
                    return (
                      <button
                        type="button"
                        key={day}
                        onClick={() => toggleDayInForm(day)}
                        className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {day.slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Timing */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Start Time</label>
                  <input
                    type="time"
                    value={formStartTime}
                    onChange={e => setFormStartTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white font-semibold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">End Time</label>
                  <input
                    type="time"
                    value={formEndTime}
                    onChange={e => setFormEndTime(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white font-semibold"
                    required
                  />
                </div>
              </div>

              {/* Slot Type */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Category Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['lecture', 'lab', 'tutorial', 'study', 'exam', 'other'] as SlotType[]).map(type => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => setFormType(type)}
                      className={`p-2 rounded-xl capitalize font-semibold border ${
                        formType === type
                          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Room & Link */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Room / Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Hall 301"
                    value={formRoom}
                    onChange={e => setFormRoom(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Online Link</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formLink}
                    onChange={e => setFormLink(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Alarm Config */}
              <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-indigo-900 dark:text-indigo-200">
                    <Bell className="w-4 h-4 text-indigo-600" />
                    <span>Native Alarm Settings</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formFullScreen}
                      onChange={e => setFormFullScreen(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Pre-alert Before Class</span>
                  <select
                    value={formPreAlert}
                    onChange={e => setFormPreAlert(Number(e.target.value))}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    <option value={5}>5 Mins Before</option>
                    <option value={10}>10 Mins Before</option>
                    <option value={15}>15 Mins Before</option>
                    <option value={30}>30 Mins Before</option>
                  </select>
                </div>

                {/* Alarm Ringtone Select */}
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Alarm Ringtone</span>
                  <div className="flex items-center gap-1.5 font-semibold">
                    <select
                      value={formRingtone}
                      onChange={e => {
                        const val = e.target.value;
                        setFormRingtone(val);
                        if (val !== 'custom') {
                          playPreview(val);
                        } else if (formCustomAudio) {
                          playPreview('custom', formCustomAudio);
                        }
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                    >
                      {RINGTONES.map(tone => (
                        <option key={tone.id} value={tone.id}>
                          {tone.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => playPreview(formRingtone, formRingtone === 'custom' ? formCustomAudio : undefined)}
                      className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800"
                      title="Play Preview"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Custom Audio Upload input */}
                {formRingtone === 'custom' && (
                  <div className="space-y-1.5 p-2.5 rounded-xl bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-[10px]">
                    <div className="flex justify-between items-center text-slate-700 dark:text-slate-355 font-semibold">
                      <span>Upload Custom Audio File</span>
                      {formCustomAudio ? (
                        <span className="text-emerald-500 font-bold">✓ Audio Loaded</span>
                      ) : (
                        <span className="text-slate-400">No file selected</span>
                      )}
                    </div>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleAudioUpload}
                      className="w-full text-[10px] text-slate-500 dark:text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:text-[10px] file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                  </div>
                )}

                {/* Alarm Challenge Select */}
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                  <span>Wake Up Challenge</span>
                  <select
                    value={formChallengeType}
                    onChange={e => setFormChallengeType(e.target.value as any)}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {CHALLENGES.map(challenge => (
                      <option key={challenge.id} value={challenge.id}>
                        {challenge.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={!!conflictingSlot}
                className={`w-full h-12 mt-2 rounded-xl font-bold text-sm shadow-lg transition-colors ${
                  conflictingSlot 
                    ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/30'
                }`}
              >
                {editingSlot ? 'Save Changes' : 'Create Class Slot'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
