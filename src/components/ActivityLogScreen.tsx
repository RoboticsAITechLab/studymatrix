import React from 'react';
import { ActivityLog, TimetableSlot, Subject } from '../types';
import { CheckCircle2, AlertCircle, Clock, Zap, TrendingUp, Flame } from 'lucide-react';

interface ActivityLogScreenProps {
  logs: ActivityLog[];
  slots: TimetableSlot[];
  subjects: Subject[];
}

export const ActivityLogScreen: React.FC<ActivityLogScreenProps> = ({ logs, slots, subjects }) => {
  const getSubjectForSlot = (slotId: string) => {
    const slot = slots.find(s => s.id === slotId);
    if (!slot) return null;
    return subjects.find(sub => sub.id === slot.subjectId);
  };

  const completedCount = logs.filter(l => l.status === 'completed').length;
  const totalMinutes = logs
    .filter(l => l.status === 'completed')
    .reduce((acc, curr) => acc + curr.durationMinutes, 0);

  const completionRate = logs.length > 0 ? Math.round((completedCount / logs.length) * 100) : 0;

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-4 pb-24 overflow-y-auto">
      <div className="mb-4">
        <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">Activity & Analytics</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Track attendance, study hours, and streak consistency
        </p>
      </div>

      {/* Productivity Metric Cards */}
      <div className="grid grid-cols-3 gap-2.5 mb-5">
        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm flex flex-col items-center text-center">
          <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 mb-1">
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-lg font-black text-slate-800 dark:text-white">
            {(totalMinutes / 60).toFixed(1)}h
          </span>
          <span className="text-[10px] text-slate-400 font-semibold">Total Hours</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm flex flex-col items-center text-center">
          <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mb-1">
            <TrendingUp className="w-4 h-4" />
          </div>
          <span className="text-lg font-black text-slate-800 dark:text-white">
            {completionRate}%
          </span>
          <span className="text-[10px] text-slate-400 font-semibold">Attendance</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm flex flex-col items-center text-center">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 mb-1">
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <span className="text-lg font-black text-slate-800 dark:text-white">
            5 Days
          </span>
          <span className="text-[10px] text-slate-400 font-semibold">Study Streak</span>
        </div>
      </div>

      {/* Activity Log List */}
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
        Recent Activity History
      </h3>

      <div className="space-y-2.5">
        {logs.map(log => {
          const subject = getSubjectForSlot(log.slotId);
          const dateStr = new Date(log.timestamp).toLocaleDateString(undefined, {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          });

          return (
            <div
              key={log.id}
              className="flex items-center justify-between p-3.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm text-xs"
            >
              <div className="flex items-center gap-3">
                {log.status === 'completed' && (
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}
                {log.status === 'snoozed' && (
                  <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400">
                    <Zap className="w-4 h-4" />
                  </div>
                )}
                {log.status === 'skipped' && (
                  <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                )}

                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800 dark:text-white">
                      {subject?.name || 'Class Session'}
                    </span>
                    <span className="text-[10px] px-2 py-0.2 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 capitalize">
                      {log.status}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">{dateStr}</span>
                </div>
              </div>

              <span className="font-bold text-slate-600 dark:text-slate-300">
                {log.durationMinutes}m
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
