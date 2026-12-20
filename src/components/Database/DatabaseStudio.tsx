import React, { useState, useEffect } from 'react';
import { Database, HardDrive, RefreshCw, Download, Upload, CheckCircle2, ShieldCheck, MessageSquare, Brain, MessageCircle, AlertTriangle, Cloud, Zap, Key, Link2, Copy, Check, ArrowRight, Server } from 'lucide-react';
import { fetchDatabaseStats, importDatabaseBackup, DatabaseStatsResponse, getSupabaseConfig, saveSupabaseConfig, testSupabaseConnection, syncAllToSupabase, fetchSupabaseSchema } from '../../services/apiService';

interface DatabaseStudioProps {
  onRefreshAll?: () => void;
}

export const DatabaseStudio: React.FC<DatabaseStudioProps> = ({ onRefreshAll }) => {
  const [stats, setStats] = useState<DatabaseStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'supabase' | 'backup'>('overview');

  // Supabase State
  const [supabaseUrl, setSupabaseUrl] = useState<string>('');
  const [supabaseKey, setSupabaseKey] = useState<string>('');
  const [isSupabaseConnected, setIsSupabaseConnected] = useState<boolean>(false);
  const [isTestingSupabase, setIsTestingSupabase] = useState<boolean>(false);
  const [isSyncingSupabase, setIsSyncingSupabase] = useState<boolean>(false);
  const [copiedSql, setCopiedSql] = useState<boolean>(false);

  const loadAll = async () => {
    setIsLoading(true);
    const [dbStats, supaConfig] = await Promise.all([
      fetchDatabaseStats(),
      getSupabaseConfig(),
    ]);
    setStats(dbStats);
    if (supaConfig.url) setSupabaseUrl(supaConfig.url);
    setIsSupabaseConnected(supaConfig.isConnected);
    setIsLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleExportBackup = () => {
    window.open('/api/db/export', '_blank');
    setActionSuccess('Database backup downloaded successfully!');
    setTimeout(() => setActionSuccess(null), 4000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const ok = await importDatabaseBackup(text);
      if (ok) {
        setActionSuccess('Database backup successfully restored!');
        loadAll();
        if (onRefreshAll) onRefreshAll();
      } else {
        setActionError('Failed to restore backup: Invalid JSON schema');
      }
    } catch (err: any) {
      setActionError('Error reading backup file: ' + err.message);
    }
    setTimeout(() => {
      setActionSuccess(null);
      setActionError(null);
    }, 5000);
  };

  // Supabase Handlers
  const handleTestSupabase = async () => {
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      setActionError('Please enter both Supabase Project URL and Anon/Service Key');
      setTimeout(() => setActionError(null), 4000);
      return;
    }
    setIsTestingSupabase(true);
    const res = await testSupabaseConnection(supabaseUrl.trim(), supabaseKey.trim());
    setIsTestingSupabase(false);

    if (res.success) {
      setActionSuccess(`✅ ${res.message}`);
    } else {
      setActionError(`❌ ${res.message}`);
    }
    setTimeout(() => {
      setActionSuccess(null);
      setActionError(null);
    }, 6000);
  };

  const handleSaveSupabase = async () => {
    if (!supabaseUrl.trim() || !supabaseKey.trim()) {
      setActionError('Please provide both Project URL and Anon Key');
      setTimeout(() => setActionError(null), 4000);
      return;
    }

    setIsLoading(true);
    const res = await saveSupabaseConfig(supabaseUrl.trim(), supabaseKey.trim());
    setIsLoading(false);

    if (res.success) {
      setIsSupabaseConnected(true);
      setActionSuccess('🎉 Supabase connected and activated for real-time cloud sync!');
      loadAll();
    } else {
      setActionError('Failed to connect: ' + res.message);
    }
    setTimeout(() => {
      setActionSuccess(null);
      setActionError(null);
    }, 6000);
  };

  const handleSyncToSupabase = async () => {
    setIsSyncingSupabase(true);
    const res = await syncAllToSupabase();
    setIsSyncingSupabase(false);

    if (res.success) {
      setActionSuccess(`🚀 ${res.message}`);
      loadAll();
    } else {
      setActionError(`Sync error: ${res.message}`);
    }
    setTimeout(() => {
      setActionSuccess(null);
      setActionError(null);
    }, 7000);
  };

  const handleCopySqlSchema = async () => {
    const schema = await fetchSupabaseSchema();
    if (schema) {
      await navigator.clipboard.writeText(schema);
      setCopiedSql(true);
      setActionSuccess('📋 Supabase PostgreSQL SQL Schema copied to clipboard!');
      setTimeout(() => {
        setCopiedSql(false);
        setActionSuccess(null);
      }, 4000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-transparent border border-amber-500/20 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
            <Database className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">Vaani Sovereign Database Hub</h3>
              {isSupabaseConnected ? (
                <span className="text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Supabase Cloud Live 🟢
                </span>
              ) : (
                <span className="text-[10px] uppercase font-extrabold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  Local ACID JSON Active
                </span>
              )}
            </div>
            <p className="text-xs text-amber-200/70 mt-0.5">
              Dual-persistence: Local disk file + Supabase PostgreSQL cloud sync
            </p>
          </div>
        </div>

        <button
          onClick={loadAll}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 self-start sm:self-auto transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <HardDrive className="w-3.5 h-3.5" />
          <span>Overview & Metrics</span>
        </button>

        <button
          onClick={() => setActiveTab('supabase')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'supabase'
              ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm'
              : 'text-slate-400 hover:text-emerald-300 hover:bg-slate-800/50'
          }`}
        >
          <Cloud className="w-3.5 h-3.5 text-emerald-400" />
          <span>⚡ Supabase Cloud Sync</span>
          {isSupabaseConnected && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />}
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'backup'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Backup & Export</span>
        </button>
      </div>

      {/* Notifications */}
      {actionSuccess && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 animate-fade-in shadow-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2 animate-fade-in shadow-md">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW & METRICS */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium">Conversations</span>
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="text-lg font-bold text-white">{stats?.counts.sessions ?? 0}</div>
              <p className="text-[10px] text-slate-400">Total sessions logged</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium">Memory Facts</span>
                <Brain className="w-3.5 h-3.5 text-purple-400" />
              </div>
              <div className="text-lg font-bold text-white">{stats?.counts.memories ?? 0}</div>
              <p className="text-[10px] text-slate-400">Personalized items</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium">Feedback Reviews</span>
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-lg font-bold text-white">{stats?.counts.feedbacks ?? 0}</div>
              <p className="text-[10px] text-slate-400">User ratings stored</p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <div className="flex items-center justify-between text-slate-400 mb-1">
                <span className="text-[11px] font-medium">Database File</span>
                <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="text-lg font-bold text-white">{stats?.fileSizeFormatted ?? '0 KB'}</div>
              <p className="text-[10px] text-slate-400">{stats?.metadata.totalWrites ?? 0} total writes</p>
            </div>
          </div>

          {/* Supabase Quick Connection Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-slate-900/80 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">Supabase Cloud PostgreSQL Database</h4>
                <p className="text-[11px] text-slate-400">
                  {isSupabaseConnected 
                    ? `Connected to ${supabaseUrl}`
                    : 'Connect your free Supabase project to sync all transcripts and memories to the cloud.'}
                </p>
              </div>
            </div>

            <button
              onClick={() => setActiveTab('supabase')}
              className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>{isSupabaseConnected ? 'Manage Supabase' : 'Connect Supabase'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: SUPABASE CLOUD INTEGRATION */}
      {activeTab === 'supabase' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#0B0F17]/90 border border-emerald-500/30 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cloud className="w-5 h-5 text-emerald-400" />
                <h4 className="text-sm font-bold text-white">Supabase Cloud Database Credentials</h4>
              </div>
              {isSupabaseConnected && (
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                  🟢 Connected
                </span>
              )}
            </div>

            {/* Inputs */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Supabase Project URL</span>
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono">https://zjqkcyrsqkzkvztgrcnx.supabase.co</span>
                </label>
                <input
                  type="text"
                  value={supabaseUrl}
                  onChange={(e) => setSupabaseUrl(e.target.value)}
                  placeholder="https://zjqkcyrsqkzkvztgrcnx.supabase.co"
                  className="w-full bg-[#05070B] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Supabase Anon / Public Key (or Service Role Key)</span>
                  </label>
                  <a
                    href="https://supabase.com/dashboard/project/zjqkcyrsqkzkvztgrcnx/settings/api"
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-amber-300 hover:text-amber-200 underline font-semibold flex items-center gap-1"
                  >
                    <span>👉 Get Key from Supabase Dashboard</span>
                  </a>
                </div>
                <input
                  type="password"
                  value={supabaseKey}
                  onChange={(e) => setSupabaseKey(e.target.value)}
                  placeholder="Paste your anon public key (starts with eyJhbGciOi...)"
                  className="w-full bg-[#05070B] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleTestSupabase}
                disabled={isTestingSupabase}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Zap className={`w-3.5 h-3.5 text-amber-400 ${isTestingSupabase ? 'animate-spin' : ''}`} />
                <span>{isTestingSupabase ? 'Testing Connection...' : 'Test Connection'}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSupabase}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save & Connect Supabase</span>
              </button>

              <button
                type="button"
                onClick={handleCopySqlSchema}
                className="px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-amber-400" />}
                <span>{copiedSql ? 'SQL Copied!' : 'Copy Supabase SQL Script'}</span>
              </button>

              {isSupabaseConnected && (
                <button
                  type="button"
                  onClick={handleSyncToSupabase}
                  disabled={isSyncingSupabase}
                  className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${isSyncingSupabase ? 'animate-spin' : ''}`} />
                  <span>{isSyncingSupabase ? 'Syncing...' : 'Sync Local Data to Supabase'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick 3-Step Setup Guide Card */}
          <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 space-y-3">
            <h5 className="font-bold text-amber-300 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <span>🚀 3-Step Supabase Setup Guide</span>
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11px]">
              <div className="p-3 rounded-xl bg-[#05070B] border border-slate-800 space-y-1">
                <span className="text-emerald-400 font-bold">1. Create Project</span>
                <p className="text-slate-400">Go to <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-amber-300 underline">supabase.com</a> and create a new project in seconds.</p>
              </div>

              <div className="p-3 rounded-xl bg-[#05070B] border border-slate-800 space-y-1">
                <span className="text-emerald-400 font-bold">2. Run SQL Schema</span>
                <p className="text-slate-400">Click <strong>"Copy Supabase SQL Script"</strong> above, paste it in the Supabase SQL Editor, and click <strong>Run</strong>.</p>
              </div>

              <div className="p-3 rounded-xl bg-[#05070B] border border-slate-800 space-y-1">
                <span className="text-emerald-400 font-bold">3. Paste Keys & Connect</span>
                <p className="text-slate-400">Copy your Project URL and Anon API key from Project Settings &gt; API, paste them above, and click <strong>Save & Connect</strong>.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BACKUP & EXPORT */}
      {activeTab === 'backup' && (
        <div className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-3">
          <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Local JSON Database Management & Backup
          </h4>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleExportBackup}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/10 hover:from-amber-500/30 hover:to-yellow-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>Export Full DB Backup (.json)</span>
            </button>

            <label className="px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all">
              <Upload className="w-4 h-4 text-slate-400" />
              <span>Restore Backup</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Storage Guarantees & Features */}
      <div className="p-4 rounded-2xl bg-slate-900/30 border border-slate-800/60 text-xs text-slate-400 space-y-2">
        <div className="flex items-center gap-2 text-slate-300 font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Dual Storage Guarantees (ACID JSON + Supabase Cloud)</span>
        </div>
        <ul className="list-disc list-inside space-y-1 text-slate-400 text-[11px] leading-relaxed">
          <li><strong>Dual Persistence:</strong> All sessions, memories, and settings are preserved in local atomic JSON storage and continuously mirrored to Supabase cloud PostgreSQL.</li>
          <li><strong>Zero Data Loss:</strong> If internet connectivity drops, local writes continue flawlessly and sync when reconnected.</li>
          <li><strong>Zero-Config Fallback:</strong> If Supabase credentials are not provided, the local ACID engine runs out-of-the-box with zero setup.</li>
        </ul>
      </div>
    </div>
  );
};
