import React, { useState } from 'react';
import { Database, CheckCircle2, Copy, X, ExternalLink, ShieldCheck, RefreshCw } from 'lucide-react';
import { getSupabaseConfig, saveSupabaseConfig, isSupabaseConfigured, getSupabase } from '../lib/supabase';
import { useToast } from '../context/ToastContext';

interface SupabaseSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SupabaseSettingsModal: React.FC<SupabaseSettingsModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();
  const config = getSupabaseConfig();

  const [url, setUrl] = useState(config.url);
  const [anonKey, setAnonKey] = useState(config.anonKey);
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const isConfigured = isSupabaseConfigured();

  const handleSave = () => {
    saveSupabaseConfig(url, anonKey);
    showToast('Supabase configuration saved! Reloading storage engine...', 'success');
    window.location.reload();
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setStatus(null);
    try {
      const client = getSupabase();
      if (!client) {
        setStatus('Client not initialized. Please ensure URL and Anon Key are valid.');
        return;
      }
      const { error } = await client.from('profiles').select('id').limit(1);
      if (error && error.code !== 'PGRST116') {
        setStatus(`Connected to Supabase, but schema query returned: ${error.message}. Did you run the SQL schema script?`);
      } else {
        setStatus('SUCCESS: Live connection established to Supabase Cloud Database!');
        showToast('Supabase connection verified!', 'success');
      }
    } catch (err: any) {
      setStatus(`Connection failed: ${err.message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleCopySQL = async () => {
    try {
      const res = await fetch('/supabase-schema.sql');
      if (res.ok) {
        const fullSql = await res.text();
        await navigator.clipboard.writeText(fullSql);
        showToast('Complete Supabase PostgreSQL schema copied to clipboard! Paste into Supabase SQL Editor.', 'success');
        return;
      }
    } catch (e) {
      console.warn('Failed to fetch schema file:', e);
    }
    const sqlScript = `-- Run this in Supabase SQL Editor\n-- Full schema is available in supabase-schema.sql in the project root.\n-- Includes profiles, subjects, chat_sessions, documents, notes, quizzes, flashcards, and tasks with RLS.`;
    await navigator.clipboard.writeText(sqlScript);
    showToast('SQL reference copied! See supabase-schema.sql in your project.', 'info');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] shadow-2xl p-6 sm:p-8 space-y-6 relative overflow-hidden animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-[#64748B] hover:text-[#111827] dark:hover:text-[#F3F5FA] transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#F3F0FF] dark:bg-[rgba(124,92,252,0.18)] text-[#7C5CFC] flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#111827] dark:text-[#F3F5FA]">Database & Cloud Sync Settings</h2>
            <p className="text-xs text-[#64748B] dark:text-[#8D98B2]">Connect Supabase for multi-device sync, or keep using offline local storage</p>
          </div>
        </div>

        {/* Status banner */}
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold ${
          isConfigured 
            ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]' 
            : 'bg-[#F59E0B]/10 border-[#F59E0B]/30 text-[#D97706] dark:text-[#FBBF24]'
        }`}>
          <div className="flex items-center gap-2">
            {isConfigured ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                <span>Supabase Cloud Connected</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-[#F59E0B]" />
                <span>Local-First Persistent Storage Active</span>
              </>
            )}
          </div>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-black/5 dark:bg-white/10">
            {isConfigured ? 'Remote' : 'Local'}
          </span>
        </div>

        {/* Credentials Form */}
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">
              Supabase Project URL
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xyzcompany.supabase.co"
              className="nova-input w-full px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-[#F3F5FA] mb-1.5">
              Supabase Anon Public API Key
            </label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="nova-input w-full px-3.5 py-2.5 text-xs font-mono"
            />
          </div>

          {status && (
            <div className={`p-3 rounded-xl text-xs border ${
              status.startsWith('SUCCESS')
                ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
            }`}>
              {status}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopySQL}
                className="nova-btn-secondary px-3.5 py-2 text-xs font-semibold gap-1.5"
                title="Copy full PostgreSQL SQL Schema to clipboard"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy SQL Schema</span>
              </button>

              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#E4E7F0] dark:border-[#1F2940] bg-[#F7F8FB] dark:bg-[#161E31] text-[#111827] dark:text-[#F3F5FA] hover:border-[#7C5CFC] transition flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${testing ? 'animate-spin' : ''}`} />
                <span>{testing ? 'Testing...' : 'Test Connection'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="nova-btn-primary px-5 py-2 text-xs font-semibold"
            >
              Save Credentials
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
