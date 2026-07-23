/**
 * AndroidManifest.xml Snippet for StudyMatrix Android Application
 * Required permissions for Android 12, 13 & 14+ Exact Alarms & Full-Screen Overlay
 */

export const ANDROID_MANIFEST_SNIPPET = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="com.studymatrix.app">

    <!-- Android 12+ (API 31+) Exact Alarm Scheduling -->
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <!-- Android 14+ (API 34+) Exact Alarm Usage -->
    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />

    <!-- Android 13+ (API 33+) Runtime Notification Permission -->
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <!-- Full-Screen Alarm Alert Overlay (Draw over other apps) -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.USE_FULL_SCREEN_INTENT" />

    <!-- Reschedule Alarms Automatically after Device Reboot -->
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <!-- Keep CPU Awake for High Priority Alarm Ringing & Haptics -->
    <uses-permission android:name="android.permission.WAKE_LOCK" />

    <!-- Internet for Class Links & Materials -->
    <uses-permission android:name="android.permission.INTERNET" />

    <application
        android:name=".StudyMatrixApplication"
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@style/Theme.StudyMatrix">

        <!-- Full-Screen Alarm Activity -->
        <activity
            android:name=".ui.alarm.FullScreenAlarmActivity"
            android:excludeFromRecents="true"
            android:launchMode="singleInstance"
            android:showOnLockScreen="true"
            android:turnScreenOn="true"
            android:exported="false" />

        <!-- Alarm Receiver for Exact Alarms -->
        <receiver
            android:name=".receiver.AlarmReceiver"
            android:enabled="true"
            android:exported="false">
            <intent-filter>
                <action android:name="com.studymatrix.TRIGGER_ALARM" />
            </intent-filter>
        </receiver>

        <!-- Boot Completed Receiver to Reschedule Alarms -->
        <receiver
            android:name=".receiver.BootReceiver"
            android:enabled="true"
            android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
            </intent-filter>
        </receiver>

    </application>
</manifest>`;
