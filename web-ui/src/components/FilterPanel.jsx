import React from 'react';
import { X, Filter } from 'lucide-react';
import { motion } from 'framer-motion';

const FilterPanel = ({ isOpen, onClose, filters, setFilters, categories = [] }) => {
  if (!isOpen) return null;

  const statuses = ['Healthy', 'Optimize', 'Stable', 'Out of Stock'];

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="bg-slate-800/50 border border-white/5 rounded-xl p-5 mb-4"
    >
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-emerald-400" />
          <h4 className="text-sm font-bold">Filter Products</h4>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-white/10 rounded-lg transition-colors">
          <X size={16} className="text-slate-400" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Category Filter */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Category</label>
          <select
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
            className="w-full bg-slate-900 border border-white/10 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
            className="w-full bg-slate-900 border border-white/10 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
          >
            <option value="">All Statuses</option>
            {statuses.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {/* Price Range Filter */}
        <div>
          <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Min Margin %</label>
          <input
            type="number"
            value={filters.minMargin}
            onChange={(e) => setFilters({ ...filters, minMargin: e.target.value })}
            placeholder="e.g. 30"
            className="w-full bg-slate-900 border border-white/10 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
          />
        </div>
      </div>

      <div className="flex justify-end mt-4 gap-2">
        <button
          onClick={() => setFilters({ category: '', status: '', minMargin: '' })}
          className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/10 hover:bg-white/5 transition-all"
        >
          Reset
        </button>
      </div>
    </motion.div>
  );
};

export default FilterPanel;
