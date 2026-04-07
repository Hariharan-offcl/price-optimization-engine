import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, TrendingDown, TrendingUp, Minus, Loader2, RefreshCw, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:5002/api';

const CompetitorView = ({ wsEvents = [] }) => {
  const [competitors, setCompetitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompetitor, setSelectedCompetitor] = useState(null);

  useEffect(() => {
    const fetchCompetitors = async () => {
      try {
        const res = await axios.get(`${API_BASE}/analytics/competitors`);
        setCompetitors(res.data.data);
      } catch (err) {
        console.error('Failed to load competitor data');
      } finally {
        setLoading(false);
      }
    };
    fetchCompetitors();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 className="animate-spin text-emerald-500 mb-4" size={48} />
        <p className="text-slate-400 font-medium">Loading Competitor Intelligence...</p>
      </div>
    );
  }

  // Live events from WebSocket
  const competitorEvents = wsEvents.filter(e => e.type === 'competitor:price_changed').slice(0, 8);

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Competitor Intelligence</h1>
        <p className="text-slate-400 mt-1 text-sm font-medium">Real-time competitive pricing analysis and alerts.</p>
      </header>

      {/* Live Feed */}
      <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Zap size={18} className="text-amber-400" />
          <h3 className="text-lg font-bold">Live Price Feed</h3>
          <div className="ml-auto flex items-center gap-2 text-xs text-emerald-400 font-semibold">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            WebSocket Connected
          </div>
        </div>

        {competitorEvents.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">
            <RefreshCw size={24} className="mx-auto mb-2 opacity-30" />
            Waiting for real-time competitor updates...
            <p className="text-xs mt-1 text-slate-600">Updates arrive every ~10 seconds via WebSocket</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {competitorEvents.map((e, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl border border-white/5"
              >
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <TrendingDown size={14} className="text-amber-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-200">{e.data?.competitor}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{e.data?.productId}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-300">
                    ${e.data?.oldPrice?.toFixed(2)} → <span className="text-amber-400">${e.data?.newPrice?.toFixed(2)}</span>
                  </p>
                  <p className="text-[10px] text-slate-500">{e.data?.timestamp ? new Date(e.data.timestamp).toLocaleTimeString() : ''}</p>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Competitor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {competitors.map((comp) => {
          const avgDiff = comp.products.reduce((sum, p) => sum + p.diff, 0) / comp.products.length;
          const isSelected = selectedCompetitor === comp.id;

          return (
            <motion.div
              key={comp.id}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedCompetitor(isSelected ? null : comp.id)}
              className={`glass rounded-2xl p-5 border shadow-xl cursor-pointer transition-all ${
                isSelected ? 'border-emerald-500/30 ring-1 ring-emerald-500/20' : 'border-white/5 hover:border-white/20'
              }`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-700 to-slate-800 border border-white/10 flex items-center justify-center">
                  <Users size={18} className="text-slate-300" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">{comp.name}</h4>
                  <p className="text-xs text-slate-500">{comp.products.length} tracked products</p>
                </div>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl border border-white/5">
                <span className="text-xs text-slate-400 font-medium">Avg Price Diff</span>
                <span className={`text-sm font-bold flex items-center gap-1 ${
                  avgDiff > 0 ? 'text-emerald-400' : avgDiff < 0 ? 'text-rose-400' : 'text-slate-400'
                }`}>
                  {avgDiff > 0 ? <TrendingUp size={14} /> : avgDiff < 0 ? <TrendingDown size={14} /> : <Minus size={14} />}
                  {avgDiff > 0 ? '+' : ''}{avgDiff.toFixed(1)}%
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Detailed Comparison Table */}
      {selectedCompetitor && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        >
          <div className="p-6 border-b border-white/5 bg-white/5">
            <h3 className="text-lg font-bold">
              {competitors.find(c => c.id === selectedCompetitor)?.name} — Product Comparison
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-white/5 bg-slate-900/50">
                  <th className="px-6 py-4">Product</th>
                  <th className="px-6 py-4">Our Price</th>
                  <th className="px-6 py-4">Their Price</th>
                  <th className="px-6 py-4">Difference</th>
                  <th className="px-6 py-4">Position</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {competitors.find(c => c.id === selectedCompetitor)?.products.map((p, i) => (
                  <tr key={i} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4">
                      <p className="text-sm font-bold text-slate-200">{p.productName}</p>
                      <p className="text-xs text-slate-500 font-mono">{p.sku}</p>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-emerald-400">${p.ourPrice}</td>
                    <td className="px-6 py-4 text-sm font-medium text-slate-300">${p.theirPrice}</td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-bold ${p.diff > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {p.diff > 0 ? '+' : ''}{p.diff}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-full border ${
                        p.diff > 0
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      }`}>
                        {p.diff > 0 ? 'We\'re Higher' : 'We\'re Lower'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default CompetitorView;
