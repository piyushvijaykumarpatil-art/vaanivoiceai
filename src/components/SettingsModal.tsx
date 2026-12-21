import React, { useEffect, useState } from 'react';
import { Check, Database, Globe, Palette, Sliders, Volume2, X } from 'lucide-react';
import type { LanguageCode, UserSettings } from '../types';
import { THEME_ORDER, VAANI_THEMES, useTheme } from '../context/ThemeContext';
import { LanguageDropdown } from './LanguageDropdown';
import { DatabaseStudio } from './Database/DatabaseStudio';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (newSettings: Partial<UserSettings>) => void;
  hasServerKey: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
  hasServerKey,
}) => {
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'general' | 'voice' | 'database'>('general');
  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSaveSettings(localSettings);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        style={{
          background: 'var(--surface-solid)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-primary)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
            <h2 className="text-base font-semibold">Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div
          className="flex items-center gap-2 px-6 py-2.5 border-b"
          style={{ borderColor: 'var(--border)' }}
        >
          {[
            { id: 'general' as const, label: 'Appearance & Language', icon: Palette },
            { id: 'voice' as const, label: 'Voice Controls', icon: Volume2 },
            { id: 'database' as const, label: 'Database & Memory', icon: Database },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer"
                style={
                  active
                    ? {
                        background: 'var(--btn-bg)',
                        color: 'var(--btn-text)',
                        borderColor: 'var(--btn-bg)',
                      }
                    : {
                        background: 'transparent',
                        color: 'var(--text-muted)',
                        borderColor: 'var(--border)',
                      }
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'general' && (
            <>
              {/* 4-Theme Selector */}
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  Color Theme
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {THEME_ORDER.map((id) => {
                    const t = VAANI_THEMES[id];
                    const selected = theme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setTheme(id)}
                        className="p-3.5 rounded-xl border text-left transition-all cursor-pointer"
                        style={{
                          background: 'var(--surface)',
                          borderColor: selected ? 'var(--text-accent)' : 'var(--border)',
                        }}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-4 h-4 rounded-full border"
                              style={{
                                background: t.dotColor,
                                borderColor: 'rgba(255,255,255,0.25)',
                              }}
                            />
                            <span className="text-sm font-medium">{t.name}</span>
                          </div>
                          {selected && (
                            <Check className="w-4 h-4" style={{ color: 'var(--text-accent)' }} />
                          )}
                        </div>
                        <div
                          className="h-2 w-full rounded-full"
                          style={{
                            background: `linear-gradient(90deg, ${t.orbStops[0]}, ${t.orbStops[1]}, ${t.orbStops[2]})`,
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Language */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                  <Globe className="w-3.5 h-3.5" />
                  <span>Default Language</span>
                </div>
                <LanguageDropdown
                  value={localSettings.language}
                  onChange={(lang: LanguageCode) =>
                    setLocalSettings({ ...localSettings, language: lang })
                  }
                />
              </div>
            </>
          )}

          {activeTab === 'voice' && (
            <div className="space-y-5">
              {/* Auto-play replies */}
              <div
                className="p-4 rounded-xl border flex items-center justify-between gap-4"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
              >
                <div>
                  <div className="text-sm font-medium">Auto-play Voice Replies</div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    Automatically speak Vaani’s responses when not in silent text mode.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setLocalSettings({
                      ...localSettings,
                      autoPlayReplies: !(localSettings.autoPlayReplies ?? true),
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                  style={
                    (localSettings.autoPlayReplies ?? true)
                      ? { background: 'var(--btn-bg)', color: 'var(--btn-text)', borderColor: 'var(--btn-bg)' }
                      : { borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }
                  }
                >
                  {(localSettings.autoPlayReplies ?? true) ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Speech Rate */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Speech Rate</span>
                  <span style={{ color: 'var(--text-accent)' }}>{localSettings.voiceSpeed.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.4}
                  step={0.05}
                  value={localSettings.voiceSpeed}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, voiceSpeed: parseFloat(e.target.value) })
                  }
                  className="w-full accent-current"
                  style={{ color: 'var(--text-accent)' }}
                />
              </div>

              {/* Pitch */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">Voice Pitch</span>
                  <span style={{ color: 'var(--text-accent)' }}>{localSettings.voicePitch.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={localSettings.voicePitch}
                  onChange={(e) =>
                    setLocalSettings({ ...localSettings, voicePitch: parseFloat(e.target.value) })
                  }
                  className="w-full accent-current"
                  style={{ color: 'var(--text-accent)' }}
                />
              </div>

              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Server Gemini API Status: {hasServerKey ? 'Connected' : 'Configure GEMINI_API_KEY on Vercel'}
              </div>
            </div>
          )}

          {activeTab === 'database' && <DatabaseStudio />}
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-end gap-2 px-6 py-4 border-t"
          style={{ borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium border cursor-pointer"
            style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="vaani-btn-primary px-5 py-2 rounded-full text-xs font-semibold cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  );
};
