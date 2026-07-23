import { Subject, TimetableSlot, AlarmConfig, StudyTask, ActivityLog, UserStats, AppNotification } from '../types';

const STORAGE_KEYS = {
  SUBJECTS: 'studymatrix_subjects_v2',
  SLOTS: 'studymatrix_slots_v2',
  ALARMS: 'studymatrix_alarms_v2',
  TASKS: 'studymatrix_tasks_v2',
  LOGS: 'studymatrix_logs_v2',
  STATS: 'studymatrix_stats_v2',
  NOTIFICATIONS: 'studymatrix_notifications_v2',
};

// Initial Seed Data for Student Productivity
const DEFAULT_SUBJECTS: Subject[] = [];
const DEFAULT_SLOTS: TimetableSlot[] = [];
const DEFAULT_ALARMS: AlarmConfig[] = [];
const DEFAULT_TASKS: StudyTask[] = [];
const DEFAULT_LOGS: ActivityLog[] = [];

/**
 * Storage Service - Synchronous, zero-latency local persistence layer
 */
class StorageService {
  private getItem<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.error(`Error reading key ${key} from storage:`, e);
      return defaultValue;
    }
  }

  private setItem<T>(key: string, value: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.error(`Error writing key ${key} to storage:`, e);
    }
  }

  // --- SUBJECTS CRUD ---
  getSubjects(): Subject[] {
    const list = this.getItem<Subject[]>(STORAGE_KEYS.SUBJECTS, []);
    if (list.length === 0) {
      this.saveSubjects(DEFAULT_SUBJECTS);
      return DEFAULT_SUBJECTS;
    }
    return list;
  }

  saveSubjects(subjects: Subject[]): void {
    this.setItem(STORAGE_KEYS.SUBJECTS, subjects);
  }

  addSubject(subject: Omit<Subject, 'id'>): Subject {
    const subjects = this.getSubjects();
    const newSub: Subject = { ...subject, id: `sub-${Date.now()}` };
    subjects.push(newSub);
    this.saveSubjects(subjects);
    return newSub;
  }

  updateSubject(subject: Subject): void {
    const subjects = this.getSubjects().map(s => s.id === subject.id ? subject : s);
    this.saveSubjects(subjects);
  }

  deleteSubject(id: string): void {
    const subjects = this.getSubjects().filter(s => s.id !== id);
    this.saveSubjects(subjects);
  }

  // --- TIMETABLE SLOTS CRUD ---
  getSlots(): TimetableSlot[] {
    const list = this.getItem<TimetableSlot[]>(STORAGE_KEYS.SLOTS, []);
    if (list.length === 0) {
      this.saveSlots(DEFAULT_SLOTS);
      return DEFAULT_SLOTS;
    }
    return list;
  }

  saveSlots(slots: TimetableSlot[]): void {
    this.setItem(STORAGE_KEYS.SLOTS, slots);
  }

  addSlot(slot: Omit<TimetableSlot, 'id'>): TimetableSlot {
    const slots = this.getSlots();
    const newSlot: TimetableSlot = { ...slot, id: `slot-${Date.now()}` };
    slots.push(newSlot);
    this.saveSlots(slots);

    // Create default alarm config for slot
    this.addOrUpdateAlarmConfig({
      slotId: newSlot.id,
      preAlertMinutes: 10,
      isFullScreenAlarm: true,
      ringtone: 'bell',
      enabled: true
    });

    return newSlot;
  }

  updateSlot(slot: TimetableSlot): void {
    const slots = this.getSlots().map(s => s.id === slot.id ? slot : s);
    this.saveSlots(slots);
  }

  deleteSlot(id: string): void {
    const slots = this.getSlots().filter(s => s.id !== id);
    this.saveSlots(slots);
    this.deleteAlarmConfig(id);
  }

  // --- ALARM CONFIG CRUD ---
  getAlarms(): AlarmConfig[] {
    const list = this.getItem<AlarmConfig[]>(STORAGE_KEYS.ALARMS, []);
    if (list.length === 0) {
      this.saveAlarms(DEFAULT_ALARMS);
      return DEFAULT_ALARMS;
    }
    return list;
  }

  saveAlarms(alarms: AlarmConfig[]): void {
    this.setItem(STORAGE_KEYS.ALARMS, alarms);
  }

  getAlarmBySlotId(slotId: string): AlarmConfig | undefined {
    return this.getAlarms().find(a => a.slotId === slotId);
  }

  addOrUpdateAlarmConfig(config: AlarmConfig): void {
    const alarms = this.getAlarms();
    const index = alarms.findIndex(a => a.slotId === config.slotId);
    if (index >= 0) {
      alarms[index] = config;
    } else {
      alarms.push(config);
    }
    this.saveAlarms(alarms);
  }

  deleteAlarmConfig(slotId: string): void {
    const alarms = this.getAlarms().filter(a => a.slotId !== slotId);
    this.saveAlarms(alarms);
  }

  // --- STUDY TASKS CRUD ---
  getTasks(): StudyTask[] {
    const list = this.getItem<StudyTask[]>(STORAGE_KEYS.TASKS, []);
    if (list.length === 0) {
      this.saveTasks(DEFAULT_TASKS);
      return DEFAULT_TASKS;
    }
    return list;
  }

  saveTasks(tasks: StudyTask[]): void {
    this.setItem(STORAGE_KEYS.TASKS, tasks);
  }

  addTask(task: Omit<StudyTask, 'id'>): StudyTask {
    const tasks = this.getTasks();
    const newTask: StudyTask = { ...task, id: `task-${Date.now()}` };
    tasks.push(newTask);
    this.saveTasks(tasks);
    return newTask;
  }

  toggleTaskCompleted(id: string): void {
    const tasks = this.getTasks().map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    this.saveTasks(tasks);
  }

  deleteTask(id: string): void {
    const tasks = this.getTasks().filter(t => t.id !== id);
    this.saveTasks(tasks);
  }

  // --- ACTIVITY LOGS CRUD ---
  getLogs(): ActivityLog[] {
    const list = this.getItem<ActivityLog[]>(STORAGE_KEYS.LOGS, []);
    if (list.length === 0) {
      this.saveLogs(DEFAULT_LOGS);
      return DEFAULT_LOGS;
    }
    return list;
  }

  saveLogs(logs: ActivityLog[]): void {
    this.setItem(STORAGE_KEYS.LOGS, logs);
  }

  addLog(log: Omit<ActivityLog, 'id' | 'timestamp'>): ActivityLog {
    const logs = this.getLogs();
    const newLog: ActivityLog = {
      ...log,
      id: `log-${Date.now()}`,
      timestamp: Date.now()
    };
    logs.unshift(newLog); // Newest first
    this.saveLogs(logs);
    return newLog;
  }

  // --- USER PROFILE / STATS ---
  getUserStats(): UserStats {
    return this.getItem<UserStats>(STORAGE_KEYS.STATS, {
      xp: 0,
      level: 1,
      streak: 0,
    });
  }

  saveUserStats(stats: UserStats): void {
    this.setItem(STORAGE_KEYS.STATS, stats);
  }

  rewardXP(amount: number): { stats: UserStats; levelUp: boolean } {
    const stats = this.getUserStats();
    
    // Check/update streak
    const today = new Date().toISOString().split('T')[0];
    if (stats.lastActiveDate !== today) {
      if (stats.lastActiveDate) {
        const lastDate = new Date(stats.lastActiveDate);
        const diffTime = Math.abs(new Date(today).getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          stats.streak += 1;
        } else if (diffDays > 1) {
          stats.streak = 1;
        }
      } else {
        stats.streak = 1;
      }
      stats.lastActiveDate = today;
    }

    stats.xp += amount;
    
    // Level up math
    const xpNeededForNextLevel = stats.level * 1000;
    let levelUp = false;
    if (stats.xp >= xpNeededForNextLevel) {
      stats.xp -= xpNeededForNextLevel;
      stats.level += 1;
      levelUp = true;
    }

    this.saveUserStats(stats);
    return { stats, levelUp };
  }

  public getNotifications(): AppNotification[] {
    const data = localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    return data ? JSON.parse(data) : [];
  }

  public addNotification(notif: AppNotification): AppNotification[] {
    const list = this.getNotifications();
    list.unshift(notif);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(list.slice(0, 50)));
    return list;
  }

  public clearNotifications() {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
  }
}

export const storageService = new StorageService();
