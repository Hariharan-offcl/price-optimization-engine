import React, { useState } from 'react';
import { Settings, Globe, Bell, Database, Cpu, Shield, Save, Check } from 'lucide-react';
import { motion } from 'framer-motion';

const SettingsView = ({ showToast }) => {
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    mlServiceUrl: 'http://localhost:8000/ml',
    backendPort: '5002',
    wsEnabled: true,
    autoOptimize: false,
    notifyCompetitorChanges: true,
    notifyPriceAlerts: true,
    notifyBatchComplete: true,
    refreshInterval: '30',
    currency: 'USD',
    marginThreshold: '20',
  });

  const handleSave = () => {
    setSaved(true);
    showToast('Settings saved successfully');
    setTimeout(() => setSaved(false), 2000);
  };

  const Toggle = ({ checked, onChange }) => (
    <button
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
        checked ? 'bg-emerald-500' : 'bg-slate-700'
      }`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow-md ${
        checked ? 'translate-x-6' : 'translate-x-1'
      }`} />
    </button>
  );

  const Section = ({ icon: Icon, title, children }) => (
    <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-xl bg-slate-800/80 border border-white/5">
          <Icon className="text-emerald-400" size={20} />
        </div>
        <h3 className="text-lg font-bold">{title}</h3>
      </div>
      {children}
    </div>
  );

  return (
    <div>
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Settings</h1>
          <p className="text-slate-400 mt-1 text-sm font-medium">Configure API connections, notifications, and system preferences.</p>
        </div>
        <button
          onClick={handleSave}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all shadow-lg ${
            saved
              ? 'bg-emerald-600 shadow-emerald-500/20'
              : 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20'
          }`}
        >
          {saved ? <><Check size={18} /> Saved</> : <><Save size={18} /> Save Changes</>}
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* API Configuration */}
        <Section icon={Globe} title="API Configuration">
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">ML Service URL</label>
              <input
                type="text"
                value={config.mlServiceUrl}
                onChange={(e) => setConfig({ ...config, mlServiceUrl: e.target.value })}
                className="w-full bg-slate-900 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Backend Port</label>
              <input
                type="text"
                value={config.backendPort}
                onChange={(e) => setConfig({ ...config, backendPort: e.target.value })}
                className="w-full bg-slate-900 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Data Refresh Interval (sec)</label>
              <input
                type="number"
                value={config.refreshInterval}
                onChange={(e) => setConfig({ ...config, refreshInterval: e.target.value })}
                className="w-full bg-slate-900 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </Section>

        {/* Notification Preferences */}
        <Section icon={Bell} title="Notification Preferences">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">Competitor Price Changes</p>
                <p className="text-xs text-slate-500 mt-0.5">Get alerted when competitors change prices</p>
              </div>
              <Toggle
                checked={config.notifyCompetitorChanges}
                onChange={(v) => setConfig({ ...config, notifyCompetitorChanges: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">AI Price Alerts</p>
                <p className="text-xs text-slate-500 mt-0.5">Notifications for AI-recommended price changes</p>
              </div>
              <Toggle
                checked={config.notifyPriceAlerts}
                onChange={(v) => setConfig({ ...config, notifyPriceAlerts: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">Batch Completion</p>
                <p className="text-xs text-slate-500 mt-0.5">Notify when batch optimization completes</p>
              </div>
              <Toggle
                checked={config.notifyBatchComplete}
                onChange={(v) => setConfig({ ...config, notifyBatchComplete: v })}
              />
            </div>
          </div>
        </Section>

        {/* System Preferences */}
        <Section icon={Cpu} title="System Preferences">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">WebSocket Connection</p>
                <p className="text-xs text-slate-500 mt-0.5">Enable real-time updates via WebSocket</p>
              </div>
              <Toggle
                checked={config.wsEnabled}
                onChange={(v) => setConfig({ ...config, wsEnabled: v })}
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-200">Auto-Optimize</p>
                <p className="text-xs text-slate-500 mt-0.5">Automatically apply AI price recommendations</p>
              </div>
              <Toggle
                checked={config.autoOptimize}
                onChange={(v) => setConfig({ ...config, autoOptimize: v })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Default Currency</label>
              <select
                value={config.currency}
                onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                className="w-full bg-slate-900 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
              </select>
            </div>
          </div>
        </Section>

        {/* Database & Security */}
        <Section icon={Database} title="Database & Security">
          <div className="space-y-4">
            <div className="bg-slate-800/40 p-4 rounded-xl border border-white/5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Database</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">Connected</span>
              </div>
              <p className="text-sm font-mono text-slate-300">SQLite (database.sqlite)</p>
            </div>
            <div className="bg-slate-800/40 p-4 rounded-xl border border-white/5">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs text-slate-400 uppercase tracking-wider font-semibold">ML Service</span>
                <span className="text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">Fallback Mode</span>
              </div>
              <p className="text-sm font-mono text-slate-300">{config.mlServiceUrl}</p>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Min Margin Threshold (%)</label>
              <input
                type="number"
                value={config.marginThreshold}
                onChange={(e) => setConfig({ ...config, marginThreshold: e.target.value })}
                className="w-full bg-slate-900 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
              />
            </div>
          </div>
        </Section>
      </div>
    </div>
  );
};

export default SettingsView;
