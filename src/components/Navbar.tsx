import React, { useState } from 'react';
import { Settings, Menu, X } from 'lucide-react';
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

const VaaniBrainEmblem: React.FC = () => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className="w-6 h-6 shrink-0"
    style={{ color: 'var(--text-accent)' }}
  >
    {/* Tiny royal crown */}
    <path
      d="M9 6.5L11.5 3.5L14 6L16.5 3.5L19 6.5H9Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Stylized brain / neural emblem */}
    <path
      d="M14 9C10.5 9 8 11.4 8 14.5C8 17.6 10.2 20 13.5 20.5V9H14Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path
      d="M14 9C17.5 9 20 11.4 20 14.5C20 17.6 17.8 20 14.5 20.5V9H14Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <path d="M10.5 13H12.5M15.5 13H17.5M10.5 16H12.5M15.5 16H17.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

/**
 * Exact Top Navigation Bar (Single Row, Clean, Balanced):
 * - Left: Theme-colored brain-crown Vaani emblem + bold serif uppercase VAANI AI
 * - Center: Chat · Voices · About
 * - Right: 4 circular theme dots in a dark rounded pill + rectangular Settings button
 */
export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenSettings,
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
      className="sticky top-0 z-40 w-full backdrop-blur-xl border-b transition-colors duration-300"
      style={{
        backgroundColor: 'var(--navbar-bg)',
        borderColor: 'var(--navbar-border)',
      }}
    >
      <div className="max-w-7xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Left: Emblem + VAANI AI */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-2.5 text-left cursor-pointer group shrink-0"
        >
          <VaaniBrainEmblem />
          <span
            className="font-display-serif text-lg sm:text-xl font-semibold tracking-[0.14em] uppercase"
            style={{ color: 'var(--text-accent)' }}
          >
            VAANI AI
          </span>
        </button>

        {/* Center: Chat · Voices · About */}
        <nav className="hidden md:flex items-center gap-3 text-xs sm:text-sm font-medium">
          {navLinks.map((link, idx) => {
            const isActive = currentRoute === link.id;
            return (
              <React.Fragment key={link.id}>
                {idx > 0 && (
                  <span aria-hidden="true" className="text-white/25 select-none">
                    ·
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleNav(link.id)}
                  className="px-2 py-1 transition-colors cursor-pointer"
                  style={{
                    color: isActive ? 'var(--text-accent)' : 'rgba(248, 250, 252, 0.78)',
                  }}
                >
                  {link.label}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Right: 4 circular theme dots in pill + rectangular Settings button */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-2.5 py-1.5"
            role="group"
            aria-label="Color theme switcher"
          >
            {THEME_ORDER.map((id) => {
              const cfg = VAANI_THEMES[id];
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTheme(id)}
                  title={cfg.name}
                  aria-label={`Switch to ${cfg.name} theme`}
                  aria-pressed={active}
                  className={`w-3.5 h-3.5 rounded-full transition-transform cursor-pointer ${
                    active ? 'scale-110 ring-2 ring-white/85 ring-offset-2 ring-offset-black/70' : 'opacity-75 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{ backgroundColor: cfg.dotColor }}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Settings"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
            <span className="hidden sm:inline">Settings</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="md:hidden inline-flex items-center justify-center rounded-md border border-white/15 bg-white/5 p-1.5 text-slate-200 cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-t px-4 py-3 flex items-center justify-around gap-2"
          style={{ borderColor: 'var(--navbar-border)', backgroundColor: 'var(--navbar-bg)' }}
        >
          {navLinks.map((link) => {
            const isActive = currentRoute === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer"
                style={{
                  color: isActive ? 'var(--text-accent)' : 'var(--text-primary)',
                  backgroundColor: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
                }}
              >
                {link.label}
              </button>
            );
          })}
        </div>
      )}
    </header>
  );
};
