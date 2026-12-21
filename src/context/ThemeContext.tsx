import React, { createContext, useContext, useEffect, useState } from 'react';

export type VaaniThemeId = 'plum' | 'emerald' | 'sapphire' | 'pearl';

export interface ThemeConfig {
  id: VaaniThemeId;
  name: string;
  subtitle: string;
  isLight: boolean;
  bgStart: string;
  bgEnd: string;
  surface: string;
  surfaceSolid: string;
  border: string;
  textPrimary: string;
  textHeading: string;
  textAccent: string;
  textMuted: string;
  orbStops: [string, string, string];
  orbGlow: string;
  buttonBg: string;
  buttonText: string;
  buttonHover: string;
  linework: string;
  dotColor: string;
}

export const VAANI_THEMES: Record<VaaniThemeId, ThemeConfig> = {
  plum: {
    id: 'plum',
    name: 'Deep Plum & Rose-Gold',
    subtitle: 'Warm obsidian plum with rose-gold radiance',
    isLight: false,
    bgStart: '#0C030E',
    bgEnd: '#16071B',
    surface: 'rgba(22, 9, 29, 0.55)',
    surfaceSolid: '#16091D',
    border: 'rgba(244, 162, 97, 0.20)',
    textPrimary: '#F8FAFC',
    textHeading: '#F4A261',
    textAccent: '#F4A261',
    textMuted: 'rgba(226, 149, 120, 0.70)',
    orbStops: ['#C084FC', '#F4A261', '#FF80B5'],
    orbGlow: 'rgba(244, 162, 97, 0.28)',
    buttonBg: '#F4A261',
    buttonText: '#100612',
    buttonHover: '#E29578',
    linework: 'rgba(244, 162, 97, 0.14)',
    dotColor: '#F4A261',
  },
  emerald: {
    id: 'emerald',
    name: 'Deep Emerald & Champagne Gold',
    subtitle: 'Dark forest jade with champagne gold accents',
    isLight: false,
    bgStart: '#04100D',
    bgEnd: '#0A1C16',
    surface: 'rgba(6, 26, 20, 0.55)',
    surfaceSolid: '#061A14',
    border: 'rgba(229, 193, 88, 0.20)',
    textPrimary: '#F8FAFC',
    textHeading: '#E5C158',
    textAccent: '#E5C158',
    textMuted: 'rgba(212, 175, 55, 0.70)',
    orbStops: ['#10B981', '#34D399', '#E5C158'],
    orbGlow: 'rgba(16, 185, 129, 0.28)',
    buttonBg: '#E5C158',
    buttonText: '#05130F',
    buttonHover: '#D4AF37',
    linework: 'rgba(229, 193, 88, 0.14)',
    dotColor: '#10B981',
  },
  sapphire: {
    id: 'sapphire',
    name: 'Midnight Sapphire & Ice Silver',
    subtitle: 'Deep celestial navy with electric cyan shimmer',
    isLight: false,
    bgStart: '#070A1A',
    bgEnd: '#0E1632',
    surface: 'rgba(11, 20, 47, 0.55)',
    surfaceSolid: '#0B142F',
    border: 'rgba(56, 189, 248, 0.22)',
    textPrimary: '#F1F5F9',
    textHeading: '#E2E8F0',
    textAccent: '#38BDF8',
    textMuted: 'rgba(226, 232, 240, 0.70)',
    orbStops: ['#00F0FF', '#38BDF8', '#1D4ED8'],
    orbGlow: 'rgba(56, 189, 248, 0.28)',
    buttonBg: '#BAE6FD',
    buttonText: '#0A1024',
    buttonHover: '#7DD3FC',
    linework: 'rgba(148, 163, 184, 0.16)',
    dotColor: '#38BDF8',
  },
  pearl: {
    id: 'pearl',
    name: 'Arctic Pearl & Royal Cobalt',
    subtitle: 'Crisp icy daylight with royal cobalt contrast',
    isLight: true,
    bgStart: '#F8FAFC',
    bgEnd: '#EFF6FF',
    surface: 'rgba(255, 255, 255, 0.85)',
    surfaceSolid: '#FFFFFF',
    border: 'rgba(30, 64, 175, 0.16)',
    textPrimary: '#0F172A',
    textHeading: '#1E3A8A',
    textAccent: '#1E40AF',
    textMuted: 'rgba(15, 23, 42, 0.65)',
    orbStops: ['#1E40AF', '#38BDF8', '#FDE68A'],
    orbGlow: 'rgba(56, 189, 248, 0.25)',
    buttonBg: '#1E40AF',
    buttonText: '#FFFFFF',
    buttonHover: '#1E3A8A',
    linework: 'rgba(100, 116, 139, 0.16)',
    dotColor: '#1E40AF',
  },
};

export const THEME_ORDER: VaaniThemeId[] = ['plum', 'emerald', 'sapphire', 'pearl'];
const THEME_STORAGE_KEY = 'vaani-theme';

interface ThemeContextValue {
  theme: VaaniThemeId;
  themeConfig: ThemeConfig;
  setTheme: (theme: VaaniThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function isValidTheme(val: unknown): val is VaaniThemeId {
  return val === 'plum' || val === 'emerald' || val === 'sapphire' || val === 'pearl';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<VaaniThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return isValidTheme(saved) ? saved : 'plum';
    } catch {
      return 'plum';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme !== 'pearl');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  const setTheme = (next: VaaniThemeId) => {
    setThemeState(next);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        themeConfig: VAANI_THEMES[theme],
        setTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
