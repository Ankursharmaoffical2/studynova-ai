import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Key,
  Cpu,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Zap,
  Save,
  X,
  Server,
  RefreshCw,
} from 'lucide-react';
import {
  AI_PROVIDERS,
  AIProviderId,
  AIModelOption,
  getAIConfig,
  saveAIConfig,
  aiService,
  AIClientConfig,
} from '../lib/ai';
import { useToast } from '../context/ToastContext';

interface AISettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AISettingsModal: React.FC<AISettingsModalProps> = ({ isOpen, onClose }) => {
  const { showToast } = useToast();

  const [provider, setProvider] = useState<AIProviderId>('ollama');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('llama3.2');
  const [baseUrl, setBaseUrl] = useState('http://localhost:11434/v1');
  const [showKey, setShowKey] = useState(false);

  // Live models fetched from provider
  const [liveModels, setLiveModels] = useState<AIModelOption[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  // Testing state
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latency?: number } | null>(null);

  // Server health state
  const [serverStatus, setServerStatus] = useState<{
    serverOnline: boolean;
    hasApiKey?: boolean;
    keySource?: string;
    provider?: string;
    model?: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const current = getAIConfig();
    setProvider(current.provider || 'ollama');
    setApiKey(current.apiKey || '');
    setModel(current.model || 'llama3.2');
    setBaseUrl(current.baseUrl || '');
    setTestResult(null);
    setLiveModels([]);
    setModelsError(null);

    aiService.getHealth(current).then((status) => {
      setServerStatus(status);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const activeMeta = AI_PROVIDERS.find((p) => p.id === provider) || AI_PROVIDERS[0];

  const handleProviderChange = (newProvider: AIProviderId) => {
    const meta = AI_PROVIDERS.find((p) => p.id === newProvider) || AI_PROVIDERS[0];
    setProvider(newProvider);
    setModel(meta.defaultModel);
    setBaseUrl(meta.id === 'gemini' || meta.id === 'anthropic' ? '' : meta.defaultBaseUrl);
    setTestResult(null);
    setLiveModels([]);
    setModelsError(null);
  };

  const buildCurrentConfig = (): AIClientConfig => ({
    provider,
    apiKey: apiKey.trim(),
    model: model.trim() || activeMeta.defaultModel,
    baseUrl: baseUrl.trim(),
  });

  const handleFetchModels = async () => {
    setFetchingModels(true);
    setModelsError(null);
    try {
      const data = await aiService.listModels(buildCurrentConfig());
      setLiveModels(data.models || []);
      if (data.models && data.models.length > 0) {
        showToast(`Loaded ${data.models.length} live models from ${activeMeta.name}.`, 'success');
      } else {
        setModelsError(
          provider === 'ollama'
            ? 'Ollama responded, but no models are installed yet. Run: ollama pull llama3.2'
            : 'No compatible models returned by provider.'
        );
      }
    } catch (err: any) {
      setModelsError(err.message || 'Failed to fetch live models.');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await aiService.testConnection(buildCurrentConfig());
      setTestResult({
        success: true,
        message: `Connected to ${res.model} (${res.provider.toUpperCase()})!`,
        latency: res.latencyMs,
      });
      showToast('Real AI connection verified!', 'success');
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed. Check your API key, model name, and backend server.',
      });
      showToast('AI Connection failed.', 'error');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    saveAIConfig(buildCurrentConfig());
    showToast(`${activeMeta.name} (${model.trim() || activeMeta.defaultModel}) saved!`, 'success');
    onClose();
  };

  const canTest = Boolean(apiKey.trim()) || !activeMeta.requiresKey || (serverStatus?.keySource === 'env' && serverStatus?.provider === provider);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-fadeIn">
      <div className="nova-card max-w-2xl w-full p-6 sm:p-8 space-y-5 border border-[#7C5CFC]/30 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1 rounded-lg text-[#64748B] hover:text-[#111827] dark:hover:text-white transition-colors"
          aria-label="Close AI Settings"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#7C5CFC] to-[#8B7CF6] text-white flex items-center justify-center shrink-0 shadow-lg shadow-[#7C5CFC]/30">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-[#111827] dark:text-[#F3F5FA] tracking-tight">
              Real LLM Engine & Provider Settings
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#8D98B2] mt-0.5">
              Connect any live LLM provider — Gemini, Groq, OpenAI, Claude, OpenRouter, or offline Ollama. Zero fake responses.
            </p>
          </div>
        </div>

        {/* Server Status Badge */}
        <div className="p-3 rounded-xl bg-[#F3F0FF] dark:bg-[#101624] border border-[#7C5CFC]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-[#7C5CFC]" />
            <span className="font-semibold text-[#111827] dark:text-[#F3F5FA]">Backend AI Proxy:</span>
            <span className={serverStatus?.serverOnline ? 'text-[#10B981] font-bold' : 'text-rose-500 font-bold'}>
              {serverStatus?.serverOnline ? 'Online (Port 3001)' : 'Offline (Run: pnpm run server)'}
            </span>
          </div>
          {serverStatus?.keySource === 'env' && (
            <span className="px-2 py-0.5 rounded-full bg-[#10B981]/15 text-[#10B981] font-semibold text-[10px]">
              Server .env Key Active ({serverStatus.provider})
            </span>
          )}
        </div>

        {/* Provider Selector (6 Real Providers) */}
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#7C5CFC] flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5" />
            <span>Choose LLM Provider</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {AI_PROVIDERS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleProviderChange(p.id)}
                className={`p-3 rounded-xl border text-left transition-all ${
                  provider === p.id
                    ? 'border-[#7C5CFC] bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC] shadow-sm'
                    : 'border-[#E4E7F0] dark:border-[#1F2940] hover:border-[#7C5CFC]/40 text-[#111827] dark:text-[#F3F5FA]'
                }`}
              >
                <div className="text-xs font-bold">{p.name}</div>
                <div className="text-[10px] text-[#64748B]">{p.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* API Key Input or Ollama Guide */}
        {activeMeta.requiresKey ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[#7C5CFC]" />
                <span>{activeMeta.name} API Key</span>
              </label>
              <a
                href={activeMeta.keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#7C5CFC] hover:underline flex items-center gap-1"
              >
                <span>Get API Key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                placeholder={`Paste key (${activeMeta.keyPlaceholder}) or leave blank to use server .env`}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="nova-input text-xs pr-10 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#111827] dark:hover:text-white"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-[10px] text-[#64748B]">
              For production security, put your key in the server <code className="font-mono">.env</code> file instead of browser storage.
            </p>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-[#F7F8FB] dark:bg-[#101624] border border-[#E4E7F0] dark:border-[#1F2940] text-xs space-y-1">
            <div className="font-bold text-[#111827] dark:text-[#F3F5FA] flex items-center justify-between">
              <span>Run Ollama Locally (No API Key Required)</span>
              <a
                href={activeMeta.keyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-semibold text-[#7C5CFC] hover:underline flex items-center gap-1"
              >
                Download Ollama <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <p className="text-[11px] text-[#64748B]">
              After installing Ollama, run <code className="font-mono px-1 rounded bg-[#F3F0FF] dark:bg-[#1F2940] text-[#7C5CFC]">ollama pull llama3.2</code> in PowerShell, then click <strong>Fetch Live Models</strong> below.
            </p>
          </div>
        )}

        {/* Model Name + Live Fetch + Optional Base URL */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA]">Model ID</label>
                <button
                  type="button"
                  onClick={handleFetchModels}
                  disabled={fetchingModels || !canTest}
                  className="text-[10px] font-semibold text-[#7C5CFC] hover:underline flex items-center gap-1 disabled:opacity-40"
                >
                  <RefreshCw className={`w-3 h-3 ${fetchingModels ? 'animate-spin' : ''}`} />
                  <span>{fetchingModels ? 'Loading...' : 'Fetch Live Models'}</span>
                </button>
              </div>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={activeMeta.defaultModel}
                className="nova-input text-xs font-mono"
              />
            </div>

            {(provider === 'ollama' || provider === 'openrouter' || provider === 'groq' || provider === 'openai') && (
              <div>
                <label className="text-xs font-bold text-[#111827] dark:text-[#F3F5FA] block mb-1">
                  API Base URL
                </label>
                <input
                  type="text"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={activeMeta.defaultBaseUrl}
                  className="nova-input text-xs font-mono"
                />
              </div>
            )}
          </div>

          {liveModels.length > 0 && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block mb-1">
                Select From Live Models ({liveModels.length})
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="nova-input text-xs font-mono"
              >
                {liveModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} {m.label !== m.id ? `— ${m.label}` : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          {modelsError && (
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-700 dark:text-amber-300">
              {modelsError}
            </div>
          )}
        </div>

        {/* Test Result Display */}
        {testResult && (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 animate-fadeIn ${
              testResult.success
                ? 'bg-[#10B981]/10 border-[#10B981]/30 text-[#10B981]'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
            }`}
          >
            {testResult.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">{testResult.message}</div>
              {testResult.latency !== undefined && (
                <div className="text-[10px] opacity-80 mt-0.5">Live response latency: {testResult.latency}ms</div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-[#E4E7F0] dark:border-[#1F2940]">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing || !canTest}
            className="nova-btn-secondary text-xs px-4 py-2 flex items-center justify-center gap-1.5 w-full sm:w-auto disabled:opacity-40"
          >
            <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
            <span>{testing ? 'Testing Live Connection...' : 'Test AI Connection'}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button type="button" onClick={onClose} className="nova-btn-secondary text-xs px-4 py-2">
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="nova-btn-primary text-xs px-5 py-2 flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save & Apply</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default AISettingsModal;
