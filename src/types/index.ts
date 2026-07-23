export type DayOfWeek = 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';

export type SlotType = 'lecture' | 'lab' | 'tutorial' | 'study' | 'exam' | 'other';

export interface Subject {
  id: string;
  name: string;
  colorCode: string; // Hex color code
  teacherName: string;
  code?: string;
}

export interface TimetableSlot {
  id: string;
  subjectId: string;
  days: DayOfWeek[];
  startTime: string; // HH:mm (24h)
  endTime: string;   // HH:mm (24h)
  type: SlotType;
  room?: string;
  link?: string;
  notes?: string;
}

export interface AlarmConfig {
  slotId: string;
  preAlertMinutes: number; // e.g. 5, 10, 15, 30
  isFullScreenAlarm: boolean; // Triggers full-screen alert overlay
  ringtone: string; // 'bell' | 'digital' | 'chime' | 'gentle' | 'epic' | 'custom'
  customAudioData?: string; // Base64 data URL
  enabled: boolean;
  challengeType?: 'none' | 'math' | 'shake';
}

export interface StudyTask {
  id: string;
  title: string;
  subjectId: string;
  priority: 'low' | 'medium' | 'high';
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export type ActivityStatus = 'completed' | 'skipped' | 'snoozed';

export interface ActivityLog {
  id: string;
  slotId: string;
  status: ActivityStatus;
  durationMinutes: number;
  timestamp: number; // EPOCH timestamp
  notes?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  channelId: 'study-reminders' | 'full-screen-alarms';
  slotId?: string;
  timestamp: number;
  read: boolean;
  isFullScreen?: boolean;
}

export interface UserStats {
  xp: number;
  level: number;
  streak: number;
  lastActiveDate?: string; // YYYY-MM-DD
}
