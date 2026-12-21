import React, { createContext, useContext, useEffect, useState } from 'react';

export type VaaniThemeId = 'plum' | 'emerald' | 'amber' | 'mint';

export interface ThemeConfig {
  id: VaaniThemeId;
  name: string;
  subtitle: string;
  bgBase: string;
  nebulaColors: [string, string, string];
  navbarBg: string;
  navbarBorder: string;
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
    subtitle: 'Obsidian plum with warm rose-peach luminescence',
    bgBase: '#0D0614',
    nebulaColors: ['#3B1D5E', '#5B2A86', '#1F1233'],
    navbarBg: 'rgba(18, 10, 26, 0.85)',
    navbarBorder: 'rgba(244, 162, 130, 0.14)',
    surface: 'rgba(18, 10, 26, 0.65)',
    surfaceSolid: '#140B1E',
    border: 'rgba(244, 169, 139, 0.22)',
    textPrimary: '#F8FAFC',
    textHeading: '#F4A98B',
    textAccent: '#F4A98B',
    textMuted: 'rgba(244, 169, 139, 0.68)',
    orbStops: ['#B084F5', '#D98CD8', '#F4A98B'],
    orbGlow: 'rgba(217, 140, 216, 0.28)',
    buttonBg: '#F4A98B',
    buttonText: '#120816',
    buttonHover: '#E89575',
    linework: 'rgba(244, 169, 139, 0.16)',
    dotColor: '#F4A98B',
  },
  emerald: {
    id: 'emerald',
    name: 'Deep Emerald & Champagne Gold',
    subtitle: 'Deep forest jade with champagne gold accents',
    bgBase: '#051310',
    nebulaColors: ['#0E3B2E', '#145340', '#081F1A'],
    navbarBg: 'rgba(6, 22, 18, 0.85)',
    navbarBorder: 'rgba(229, 193, 104, 0.14)',
    surface: 'rgba(6, 22, 18, 0.65)',
    surfaceSolid: '#071B16',
    border: 'rgba(240, 198, 110, 0.22)',
    textPrimary: '#F8FAFC',
    textHeading: '#F0C66E',
    textAccent: '#F0C66E',
    textMuted: 'rgba(240, 198, 110, 0.68)',
    orbStops: ['#5EEAD4', '#2DD4BF', '#F0C66E'],
    orbGlow: 'rgba(45, 212, 191, 0.26)',
    buttonBg: '#F0C66E',
    buttonText: '#061410',
    buttonHover: '#E2B657',
    linework: 'rgba(240, 198, 110, 0.16)',
    dotColor: '#F0C66E',
  },
  amber: {
    id: 'amber',
    name: 'Obsidian & Molten Amber',
    subtitle: 'Obsidian bronze with molten amber-gold radiance',
    bgBase: '#0B0908',
    nebulaColors: ['#3B2814', '#5C3B1A', '#1A120B'],
    navbarBg: 'rgba(15, 12, 10, 0.85)',
    navbarBorder: 'rgba(245, 180, 75, 0.14)',
    surface: 'rgba(18, 13, 9, 0.68)',
    surfaceSolid: '#140F0A',
    border: 'rgba(245, 185, 82, 0.22)',
    textPrimary: '#FAF5F0',
    textHeading: '#F5B952',
    textAccent: '#F5B952',
    textMuted: 'rgba(245, 185, 82, 0.68)',
    orbStops: ['#FBBF24', '#D97706', '#FDE68A'],
    orbGlow: 'rgba(245, 185, 82, 0.28)',
    buttonBg: '#F5B952',
    buttonText: '#120C06',
    buttonHover: '#E5A63E',
    linework: 'rgba(245, 185, 82, 0.16)',
    dotColor: '#F5B952',
  },
  mint: {
    id: 'mint',
    name: 'Midnight Teal & Luminous Mint',
    subtitle: 'Midnight slate-teal with luminous mint glow',
    bgBase: '#07131A',
    nebulaColors: ['#0E3B4A', '#165363', '#091E28'],
    navbarBg: 'rgba(8, 22, 30, 0.85)',
    navbarBorder: 'rgba(110, 231, 183, 0.14)',
    surface: 'rgba(8, 22, 30, 0.65)',
    surfaceSolid: '#091B24',
    border: 'rgba(110, 231, 183, 0.22)',
    textPrimary: '#F1F5F9',
    textHeading: '#6EE7B7',
    textAccent: '#6EE7B7',
    textMuted: 'rgba(186, 230, 253, 0.68)',
    orbStops: ['#5EEAD4', '#6EE7B7', '#BAE6FD'],
    orbGlow: 'rgba(94, 234, 212, 0.26)',
    buttonBg: '#6EE7B7',
    buttonText: '#06151B',
    buttonHover: '#4ADE80',
    linework: 'rgba(110, 231, 183, 0.16)',
    dotColor: '#6EE7B7',
  },
};

export const THEME_ORDER: VaaniThemeId[] = ['plum', 'emerald', 'amber', 'mint'];

interface ThemeContextValue {
  theme: VaaniThemeId;
  themeConfig: ThemeConfig;
  setTheme: (next: VaaniThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = 'vaani-theme';

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<VaaniThemeId>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as VaaniThemeId | null;
      if (saved && saved in VAANI_THEMES) return saved;
    } catch {}
    return 'plum';
  });

  const setTheme = (next: VaaniThemeId) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {}
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, themeConfig: VAANI_THEMES[theme], setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
