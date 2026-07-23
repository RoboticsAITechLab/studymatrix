import React, { useState } from 'react';
import { ANDROID_MANIFEST_SNIPPET } from '../docs/AndroidManifestSnippet';
import { M3Colors, SubjectPalette } from '../theme/designSystem';
import { X, Code, ShieldCheck, Cpu, Copy, Check } from 'lucide-react';

interface TechStackModalProps {
  onClose: () => void;
}

export const TechStackModal: React.FC<TechStackModalProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'stack' | 'manifest' | 'tokens'>('stack');
  const [copied, setCopied] = useState(false);

  const copyManifest = () => {
    navigator.clipboard.writeText(ANDROID_MANIFEST_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
      <div className="w-full max-w-lg bg-slate-900 text-slate-100 rounded-3xl p-5 shadow-2xl border border-slate-800 flex flex-col max-h-[85vh]">
        {/* Modal Header */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-400" />
            <h3 className="text-base font-bold text-white">Phase 1 Technical Specifications</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spec Tabs */}
        <div className="flex gap-1 p-1 bg-slate-800/80 rounded-xl mb-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('stack')}
            className={`flex-1 py-2 rounded-lg transition-all ${
              activeTab === 'stack' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Tech Stack & Architecture
          </button>
          <button
            onClick={() => setActiveTab('manifest')}
            className={`flex-1 py-2 rounded-lg transition-all ${
              activeTab === 'manifest' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            AndroidManifest.xml
          </button>
          <button
            onClick={() => setActiveTab('tokens')}
            className={`flex-1 py-2 rounded-lg transition-all ${
              activeTab === 'tokens' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            M3 Design Tokens
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="flex-1 overflow-y-auto text-xs space-y-4 pr-1">
          {activeTab === 'stack' && (
            <div className="space-y-3">
              <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
                <h4 className="font-bold text-indigo-300 flex items-center gap-1.5">
                  <Code className="w-4 h-4" /> Core Framework & UI
                </h4>
                <p className="text-slate-300">
                  <strong>Kotlin 2.0+ & Jetpack Compose (M3)</strong>. Zero XML layout overhead, ultra-fast recomposition, declarative state management via <code className="text-indigo-300">StateFlow</code> and <code className="text-indigo-300">collectAsStateWithLifecycle()</code>.
                </p>
              </div>

              <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
                <h4 className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Alarm & Background Processing Engine
                </h4>
                <p className="text-slate-300">
                  <strong>Android AlarmManager (Exact Alarms) + Notifee / WorkManager</strong>. Guarantees 0ms drift pre-alerts on Android 12/13/14+ using <code className="text-emerald-300">SCHEDULE_EXACT_ALARM</code> and <code className="text-emerald-300">USE_FULL_SCREEN_INTENT</code> for wake-lock lockscreen alarms.
                </p>
              </div>

              <div className="p-3 bg-slate-800/60 rounded-2xl border border-slate-700/60 space-y-1">
                <h4 className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4" /> Offline Storage Engine
                </h4>
                <p className="text-slate-300">
                  <strong>Room Database (SQLite + KSP) / IndexedDB / MMKV</strong>. Offline-first, reactive live flow updates with zero battery drain and sub-millisecond query execution.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'manifest' && (
            <div className="relative">
              <button
                onClick={copyManifest}
                className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] flex items-center gap-1 shadow"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy XML'}</span>
              </button>
              <pre className="p-3 bg-slate-950 text-emerald-400 font-mono text-[11px] rounded-2xl overflow-x-auto border border-slate-800 leading-relaxed">
                {ANDROID_MANIFEST_SNIPPET}
              </pre>
            </div>
          )}

          {activeTab === 'tokens' && (
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-slate-300 mb-2">Subject Color Tokens</h4>
                <div className="grid grid-cols-2 gap-2">
                  {SubjectPalette.map(color => (
                    <div key={color.hex} className="flex items-center gap-2 p-2 bg-slate-800 rounded-xl border border-slate-700">
                      <div className="w-5 h-5 rounded-full" style={{ backgroundColor: color.hex }} />
                      <div>
                        <span className="font-bold text-white block">{color.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{color.hex}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-slate-300 mb-2">Material Design 3 Palette</h4>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 bg-indigo-600 text-white font-bold rounded-xl">Primary: {M3Colors.light.primary}</div>
                  <div className="p-2 bg-sky-500 text-white font-bold rounded-xl">Secondary: {M3Colors.light.secondary}</div>
                  <div className="p-2 bg-emerald-500 text-white font-bold rounded-xl">Tertiary: {M3Colors.light.tertiary}</div>
                  <div className="p-2 bg-slate-800 text-slate-200 font-bold rounded-xl">Surface: {M3Colors.dark.surface}</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
