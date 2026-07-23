import { AppNotification, AlarmConfig } from '../types';

export interface NotificationChannelConfig {
  id: string;
  name: string;
  description: string;
  importance: 'high' | 'max' | 'default';
  sound?: string;
  fullScreenIntent?: boolean;
}

export const NOTIFICATION_CHANNELS: Record<string, NotificationChannelConfig> = {
  REMINDERS: {
    id: 'study-reminders',
    name: 'Study Reminders',
    description: 'Standard push notifications for upcoming study slots & tasks',
    importance: 'high',
    sound: 'default'
  },
  FULL_SCREEN_ALARMS: {
    id: 'full-screen-alarms',
    name: 'Full-Screen Study Alarms',
    description: 'High priority full-screen alerts for mandatory study slots',
    importance: 'max',
    sound: 'alarm_ringtone',
    fullScreenIntent: true
  }
};

class NotificationService {
  private activeAudioContext: AudioContext | null = null;
  private currentOscillator: OscillatorNode | null = null;
  private currentAudioElement: HTMLAudioElement | null = null;
  private isAlarmRinging: boolean = false;

  // Track permissions state
  private exactAlarmGranted: boolean = true;
  private postNotificationGranted: boolean = true;

  public hapticIntensity: 'low' | 'medium' | 'high' = 'medium';
  public isDndActive: boolean = false;

  constructor() {
    this.initChannels();
  }

  public initChannels() {
    console.log('[Android Native Alarm Engine] Initialized Channels:', Object.keys(NOTIFICATION_CHANNELS));
  }

  public checkExactAlarmPermissions(): boolean {
    return this.exactAlarmGranted;
  }

  public requestExactAlarmPermissions(): Promise<boolean> {
    this.exactAlarmGranted = true;
    return Promise.resolve(true);
  }

  public checkNotificationPermissions(): boolean {
    if ('Notification' in window) {
      return Notification.permission === 'granted';
    }
    return this.postNotificationGranted;
  }

  public async requestNotificationPermissions(): Promise<boolean> {
    if ('Notification' in window) {
      const result = await Notification.requestPermission();
      this.postNotificationGranted = result === 'granted';
      return this.postNotificationGranted;
    }
    return true;
  }

  public triggerHapticFeedback(pattern: number[] = [100, 150, 100]) {
    let multiplier = 1;
    if (this.hapticIntensity === 'low') multiplier = 0.5;
    if (this.hapticIntensity === 'high') multiplier = 1.8;
    const scaledPattern = pattern.map(p => p * multiplier);

    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(scaledPattern);
      } catch (e) {
        console.log('Haptics not supported or ignored:', e);
      }
    }
  }

  /**
   * Synthesize alarm ringtone audio using Web Audio API or play custom file
   */
  public playRingtoneSound(ringtoneType: string = 'bell', customAudioData?: string) {
    this.stopRingtoneSound();
    if (this.isDndActive) {
      console.log('[Android Alarm Muted] DND is active');
      return;
    }

    if (ringtoneType === 'custom' && customAudioData) {
      try {
        this.currentAudioElement = new Audio(customAudioData);
        this.currentAudioElement.loop = true;
        this.currentAudioElement.volume = 0.8;
        this.currentAudioElement.play().catch(e => {
          console.error('Custom audio element play failed:', e);
        });
        this.isAlarmRinging = true;
      } catch (err) {
        console.error('Failed to initialize custom audio element:', err);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.activeAudioContext = new AudioCtx();
      const ctx = this.activeAudioContext;
      this.isAlarmRinging = true;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      let freq = 880; // A5
      if (ringtoneType === 'digital') freq = 1046.50; // C6
      if (ringtoneType === 'chime') freq = 523.25;  // C5
      if (ringtoneType === 'gentle') freq = 440;     // A4
      if (ringtoneType === 'epic') freq = 659.25;     // E5

      osc.type = ringtoneType === 'digital' ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      // Pulsing alarm effect
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.3, now);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      this.currentOscillator = osc;

      // Pulse tone every 500ms
      const pulseInterval = setInterval(() => {
        if (!this.isAlarmRinging || !this.activeAudioContext) {
          clearInterval(pulseInterval);
          return;
        }
        if (gain.gain.value > 0) {
          gain.gain.setValueAtTime(0, ctx.currentTime);
        } else {
          gain.gain.setValueAtTime(0.3, ctx.currentTime);
        }
      }, 400);

    } catch (e) {
      console.error('Failed to trigger synthesized ringtone:', e);
    }
  }

  public stopRingtoneSound() {
    this.isAlarmRinging = false;
    
    if (this.currentAudioElement) {
      try {
        this.currentAudioElement.pause();
      } catch (e) {}
      this.currentAudioElement = null;
    }

    if (this.currentOscillator) {
      try {
        this.currentOscillator.stop();
        this.currentOscillator.disconnect();
      } catch (e) {
        // ignore
      }
      this.currentOscillator = null;
    }
    if (this.activeAudioContext) {
      try {
        this.activeAudioContext.close();
      } catch (e) {
        // ignore
      }
      this.activeAudioContext = null;
    }
  }

  public scheduleAlarm(slotId: string, slotTitle: string, time: string, alarmConfig?: AlarmConfig): AppNotification {
    this.triggerHapticFeedback([50, 50, 50]);
    
    const isFullScreen = alarmConfig?.isFullScreenAlarm ?? true;
    const preAlert = alarmConfig?.preAlertMinutes ?? 10;

    console.log(`[AlarmEngine] Scheduled Alarm for Slot "${slotTitle}" (${slotId}) at ${time} with ${preAlert}m pre-alert.`);

    return {
      id: `notif-${Date.now()}`,
      title: isFullScreen ? `⏰ ALARM: ${slotTitle}` : `📚 Reminder: ${slotTitle}`,
      body: `Class starts in ${preAlert} mins (${time}). Tap to open study notes or snooze.`,
      channelId: isFullScreen ? 'full-screen-alarms' : 'study-reminders',
      slotId,
      timestamp: Date.now(),
      read: false,
      isFullScreen
    };
  }
}

export const notificationService = new NotificationService();
