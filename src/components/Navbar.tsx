import React, { useState } from 'react';
import { Menu, X, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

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
 * Minimal ultra-clean floating top navbar inspired by the reference video:
 * - Left: Crisp geometric uppercase wordmark VAANIAI
 * - Center: Subtle navigation links (Chat, Voices, About, Settings)
 * - Right: Compact glowing white pill CTA ("Start Chat")
 */
export const Navbar: React.FC<NavbarProps> = ({
  currentRoute,
  onNavigate,
  onOpenSettings,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, openAuthModal } = useAuth();

  const navLinks: Array<{ id: AppRoute; label: string }> = [
    { id: 'home', label: 'Overview' },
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
      className="sticky top-0 z-40 w-full backdrop-blur-md md:backdrop-blur-xl border-b transition-colors"
      style={{
        backgroundColor: 'rgba(3, 3, 12, 0.72)',
        borderColor: 'rgba(255, 255, 255, 0.07)',
      }}
    >
      <div className="max-w-7xl mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Left: Clean futuristic uppercase wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-left cursor-pointer shrink-0 flex items-center gap-1"
        >
          <span
            className="text-sm sm:text-base font-bold tracking-[0.22em] text-white uppercase"
            style={{ fontFamily: "'Space Grotesk', sans-serif" }}
          >
            VAANI
          </span>
          <span
            className="text-sm sm:text-base font-light tracking-[0.22em] uppercase"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: 'rgba(255,255,255,0.52)' }}
          >
            AI
          </span>
        </button>

        {/* Center: Clean minimal nav links */}
        <nav className="hidden md:flex items-center gap-7 text-xs sm:text-[13px] font-medium">
          {navLinks.map((link) => {
            const isActive = currentRoute === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="transition-colors cursor-pointer"
                style={{
                  color: isActive ? '#FFFFFF' : 'rgba(226, 232, 255, 0.58)',
                }}
              >
                {link.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenSettings}
            className="transition-colors cursor-pointer text-[rgba(226,232,255,0.58)] hover:text-white"
          >
            Settings
          </button>
        </nav>

        {/* Right: User Sign In + Glowing crisp white pill CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openAuthModal}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-white/85 transition-colors cursor-pointer max-w-[160px]"
            title={user ? `Signed in as ${user.email}` : 'Sign in for private study workspace'}
          >
            <UserIcon className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
            <span className="truncate">{user ? user.email?.split('@')[0] : 'Sign In'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('chat')}
            className="vaani-btn-primary hidden sm:inline-flex items-center justify-center rounded-full px-5 py-2 text-xs font-semibold cursor-pointer"
          >
            Start Chat
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle Menu"
            className="md:hidden inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 p-2 text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="md:hidden border-t px-5 py-4 flex flex-col gap-2"
          style={{ borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(4,4,14,0.96)' }}
        >
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className="text-left px-3 py-2 rounded-lg text-sm font-medium cursor-pointer"
              style={{
                color: currentRoute === link.id ? '#FFFFFF' : 'rgba(226,232,255,0.65)',
                backgroundColor: currentRoute === link.id ? 'rgba(99,102,241,0.18)' : 'transparent',
              }}
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSettings();
            }}
            className="text-left px-3 py-2 rounded-lg text-sm font-medium text-white/70 cursor-pointer"
          >
            Settings
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openAuthModal();
            }}
            className="text-left px-3 py-2 rounded-lg text-sm font-medium text-indigo-300 cursor-pointer"
          >
            {user ? `Account (${user.email?.split('@')[0]})` : 'Sign In / Create Account'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('chat')}
            className="vaani-btn-primary mt-2 rounded-full py-2.5 text-sm font-semibold cursor-pointer"
          >
            Start Chat
          </button>
        </div>
      )}
    </header>
  );
};
