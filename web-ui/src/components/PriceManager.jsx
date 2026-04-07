import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { Tag, Edit3, Check, X, DollarSign, TrendingUp, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:5002/api';

const PriceManager = ({ products, onRefresh, showToast }) => {
  const [editingId, setEditingId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [priceHistory, setPriceHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await axios.get(`${API_BASE}/analytics/price-history`);
        setPriceHistory(res.data.priceHistory || []);
      } catch (err) {
        console.error('Failed to load price history');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const handleApplyPrice = async (product) => {
    const price = parseFloat(editPrice);
    if (isNaN(price) || price <= 0) {
      showToast('Please enter a valid price');
      return;
    }

    try {
      const res = await axios.patch(`${API_BASE}/products/${product.id}/apply-price`, { newPrice: price });
      showToast(res.data.message);
      setEditingId(null);
      onRefresh();
    } catch (err) {
      showToast('Failed to update price');
    }
  };

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Price Manager</h1>
        <p className="text-slate-400 mt-1 text-sm font-medium">Edit and deploy pricing changes across your catalog.</p>
      </header>

      {/* Price History Chart */}
      <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl mb-8">
        <h3 className="text-lg font-bold mb-1">Price History Trends</h3>
        <p className="text-sm text-slate-400 mb-6">6-month pricing trajectory across all SKUs</p>

        {loading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="animate-spin text-emerald-500" size={32} />
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={priceHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                <Line type="monotone" dataKey="TV-001" stroke="#10b981" strokeWidth={2} dot={false} name="Smart TV" />
                <Line type="monotone" dataKey="AU-042" stroke="#3b82f6" strokeWidth={2} dot={false} name="Earbuds" />
                <Line type="monotone" dataKey="PC-991" stroke="#f59e0b" strokeWidth={2} dot={false} name="Mouse" />
                <Line type="monotone" dataKey="SH-202" stroke="#8b5cf6" strokeWidth={2} dot={false} name="Home Hub" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Editable Product Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {products.map((p) => {
          const margin = Math.round(((p.price - p.cost) / p.price) * 100);
          const isEditing = editingId === p.id;

          return (
            <motion.div
              key={p.id}
              whileHover={{ y: -2 }}
              className="glass rounded-2xl p-5 border border-white/10 shadow-xl relative overflow-hidden group"
            >
              <div className="absolute -right-6 -top-6 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all duration-300" />

              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-bold text-slate-200 uppercase">{p.name}</h4>
                  <p className="text-xs text-slate-500 font-mono">{p.sku} · {p.category}</p>
                </div>
                <span className={`flex items-center gap-1.5 font-bold text-[10px] uppercase px-2 py-0.5 rounded-full border ${
                  p.status === 'Healthy' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                  p.status === 'Optimize' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  p.status === 'Stable' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                  'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  <div className={`w-1 h-1 rounded-full ${
                    p.status === 'Healthy' ? 'bg-emerald-400' :
                    p.status === 'Optimize' ? 'bg-amber-400' :
                    p.status === 'Stable' ? 'bg-blue-400' :
                    'bg-rose-400'
                  }`} />
                  {p.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5 text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Price</p>
                  <p className="text-lg font-bold text-emerald-400">${p.price}</p>
                </div>
                <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5 text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Cost</p>
                  <p className="text-lg font-bold text-slate-300">${p.cost}</p>
                </div>
                <div className="bg-slate-800/40 p-3 rounded-xl border border-white/5 text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider">Margin</p>
                  <p className={`text-lg font-bold ${margin > 40 ? 'text-emerald-400' : margin > 20 ? 'text-amber-400' : 'text-rose-400'}`}>{margin}%</p>
                </div>
              </div>

              {isEditing ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 relative">
                    <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                    <input
                      type="number"
                      value={editPrice}
                      onChange={(e) => setEditPrice(e.target.value)}
                      className="w-full bg-slate-900 border border-emerald-500/30 rounded-lg py-2 pl-8 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                      autoFocus
                    />
                  </div>
                  <button
                    onClick={() => handleApplyPrice(p)}
                    className="p-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg transition-all"
                  >
                    <Check size={16} />
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-all"
                  >
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { setEditingId(p.id); setEditPrice(p.price.toString()); }}
                  className="w-full py-2 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-white/5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                >
                  <Edit3 size={14} /> Edit Price
                </button>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

export default PriceManager;
