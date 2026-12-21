import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check, Globe } from 'lucide-react';
import type { LanguageCode } from '../types';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English (Default)', nativeName: 'English' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी' },
  { code: 'te', label: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', label: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'bn', label: 'Bengali', nativeName: 'বাংলা' },
  { code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
  { code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'or', label: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
];

interface LanguageDropdownProps {
  value: LanguageCode;
  onChange: (lang: LanguageCode) => void;
  compact?: boolean;
  dropUp?: boolean;
}

/**
 * Compact collapsed language dropdown defaulting to "English (Default)".
 * Reveals the other 10 Indian languages only when clicked.
 */
export const LanguageDropdown: React.FC<LanguageDropdownProps> = ({
  value,
  onChange,
  compact = false,
  dropUp = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selected =
    SUPPORTED_LANGUAGES.find((l) => l.code === value) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex items-center justify-between gap-2.5 rounded-md border vaani-surface cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm min-w-[190px]'
        }`}
        style={{ color: 'var(--text-primary)' }}
      >
        <span className="inline-flex items-center gap-2 truncate font-medium">
          <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-accent)' }} />
          <span className="truncate">{selected.label}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--text-accent)' }}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Choose Language"
          className={`absolute z-50 ${
            dropUp ? 'bottom-full mb-2' : 'top-full mt-2'
          } left-1/2 -translate-x-1/2 w-56 max-h-64 overflow-y-auto rounded-lg border p-1.5 shadow-2xl backdrop-blur-2xl`}
          style={{
            backgroundColor: 'var(--surface-solid)',
            borderColor: 'var(--border)',
          }}
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = selected.code === lang.code;
            return (
              <li key={lang.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(lang.code);
                    setOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer"
                  style={{
                    backgroundColor: isSelected ? 'var(--orb-glow)' : 'transparent',
                    color: isSelected ? 'var(--text-accent)' : 'var(--text-primary)',
                  }}
                >
                  <span className="font-medium">{lang.label}</span>
                  <span className="flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {lang.code !== 'en' && <span>{lang.nativeName}</span>}
                    {isSelected && <Check className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
