import React, { useState } from 'react';
import { Settings, Menu, X, EyeOff, Command } from 'lucide-react';
import { THEME_ORDER, useTheme, VAANI_THEMES } from '../context/ThemeContext';

export type AppRoute = 'home' | 'chat' | 'voices' | 'about' | 'os';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette?: () => void;
  ghostMode?: boolean;
  onToggleGhost?: () => void;
}

/**
 * Sticky single-row navigation bar:
 * - Left: Minimal Vaani icon + clean wordmark VAANI AI
 * - Center: 3 clean links (Chat • Voices • About)
 * - Right: 4 circular theme color dots + Command Palette (Ctrl+K) + Ghost toggle + Settings
 */
export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenSettings,
  onOpenCommandPalette,
  ghostMode = false,
  onToggleGhost,
}) => {
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: Array<{ id: AppRoute; label: string }> = [
    { id: 'chat', label: 'Chat' },
    { id: 'voices', label: 'Voices' },
    { id: 'about', label: 'About' },
  ];

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <header
      className="sticky top-0 z-40 w-full backdrop-blur-xl border-b theme-transition"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Left: Minimal Vaani icon + wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 focus:outline-none cursor-pointer group"
          aria-label="Go to Vaani AI Home"
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center border transition-transform group-hover:scale-105"
            style={{
              borderColor: 'var(--text-accent)',
              backgroundColor: 'var(--orb-glow)',
            }}
          >
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: 'var(--text-accent)' }}
            />
          </span>
          <span
            className="text-sm sm:text-base font-semibold tracking-[0.18em] uppercase"
            style={{ color: 'var(--text-primary)' }}
          >
            VAANI AI
          </span>
        </button>

        {/* Center: Exactly 3 clean links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7">
          {navLinks.map((link) => {
            const active = currentRoute === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="text-sm font-medium transition-opacity cursor-pointer relative py-1"
                style={{
                  color: active ? 'var(--text-accent)' : 'var(--text-primary)',
                  opacity: active ? 1 : 0.78,
                }}
              >
                {link.label}
                {active && (
                  <span
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--text-accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: 4 circular theme dots + optional quick OS/Ghost + Settings */}
        <div className="flex items-center gap-2">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Open Command Palette (Ctrl+K)"
              aria-label="Open Command Palette"
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium cursor-pointer transition-opacity hover:opacity-100 opacity-80"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--surface)',
              }}
            >
              <Command className="w-3 h-3" style={{ color: 'var(--text-accent)' }} />
              <span>Ctrl+K</span>
            </button>
          )}

          {onToggleGhost && (
            <button
              type="button"
              onClick={onToggleGhost}
              title={ghostMode ? 'Ghost Session ON (no Supabase persistence)' : 'Enable Ghost Session'}
              aria-label="Toggle Ghost Session"
              aria-pressed={ghostMode}
              className="p-2 rounded-full border transition-all cursor-pointer"
              style={{
                borderColor: ghostMode ? 'var(--text-accent)' : 'var(--border)',
                backgroundColor: ghostMode ? 'var(--orb-glow)' : 'var(--surface)',
                color: ghostMode ? 'var(--text-accent)' : 'var(--text-primary)',
              }}
            >
              <EyeOff className="w-3.5 h-3.5" />
            </button>
          )}

          {/* 4 Theme Switcher Dots */}
          <div
            role="group"
            aria-label="Color theme switcher"
            className="flex items-center gap-1.5 px-2 py-1 rounded-full border"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
            }}
          >
            {THEME_ORDER.map((id) => {
              const cfg = VAANI_THEMES[id];
              const isActive = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  title={cfg.name}
                  aria-label={`Switch theme to ${cfg.name}`}
                  aria-pressed={isActive}
                  className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                    isActive ? 'scale-110 ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: cfg.dotColor,
                    boxShadow: isActive ? `0 0 0 2px var(--surface-solid)` : undefined,
                  }}
                />
              );
            })}
          </div>

          {/* Settings button */}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Settings"
            aria-label="Open Settings"
            className="p-2 rounded-full border transition-colors cursor-pointer"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 rounded-full border cursor-pointer"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
            }}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-t px-4 py-3 flex flex-col gap-2"
          style={{
            backgroundColor: 'var(--surface-solid)',
            borderColor: 'var(--border)',
          }}
        >
          {navLinks.map((link) => {
            const active = currentRoute === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="text-left px-3 py-2 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--orb-glow)' : 'transparent',
                  color: active ? 'var(--text-accent)' : 'var(--text-primary)',
                }}
              >
                {link.label}
              </button>
            );
          })}
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenCommandPalette();
              }}
              className="text-left px-3 py-2 rounded-xl text-sm font-medium cursor-pointer flex items-center gap-2"
              style={{ color: 'var(--text-accent)' }}
            >
              <Command className="w-4 h-4" />
              <span>Modes & Command Palette</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
};
