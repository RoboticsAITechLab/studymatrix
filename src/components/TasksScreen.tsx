import React, { useState } from 'react';
import { StudyTask, Subject } from '../types';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { Plus, CheckSquare, Square, Calendar, AlertTriangle, Trash2, X, List, LayoutGrid } from 'lucide-react';

interface TasksScreenProps {
  tasks: StudyTask[];
  subjects: Subject[];
  onRefresh: () => void;
}

export const TasksScreen: React.FC<TasksScreenProps> = ({ tasks, subjects, onRefresh }) => {
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'matrix'>('list');

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id || '');
  const [formPriority, setFormPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [formDueDate, setFormDueDate] = useState(() => new Date().toISOString().split('T')[0]);

  const filteredTasks = tasks.filter(t => filterPriority === 'all' || t.priority === filterPriority);

  const getSubject = (subId: string) => subjects.find(s => s.id === subId);

  const handleToggle = (id: string, currentlyCompleted: boolean) => {
    storageService.toggleTaskCompleted(id);
    if (!currentlyCompleted) {
      // Reward 150 XP on completion
      const res = storageService.rewardXP(150);
      if (res.levelUp) {
        notificationService.triggerHapticFeedback([100, 100, 200, 100, 300]);
        // Trigger alert safely
        setTimeout(() => {
          alert(`🎉 Level Up! You reached Level ${res.stats.level}! Keep focusing!`);
        }, 100);
      } else {
        notificationService.triggerHapticFeedback([50]);
      }
    } else {
      notificationService.triggerHapticFeedback([40]);
    }
    onRefresh();
  };

  const handleDelete = (id: string) => {
    storageService.deleteTask(id);
    onRefresh();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    storageService.addTask({
      title: formTitle.trim(),
      subjectId: formSubjectId,
      priority: formPriority,
      dueDate: formDueDate,
      completed: false
    });

    setIsBottomSheetOpen(false);
    setFormTitle('');
    onRefresh();
  };

  // Eisenhower Matrix quadrant math
  const getQuadrant = (task: StudyTask): 1 | 2 | 3 | 4 => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(task.dueDate);
    dueDate.setHours(0, 0, 0, 0);
    
    // Difference in days
    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    const isUrgent = diffDays <= 2; // urgent if due within 2 days or past due
    const isImportant = task.priority === 'high' || task.priority === 'medium';

    if (isImportant && isUrgent) return 1;
    if (isImportant && !isUrgent) return 2;
    if (!isImportant && isUrgent) return 3;
    return 4;
  };

  const q1Tasks = filteredTasks.filter(t => getQuadrant(t) === 1);
  const q2Tasks = filteredTasks.filter(t => getQuadrant(t) === 2);
  const q3Tasks = filteredTasks.filter(t => getQuadrant(t) === 3);
  const q4Tasks = filteredTasks.filter(t => getQuadrant(t) === 4);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 p-4 pb-24 overflow-y-auto">
      {/* Header & Filter Toggle */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-white">Study Tasks</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {tasks.filter(t => !t.completed).length} pending assignments
          </p>
        </div>
        <div className="flex gap-2">
          {/* View Mode Toggle */}
          <div className="flex bg-slate-200 dark:bg-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-[10px] font-bold ${
                viewMode === 'list' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-slate-500'
              }`}
            >
              <List className="w-3 h-3" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('matrix')}
              className={`p-1.5 rounded-lg flex items-center gap-1 text-[10px] font-bold ${
                viewMode === 'matrix' ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>Matrix</span>
            </button>
          </div>

          <button
            onClick={() => setIsBottomSheetOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-semibold text-xs shadow-md active:scale-95 transition-transform"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <>
          {/* Priority Filter Pills */}
          <div className="flex gap-2 mb-4">
            {(['all', 'high', 'medium', 'low'] as const).map(priority => (
              <button
                key={priority}
                onClick={() => setFilterPriority(priority)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all ${
                  filterPriority === priority
                    ? 'bg-slate-850 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm'
                    : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700'
                }`}
              >
                {priority}
              </button>
            ))}
          </div>

          {/* Task List */}
          <div className="space-y-2.5">
            {filteredTasks.length === 0 ? (
              <div className="text-center py-12 text-slate-400 dark:text-slate-500 text-xs">
                No study tasks found for this filter.
              </div>
            ) : (
              filteredTasks.map(task => {
                const subject = getSubject(task.subjectId);

                return (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between p-3.5 bg-white dark:bg-slate-800 rounded-2xl border transition-all ${
                      task.completed
                        ? 'border-slate-200 dark:border-slate-800 opacity-60'
                        : 'border-slate-200/80 dark:border-slate-700/60 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0 pr-2">
                      <button
                        onClick={() => handleToggle(task.id, task.completed)}
                        className="text-indigo-600 dark:text-indigo-400 focus:outline-none"
                      >
                        {task.completed ? (
                          <CheckSquare className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <h4
                          className={`text-sm font-bold text-slate-800 dark:text-white truncate ${
                            task.completed ? 'line-through text-slate-400 dark:text-slate-500' : ''
                          }`}
                        >
                          {task.title}
                        </h4>

                        <div className="flex items-center gap-2 mt-1">
                          {subject && (
                            <span
                              className="text-[10px] font-bold px-2 py-0.2 rounded text-white uppercase"
                              style={{ backgroundColor: subject.colorCode }}
                            >
                              {subject.code || subject.name.slice(0, 8)}
                            </span>
                          )}

                          <span
                            className={`text-[10px] font-semibold px-2 py-0.2 rounded capitalize ${
                              task.priority === 'high'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : task.priority === 'medium'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {task.priority}
                          </span>

                          <div className="flex items-center gap-1 text-[11px] text-slate-400">
                            <Calendar className="w-3 h-3" />
                            <span>Due {task.dueDate}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(task.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Eisenhower Matrix View */
        <div className="grid grid-cols-2 gap-3 h-[480px]">
          {/* Quadrant 1 */}
          <div className="bg-rose-50/40 dark:bg-rose-950/20 border border-rose-250 dark:border-rose-900/40 rounded-2xl p-3 flex flex-col overflow-y-auto">
            <span className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-2">
              🚨 Q1: Do First
            </span>
            <div className="space-y-1.5 flex-1">
              {q1Tasks.length === 0 ? (
                <div className="text-[9px] text-slate-400 italic">No urgent tasks</div>
              ) : (
                q1Tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => handleToggle(t.id, t.completed)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
                      t.completed
                        ? 'bg-slate-100/50 dark:bg-slate-800/50 border-slate-200 line-through text-slate-400'
                        : 'bg-white dark:bg-slate-800 border-rose-200/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                    <span className="truncate flex-1">{t.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quadrant 2 */}
          <div className="bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-250 dark:border-indigo-900/40 rounded-2xl p-3 flex flex-col overflow-y-auto">
            <span className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-2">
              📅 Q2: Schedule
            </span>
            <div className="space-y-1.5 flex-1">
              {q2Tasks.length === 0 ? (
                <div className="text-[9px] text-slate-400 italic">No long-term tasks</div>
              ) : (
                q2Tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => handleToggle(t.id, t.completed)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
                      t.completed
                        ? 'bg-slate-100/50 dark:bg-slate-800/50 border-slate-200 line-through text-slate-400'
                        : 'bg-white dark:bg-slate-800 border-indigo-200/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-indigo-500 flex-shrink-0" />
                    <span className="truncate flex-1">{t.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quadrant 3 */}
          <div className="bg-amber-50/40 dark:bg-amber-950/20 border border-amber-250 dark:border-amber-900/40 rounded-2xl p-3 flex flex-col overflow-y-auto">
            <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider mb-2">
              ⚡ Q3: Delegate
            </span>
            <div className="space-y-1.5 flex-1">
              {q3Tasks.length === 0 ? (
                <div className="text-[9px] text-slate-400 italic">No quick tasks</div>
              ) : (
                q3Tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => handleToggle(t.id, t.completed)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
                      t.completed
                        ? 'bg-slate-100/50 dark:bg-slate-800/50 border-slate-200 line-through text-slate-400'
                        : 'bg-white dark:bg-slate-800 border-amber-200/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                    <span className="truncate flex-1">{t.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Quadrant 4 */}
          <div className="bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-250 dark:border-emerald-900/40 rounded-2xl p-3 flex flex-col overflow-y-auto">
            <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider mb-2">
              🗑️ Q4: Eliminate
            </span>
            <div className="space-y-1.5 flex-1">
              {q4Tasks.length === 0 ? (
                <div className="text-[9px] text-slate-400 italic">No backlog tasks</div>
              ) : (
                q4Tasks.map(t => (
                  <div
                    key={t.id}
                    onClick={() => handleToggle(t.id, t.completed)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all flex items-center gap-1.5 ${
                      t.completed
                        ? 'bg-slate-100/50 dark:bg-slate-800/50 border-slate-200 line-through text-slate-400'
                        : 'bg-white dark:bg-slate-800 border-emerald-200/50 dark:border-slate-700'
                    }`}
                  >
                    <div className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
                    <span className="truncate flex-1">{t.title}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Task Bottom Sheet */}
      {isBottomSheetOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex justify-center items-end animate-in fade-in">
          <div className="w-full max-w-lg bg-white dark:bg-slate-800 rounded-t-3xl p-6 shadow-2xl border-t border-slate-200 dark:border-slate-700 animate-in slide-in-from-bottom">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800 dark:text-white">Create Study Task</h3>
              <button onClick={() => setIsBottomSheetOpen(false)} className="p-2 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Task Description</label>
                <input
                  type="text"
                  placeholder="e.g. Read Chapter 4 & finish problem set"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white font-medium text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Course</label>
                  <select
                    value={formSubjectId}
                    onChange={e => setFormSubjectId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  >
                    {subjects.map(sub => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={e => setFormPriority(e.target.value as 'low' | 'medium' | 'high')}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white capitalize"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">Due Date</label>
                <input
                  type="date"
                  value={formDueDate}
                  onChange={e => setFormDueDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full h-12 mt-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-500/30"
              >
                Add Assignment
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
