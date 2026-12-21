import React, { useEffect, useState } from 'react';
import { Clock, Calendar, Globe, Cpu, User } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../components/LanguageDropdown';

/**
 * Computes approximate Indian lunar Paksha / Tithi & Hindu season cleanly on client.
 */
function getIndianPanchangSummary(date: Date): {
  istTime: string;
  istDate: string;
  season: string;
  tithiApprox: string;
} {
  const istTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(date);

  const istDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);

  // Reference New Moon: 2024-01-11 11:57 UTC, synodic month ~29.53059 days
  const synodicDays = 29.53058867;
  const refNewMoon = Date.UTC(2024, 0, 11, 11, 57, 0);
  const diffDays = (date.getTime() - refNewMoon) / 86400000;
  const lunarAge = ((diffDays % synodicDays) + synodicDays) % synodicDays;
  const tithiIndex = Math.floor((lunarAge / synodicDays) * 30) + 1;
  const paksha = tithiIndex <= 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const dayInPaksha = tithiIndex <= 15 ? tithiIndex : tithiIndex - 15;
  const tithiNames = [
    'Pratipada', 'Dwitiya', 'Tritiya', 'Chaturthi', 'Panchami',
    'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
    'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi',
    tithiIndex <= 15 ? 'Purnima' : 'Amavasya',
  ];
  const tithiApprox = `${paksha} • ${tithiNames[Math.max(0, Math.min(14, dayInPaksha - 1))]}`;

  const month = date.getMonth() + 1;
  const season =
    month >= 3 && month <= 4
      ? 'Vasanta Ritu (Spring)'
      : month >= 5 && month <= 6
      ? 'Grishma Ritu (Summer)'
      : month >= 7 && month <= 8
      ? 'Varsha Ritu (Monsoon / Shravan)'
      : month >= 9 && month <= 10
      ? 'Sharad Ritu (Autumn)'
      : month >= 11 && month <= 12
      ? 'Hemanta Ritu (Pre-Winter)'
      : 'Shishira Ritu (Winter)';

  return { istTime, istDate, season, tithiApprox };
}

/**
 * About page housing all secondary information moved off the Home screen:
 * Live IST Clock & Indian Panchang, About Vaani AI, Creator & Credits, Technology.
 */
export const About: React.FC = () => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const panchang = getIndianPanchangSummary(now);

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <div>
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.24em] mb-2"
          style={{ color: 'var(--text-muted)' }}
        >
          ABOUT VAANI AI
        </p>
        <h1
          className="font-display-serif text-3xl sm:text-4xl font-semibold"
          style={{ color: 'var(--text-heading)' }}
        >
          Intelligence, Voice &amp; Heritage
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Live IST Clock & Indian Panchang Widget */}
        <div className="rounded-2xl p-6 vaani-surface space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-accent)' }}>
            <Clock className="w-4 h-4" />
            <span>Live IST Clock &amp; Indian Panchang</span>
          </div>

          <div className="text-3xl font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>
            {panchang.istTime} <span className="text-xs font-sans opacity-70">IST</span>
          </div>

          <div className="space-y-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            <p className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--text-accent)' }} />
              <span>{panchang.istDate}</span>
            </p>
            <p>Tithi: <strong style={{ color: 'var(--text-primary)' }}>{panchang.tithiApprox}</strong></p>
            <p>Season: <strong style={{ color: 'var(--text-primary)' }}>{panchang.season}</strong></p>
          </div>
        </div>

        {/* Creator & Credits */}
        <div className="rounded-2xl p-6 vaani-surface space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-accent)' }}>
            <User className="w-4 h-4" />
            <span>Creator &amp; Credits</span>
          </div>

          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Created by Piyush
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            B.Tech AI &amp; Data Science • SGU × NIAT. Designed to combine natural voice interaction,
            instant exam paper solving, exact mathematics, and multilingual accessibility across India.
          </p>
        </div>

        {/* About Vaani AI & Languages */}
        <div className="rounded-2xl p-6 vaani-surface space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-accent)' }}>
            <Globe className="w-4 h-4" />
            <span>Supported Languages (11 Languages)</span>
          </div>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Converse naturally by voice or text across English and 10 Indian languages:
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <span
                key={lang.code}
                className="px-2.5 py-1 rounded-full text-[11px] font-medium border"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {lang.nativeName}
              </span>
            ))}
          </div>
        </div>

        {/* Technology */}
        <div className="rounded-2xl p-6 vaani-surface space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--text-accent)' }}>
            <Cpu className="w-4 h-4" />
            <span>Technology Architecture</span>
          </div>
          <ul className="text-xs space-y-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            <li>• <strong style={{ color: 'var(--text-primary)' }}>Gemini Live API:</strong> Low-latency AudioWorklet 16 kHz PCM streaming with instant barge-in interruption.</li>
            <li>• <strong style={{ color: 'var(--text-primary)' }}>Fast Study Engine:</strong> Client-side image compression, <code>pdfjs-dist</code> text extraction, KaTeX math rendering, and per-question streaming solutions.</li>
            <li>• <strong style={{ color: 'var(--text-primary)' }}>Exact Tools:</strong> Safe <code>mathjs</code> evaluator + smart Google Search grounding toggle.</li>
            <li>• <strong style={{ color: 'var(--text-primary)' }}>Supabase Memory:</strong> Persistent study materials, sessions, and conversation history with Ghost Session privacy.</li>
          </ul>
        </div>
      </div>
    </section>
  );
};
