import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:5002/api';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899'];

const AnalyticsView = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await axios.get(`${API_BASE}/analytics/price-history`);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Loader2 className="animate-spin text-emerald-500 mb-4" size={48} />
        <p className="text-slate-400 font-medium">Loading Analytics Data...</p>
      </div>
    );
  }

  const { categoryBreakdown = [], demandForecast = [], priceHistory = [] } = data || {};
  const totalRevenue = categoryBreakdown.reduce((sum, c) => sum + c.revenue, 0);

  return (
    <div>
      <header className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Advanced Analytics</h1>
        <p className="text-slate-400 mt-1 text-sm font-medium">Deep-dive into revenue, demand, and category performance.</p>
      </header>

      {/* Category KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        {categoryBreakdown.map((cat, i) => (
          <motion.div
            key={cat.category}
            whileHover={{ y: -3 }}
            className="glass rounded-2xl p-5 border border-white/5 relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-20 h-20 rounded-full blur-2xl" style={{ backgroundColor: `${COLORS[i]}15` }} />
            <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">{cat.category}</p>
            <p className="text-2xl font-bold" style={{ color: COLORS[i] }}>${cat.revenue.toLocaleString()}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-xs text-slate-400">{cat.products} SKU{cat.products > 1 ? 's' : ''}</span>
              <span className="text-xs text-slate-600">·</span>
              <span className="text-xs font-bold" style={{ color: COLORS[i] }}>{cat.avgMargin}% margin</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue by Category */}
        <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl">
          <div className="flex items-center gap-2 mb-6">
            <BarChart3 size={18} className="text-emerald-400" />
            <h3 className="text-lg font-bold">Revenue by Category</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                  {categoryBreakdown.map((_, i) => (
                    <Cell key={i} fill={COLORS[i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Share Pie */}
        <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl">
          <div className="flex items-center gap-2 mb-6">
            <PieIcon size={18} className="text-blue-400" />
            <h3 className="text-lg font-bold">Revenue Share</h3>
          </div>
          <div className="h-64 flex items-center">
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="revenue"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                    stroke="none"
                  >
                    {categoryBreakdown.map((_, i) => (
                      <Cell key={i} fill={COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-3">
              {categoryBreakdown.map((cat, i) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                    <span className="text-xs font-medium text-slate-300">{cat.category}</span>
                  </div>
                  <span className="text-xs font-bold text-slate-400">
                    {totalRevenue > 0 ? Math.round((cat.revenue / totalRevenue) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Demand Forecast */}
      <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl mb-8">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp size={18} className="text-emerald-400" />
          <div>
            <h3 className="text-lg font-bold">Demand Forecast</h3>
            <p className="text-sm text-slate-400">7-day forecast vs actual demand</p>
          </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={demandForecast} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }} />
              <Area type="monotone" dataKey="forecast" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorForecast)" name="Forecast" />
              <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, fill: '#3b82f6' }} name="Actual" connectNulls={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-6 mt-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 rounded-full bg-emerald-500" />
            <span className="text-xs text-slate-400">ML Forecast</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-1 rounded-full bg-blue-500" />
            <span className="text-xs text-slate-400">Actual Demand</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsView;
