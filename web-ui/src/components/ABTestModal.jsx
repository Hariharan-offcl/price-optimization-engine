import React, { useState } from 'react';
import { X, FlaskConical, Loader2, Play, Square, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ABTestModal = ({ isOpen, onClose, products = [], tests = [], onCreateTest, onStartTest, onStopTest, onDeleteTest, showToast }) => {
  const [tab, setTab] = useState('create'); // 'create' | 'list'
  const [form, setForm] = useState({
    name: '',
    description: '',
    product_id: '',
    control_price: '',
    variant_price: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!form.name || !form.control_price || !form.variant_price) {
      showToast('Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateTest({
        ...form,
        control_price: parseFloat(form.control_price),
        variant_price: parseFloat(form.variant_price),
        product_id: form.product_id ? parseInt(form.product_id) : null,
      });
      showToast('A/B test created successfully!');
      setForm({ name: '', description: '', product_id: '', control_price: '', variant_price: '' });
      setTab('list');
    } catch (err) {
      showToast(err.message || 'Failed to create test');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-slate-900 border border-white/10 rounded-2xl max-w-lg w-full shadow-2xl max-h-[85vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/5 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <FlaskConical size={20} className="text-emerald-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold">A/B Price Experiments</h2>
                <p className="text-xs text-slate-500">Create and manage pricing experiments</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
              <X size={20} className="text-slate-400" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-white/5">
            <button
              onClick={() => setTab('create')}
              className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                tab === 'create'
                  ? 'text-emerald-400 border-b-2 border-emerald-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              New Experiment
            </button>
            <button
              onClick={() => setTab('list')}
              className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                tab === 'list'
                  ? 'text-emerald-400 border-b-2 border-emerald-500'
                  : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              Active Tests ({tests.length})
            </button>
          </div>

          {/* Content */}
          <div className="p-6 overflow-y-auto flex-1">
            {tab === 'create' ? (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Experiment Name *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. TV Price Test - 5% Reduction"
                    className="w-full bg-slate-800 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="What hypothesis are you testing?"
                    rows={2}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all resize-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Product</label>
                  <select
                    value={form.product_id}
                    onChange={(e) => {
                      const prod = products.find(p => p.id === parseInt(e.target.value));
                      setForm({
                        ...form,
                        product_id: e.target.value,
                        control_price: prod ? prod.price.toString() : form.control_price
                      });
                    }}
                    className="w-full bg-slate-800 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  >
                    <option value="">Select a product</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.sku}) - ${p.price}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Control Price ($) *</label>
                    <input
                      type="number"
                      value={form.control_price}
                      onChange={(e) => setForm({ ...form, control_price: e.target.value })}
                      placeholder="899.99"
                      className="w-full bg-slate-800 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 block">Variant Price ($) *</label>
                    <input
                      type="number"
                      value={form.variant_price}
                      onChange={(e) => setForm({ ...form, variant_price: e.target.value })}
                      placeholder="854.99"
                      className="w-full bg-slate-800 border border-white/10 rounded-lg py-2.5 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    />
                  </div>
                </div>

                <button
                  onClick={handleCreate}
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 transition-all text-white text-sm font-bold shadow-lg shadow-emerald-500/20 mt-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? <><Loader2 size={16} className="animate-spin" /> Creating...</> : 'Launch Experiment'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {tests.length === 0 ? (
                  <div className="text-center py-10 text-slate-500">
                    <FlaskConical size={32} className="mx-auto mb-3 opacity-30" />
                    <p className="font-medium">No experiments yet</p>
                    <p className="text-xs text-slate-600 mt-1">Create your first A/B test to get started</p>
                  </div>
                ) : (
                  tests.map((test) => (
                    <div key={test.id} className="bg-slate-800/50 p-4 rounded-xl border border-white/5">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="text-sm font-bold text-slate-200">{test.name}</h4>
                          {test.description && <p className="text-xs text-slate-500 mt-0.5">{test.description}</p>}
                        </div>
                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          test.status === 'running' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          test.status === 'completed' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' :
                          'bg-slate-700 text-slate-400 border-white/5'
                        }`}>
                          {test.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 mb-3">
                        <div className="bg-slate-900/50 p-2 rounded-lg text-center">
                          <p className="text-[10px] text-slate-500 uppercase">Control</p>
                          <p className="text-sm font-bold text-slate-300">${test.control_price}</p>
                          <p className="text-[10px] text-slate-500">{test.controlConversionRate || 0}% CVR</p>
                        </div>
                        <div className="bg-slate-900/50 p-2 rounded-lg text-center">
                          <p className="text-[10px] text-slate-500 uppercase">Variant</p>
                          <p className="text-sm font-bold text-emerald-400">${test.variant_price}</p>
                          <p className="text-[10px] text-slate-500">{test.variantConversionRate || 0}% CVR</p>
                        </div>
                      </div>

                      {test.winner && (
                        <div className="bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20 mb-3 text-center">
                          <span className="text-xs font-bold text-emerald-400">Winner: {test.winner.toUpperCase()}</span>
                        </div>
                      )}

                      <div className="flex gap-2">
                        {test.status === 'draft' && (
                          <button
                            onClick={() => onStartTest(test.id)}
                            className="flex-1 py-1.5 text-xs font-bold flex items-center justify-center gap-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg hover:bg-emerald-500/20 transition-all"
                          >
                            <Play size={12} /> Start
                          </button>
                        )}
                        {test.status === 'running' && (
                          <button
                            onClick={() => onStopTest(test.id)}
                            className="flex-1 py-1.5 text-xs font-bold flex items-center justify-center gap-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-lg hover:bg-amber-500/20 transition-all"
                          >
                            <Square size={12} /> Stop
                          </button>
                        )}
                        {test.status !== 'running' && (
                          <button
                            onClick={() => onDeleteTest(test.id)}
                            className="py-1.5 px-3 text-xs font-bold flex items-center justify-center gap-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg hover:bg-rose-500/20 transition-all"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ABTestModal;
