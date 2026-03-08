import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { getSettings, updateSettings, testConnection } from '../../api/client';
import type { LLMSettings } from '../../types';

export default function SettingsPage() {
  const navigate = useNavigate();
  const [settings, setSettings] = useState<LLMSettings>({
    provider: 'openai',
    api_key: '',
    base_url: '',
    model: '',
    llm_concurrency: '5',
  });
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    getSettings().then(setSettings);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateSettings(settings);
      setTestResult({ success: true, message: '设置已保存' });
    } catch {
      setTestResult({ success: false, message: '保存失败' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await testConnection(settings);
      setTestResult(result);
    } catch (e: any) {
      setTestResult({ success: false, message: e.message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <header className="border-b border-[var(--border)] px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate('/')} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-xl font-bold">LLM 设置</h1>
      </header>

      <div className="max-w-lg mx-auto p-6 space-y-6">
        {/* Provider */}
        <div>
          <label className="block text-sm font-medium mb-2">Provider</label>
          <select
            value={settings.provider}
            onChange={(e) => setSettings({ ...settings, provider: e.target.value as any })}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="openai">OpenAI (兼容格式)</option>
            <option value="anthropic">Anthropic</option>
          </select>
        </div>

        {/* API Key */}
        <div>
          <label className="block text-sm font-medium mb-2">API Key</label>
          <input
            type="password"
            value={settings.api_key}
            onChange={(e) => setSettings({ ...settings, api_key: e.target.value })}
            placeholder="sk-..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {/* Base URL */}
        <div>
          <label className="block text-sm font-medium mb-2">Base URL（可选）</label>
          <input
            value={settings.base_url}
            onChange={(e) => setSettings({ ...settings, base_url: e.target.value })}
            placeholder={settings.provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.anthropic.com'}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent)]"
          />
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            留空使用默认地址，支持 DashScope、Ollama 等兼容服务
          </p>
        </div>

        {/* Model */}
        <div>
          <label className="block text-sm font-medium mb-2">Model</label>
          <input
            value={settings.model}
            onChange={(e) => setSettings({ ...settings, model: e.target.value })}
            placeholder={settings.provider === 'openai' ? 'gpt-4o-mini' : 'claude-sonnet-4-20250514'}
            className="w-full px-3 py-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-sm focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        {/* Concurrency */}
        <div>
          <label className="block text-sm font-medium mb-2">并发处理数</label>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="1"
              max="20"
              value={parseInt(settings.llm_concurrency) || 5}
              onChange={(e) => setSettings({ ...settings, llm_concurrency: e.target.value })}
              className="flex-1 accent-[var(--accent)]"
            />
            <span className="text-sm font-mono w-8 text-center">{settings.llm_concurrency}</span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            同时处理的文档分块数，值越大速度越快，但可能触发 API 限速。建议 3-10。
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm disabled:opacity-50"
          >
            {saving ? '保存中...' : '保存设置'}
          </button>
          <button
            onClick={handleTest}
            disabled={testing || !settings.api_key}
            className="px-4 py-2 rounded-lg bg-[var(--bg-tertiary)] hover:bg-[var(--border)] text-sm disabled:opacity-50"
          >
            {testing ? <Loader2 size={14} className="animate-spin inline" /> : '测试连接'}
          </button>
        </div>

        {/* Result */}
        {testResult && (
          <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${
            testResult.success ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
          }`}>
            {testResult.success ? <CheckCircle size={16} /> : <XCircle size={16} />}
            {testResult.message}
          </div>
        )}
      </div>
    </div>
  );
}
