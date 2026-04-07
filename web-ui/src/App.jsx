import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  AreaChart, 
  Area,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  DollarSign, 
  ShoppingCart, 
  Percent, 
  Search, 
  Plus, 
  Filter, 
  MoreVertical,
  Activity,
  ArrowUpRight,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import Sidebar from './components/Sidebar';
import KPICard from './components/KPICard';
import NotificationDropdown from './components/NotificationDropdown';
import FilterPanel from './components/FilterPanel';
import PriceManager from './components/PriceManager';
import AnalyticsView from './components/AnalyticsView';
import CompetitorView from './components/CompetitorView';
import SettingsView from './components/SettingsView';
import ABTestModal from './components/ABTestModal';
import useWebSocket from './hooks/useWebSocket';
import useABTesting from './hooks/useABTesting';

const API_BASE = 'http://localhost:5002/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [timeRange, setTimeRange] = useState('6M');
  const [toast, setToast] = useState(null);
  const [analyzingProduct, setAnalyzingProduct] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showABModal, setShowABModal] = useState(false);
  const [filters, setFilters] = useState({ category: '', status: '', minMargin: '' });

  // Dynamic State
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [elasticityData, setElasticityData] = useState([]);
  const [products, setProducts] = useState([]);
  const [isBatchRunning, setIsBatchRunning] = useState(false);

  // WebSocket integration
  const { isConnected, lastMessage, subscribe } = useWebSocket();
  const [wsEvents, setWsEvents] = useState([]);

  // A/B Testing integration
  const { tests, createTest, startTest, stopTest, deleteTest, fetchTests } = useABTesting();

  // Collect WebSocket events for notifications
  useEffect(() => {
    if (lastMessage) {
      setWsEvents(prev => [lastMessage, ...prev].slice(0, 50));
    }
  }, [lastMessage]);

  // Subscribe to WebSocket channels on connect
  useEffect(() => {
    if (isConnected) {
      subscribe('analytics');
      subscribe('competitors');
    }
  }, [isConnected, subscribe]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const fetchProducts = useCallback(async () => {
    try {
      const prodRes = await axios.get(`${API_BASE}/products`);
      setProducts(prodRes.data.data);
    } catch (err) {
      console.error('Failed to refresh products');
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [kpiRes, revRes, elRes, prodRes] = await Promise.all([
          axios.get(`${API_BASE}/analytics/dashboard`),
          axios.get(`${API_BASE}/analytics/revenue?range=${timeRange}`),
          axios.get(`${API_BASE}/analytics/elasticity`),
          axios.get(`${API_BASE}/products`)
        ]);
        
        setKpis(kpiRes.data.metrics);
        setRevenueData(revRes.data.data);
        setElasticityData(elRes.data.data);
        setProducts(prodRes.data.data);
      } catch (err) {
        showToast('Error loading dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [timeRange]);

  const handleAnalyze = async (product) => {
    setAnalyzingProduct({ ...product, isFetching: true });
    try {
       const res = await axios.post(`${API_BASE}/products/${product.id}/optimize`);
       setAnalyzingProduct({ 
         ...res.data.product, 
         optimization: res.data.optimization,
         isFetching: false 
       });
    } catch (err) {
       showToast('Failed to reach AI service');
       setAnalyzingProduct(null);
    }
  };

  const handleApplyScenario = async () => {
    if (!analyzingProduct?.optimization?.recommendedPrice) return;
    try {
      const res = await axios.patch(`${API_BASE}/products/${analyzingProduct.id}/apply-price`, {
        newPrice: parseFloat(analyzingProduct.optimization.recommendedPrice)
      });
      showToast(res.data.message);
      setAnalyzingProduct(null);
      fetchProducts(); // Refresh product list
    } catch (err) {
      showToast('Failed to apply price change');
    }
  };

  const handleBatchOptimization = async () => {
    if (products.length === 0) return;
    setIsBatchRunning(true);
    showToast(`Initiating background ML batch scan for ${products.length} SKUs...`);
    
    try {
       const res = await axios.post(`${API_BASE}/products/batch-optimize`);
       showToast(res.data.message || 'Batch optimization complete!');
       fetchProducts(); // Refresh products
    } catch (err) {
       showToast('Failed to execute batch process.');
    } finally {
       setIsBatchRunning(false);
    }
  };

  // Get unique categories for filter dropdown
  const categories = [...new Set(products.map(p => p.category))];

  // Filter products
  const getFilteredProducts = () => {
    return products.filter(p => {
      const matchesSearch = 
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCategory = !filters.category || p.category === filters.category;
      const matchesStatus = !filters.status || p.status === filters.status;
      const margin = ((p.price - p.cost) / p.price) * 100;
      const matchesMargin = !filters.minMargin || margin >= parseFloat(filters.minMargin);

      return matchesSearch && matchesCategory && matchesStatus && matchesMargin;
    });
  };

  const renderDashboard = () => {
    const filteredProducts = getFilteredProducts();

    return (
      <>
        {/* Header */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Executive Dashboard</h1>
            <p className="text-slate-400 mt-1 text-sm font-medium">Monitoring overall performance across {categories.length} categories.</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 group-hover:text-slate-300 transition-colors" size={18} />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products & SKUs..." 
                className="bg-slate-800/80 border border-white/5 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all w-64 shadow-xl"
              />
            </div>
            <NotificationDropdown events={wsEvents} />
            <button 
              onClick={() => setShowABModal(true)} 
              className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-600 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all shadow-lg shadow-emerald-500/20"
            >
              <Plus size={18} />
              New Experiment
            </button>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-96">
             <Loader2 className="animate-spin text-emerald-500 mb-4" size={48} />
             <p className="text-slate-400 font-medium">Loading API Data & Pre-warming ML Agents...</p>
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <KPICard title="Total Revenue" value={kpis?.totalRevenue?.value} change={kpis?.totalRevenue?.change} isPositive={kpis?.totalRevenue?.isPositive} icon={DollarSign} />
              <KPICard title="Gross Margin" value={kpis?.grossMargin?.value} change={kpis?.grossMargin?.change} isPositive={kpis?.grossMargin?.isPositive} icon={Percent} />
              <KPICard title="Avg Conversion" value={kpis?.avgConversion?.value} change={kpis?.avgConversion?.change} isPositive={kpis?.avgConversion?.isPositive} icon={ShoppingCart} />
              <KPICard title="Optimal Price Health" value={kpis?.optimalPriceHealth?.value} change={kpis?.optimalPriceHealth?.change} isPositive={kpis?.optimalPriceHealth?.isPositive} icon={Activity} />
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
              {/* Revenue Trend Area Chart */}
              <div className="lg:col-span-2 glass rounded-2xl p-6 border border-white/10 shadow-2xl relative overflow-hidden">
                <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-lg font-bold">Revenue Growth</h3>
                      <p className="text-sm text-slate-400">Monthly breakdown of sales performance</p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setTimeRange('YTD')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${timeRange === 'YTD' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 border-white/5 hover:border-emerald-500/50'}`}>YTD</button>
                      <button onClick={() => setTimeRange('6M')} className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${timeRange === '6M' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 border-white/5 hover:border-emerald-500/50'}`}>6M</button>
                    </div>
                </div>
                
                <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorMar" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                            <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                        <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                          itemStyle={{ color: '#fff' }}
                        />
                        <Area type="monotone" dataKey="revenue" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                        <Area type="monotone" dataKey="margin" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorMar)" />
                      </AreaChart>
                    </ResponsiveContainer>
                </div>
              </div>

              {/* Right Panel - Stats */}
              <div className="glass rounded-2xl p-6 border border-white/10 shadow-2xl">
                <h3 className="text-lg font-bold mb-6">Price Elasticity View</h3>
                <div className="h-64 mb-6">
                    <ResponsiveContainer width="100%" height="100%">
                      <ScatterChart margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis type="number" dataKey="price" name="Price" unit="$" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                        <YAxis type="number" dataKey="demand" name="Demand" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#1e293b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}/>
                        <Scatter name="Elasticity" data={elasticityData} fill="#10b981">
                          {elasticityData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={index > 4 ? "#3b82f6" : "#10b981"} />
                          ))}
                        </Scatter>
                      </ScatterChart>
                    </ResponsiveContainer>
                </div>
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl border border-white/5">
                      <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Elastic Category</span>
                      </div>
                      <span className="text-sm font-bold text-emerald-400">-2.4 avg</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-slate-800/40 rounded-xl border border-white/5">
                      <div className="flex items-center gap-3">
                          <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Inelastic Category</span>
                      </div>
                      <span className="text-sm font-bold text-blue-400">-0.8 avg</span>
                    </div>
                </div>
              </div>
            </div>

            {/* Product Table */}
            <div className="glass rounded-2xl border border-white/10 shadow-2xl mb-8 overflow-hidden">
              <div className="p-6 border-b border-white/5 flex justify-between items-center bg-white/5">
                  <h3 className="text-lg font-bold">Priority Pricing Opportunities</h3>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setShowFilters(!showFilters)}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                        showFilters ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-slate-800 border-white/5 hover:border-white/20'
                      }`}
                    >
                        <Filter size={14}/> Filters
                    </button>
                    <button 
                      onClick={handleBatchOptimization} 
                      disabled={isBatchRunning}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg text-white font-bold transition-all ${
                         isBatchRunning ? 'bg-emerald-500/50 cursor-not-allowed' : 'bg-emerald-500 hover:bg-emerald-600'
                      }`}
                    >
                        {isBatchRunning ? <><Loader2 size={14} className="animate-spin"/> Running Agents...</> : 'Run Batch Optimization'}
                    </button>
                  </div>
              </div>

              {/* Filter Panel */}
              <AnimatePresence>
                {showFilters && (
                  <div className="px-6 pt-4">
                    <FilterPanel
                      isOpen={showFilters}
                      onClose={() => setShowFilters(false)}
                      filters={filters}
                      setFilters={setFilters}
                      categories={categories}
                    />
                  </div>
                )}
              </AnimatePresence>
              
              <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-xs font-bold uppercase tracking-wider text-slate-500 border-b border-white/5 bg-slate-900/50">
                        <th className="px-6 py-4">Product / SKU</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4">Price / Cost</th>
                        <th className="px-6 py-4">Margin</th>
                        <th className="px-6 py-4">Elasticity</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredProducts.map((p) => (
                        <motion.tr  
                          key={p.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="hover:bg-white/5 transition-colors group"
                        >
                          <td className="px-6 py-4">
                            <div>
                              <p className="text-sm font-bold text-slate-200 group-hover:text-emerald-400 transition-colors uppercase">{p.name}</p>
                              <p className="text-xs text-slate-500 font-mono">{p.sku}</p>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="text-xs font-medium px-2 py-1 bg-slate-800 rounded-md border border-white/5 uppercase tracking-wide">{p.category}</span>
                          </td>
                          <td className="px-6 py-4 text-sm font-medium">
                            <span className="text-emerald-400">${p.price}</span>
                            <span className="text-slate-500 text-xs ml-2">(${p.cost})</span>
                          </td>
                          <td className="px-6 py-4 text-sm font-bold text-slate-300">
                            {Math.round(((p.price - p.cost)/p.price)*100)}%
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-1 bg-slate-800 rounded-full overflow-hidden w-20">
                                <div className="h-full bg-emerald-500/50" style={{ width: `${Math.min(100, Math.abs(p.elasticity) * 40)}%` }} />
                              </div>
                              <span className="text-xs font-mono text-slate-400">{p.elasticity}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sm">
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
                          </td>
                          <td className="px-6 py-4">
                            <button onClick={() => handleAnalyze(p)} className="p-1 px-3 text-[10px] font-bold border border-white/5 rounded-md hover:bg-white/10 transition-all text-slate-400 hover:text-white uppercase tracking-tighter">
                                Analyze
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </tbody>
                  </table>
              </div>
            </div>
          </>
        )}
      </>
    );
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return renderDashboard();
      case 'price-manager':
        return <PriceManager products={products} onRefresh={fetchProducts} showToast={showToast} />;
      case 'analytics':
        return <AnalyticsView />;
      case 'competitors':
        return <CompetitorView wsEvents={wsEvents} />;
      case 'settings':
        return <SettingsView showToast={showToast} />;
      default:
        return renderDashboard();
    }
  };

  return (
    <div className="flex bg-slate-950 min-h-screen text-slate-100">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        {renderTabContent()}

        {/* Footer info */}
        <div className="flex justify-between items-center text-xs text-slate-500 font-medium pb-8 border-t border-white/5 pt-4">
           <p>© 2024 OptimaPrice Engine. All analytics powered by Real-time ML agents.</p>
           <div className="flex gap-4">
              <span className="flex items-center gap-1"><ArrowUpRight size={12}/> API v2.1.0</span>
              {loading ? (
                <span className="flex items-center gap-1 text-amber-400"><Loader2 size={12} className="animate-spin"/> Syncing...</span>
              ) : (
                <span className={`flex items-center gap-1 ${isConnected ? 'text-emerald-400' : 'text-amber-400'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}/>
                  {isConnected ? 'WebSocket Live' : 'WebSocket Disconnected'}
                </span>
              )}
           </div>
        </div>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 bg-slate-800 border border-emerald-500/30 text-emerald-400 px-6 py-3 rounded-xl shadow-2xl z-50 font-semibold flex items-center justify-between"
          >
            {toast}
          </motion.div>
        )}

        {analyzingProduct && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setAnalyzingProduct(null)}
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border border-white/10 p-8 rounded-2xl max-w-md w-full shadow-2xl"
            >
              <h2 className="text-xl font-bold mb-2">Pricing Simulator</h2>
              <p className="text-sm text-slate-400 mb-6">Simulating optimization for {analyzingProduct.name}</p>
              
              {analyzingProduct.isFetching ? (
                 <div className="flex flex-col items-center justify-center py-12">
                   <Loader2 size={40} className="text-emerald-500 animate-spin mb-4" />
                   <div className="text-slate-300 font-medium">Contacting Python ML Engine...</div>
                   <div className="text-slate-500 text-xs mt-1">Calculating Bayesian Elasticity Regressions</div>
                 </div>
              ) : (
                 <>
                  <div className="space-y-4 mb-8">
                    <div className="bg-slate-800/50 p-4 rounded-xl border border-white/5 flex justify-between items-center">
                      <span className="text-slate-400">Current Price</span>
                      <span className="font-bold text-emerald-400">${analyzingProduct.price}</span>
                    </div>
                    
                    <div className="bg-slate-800/50 p-4 rounded-xl border border-white/5 flex justify-between items-center">
                      <span className="text-slate-400">Elasticity Score</span>
                      <span className="font-bold text-emerald-400 text-lg">{analyzingProduct.elasticity}</span>
                    </div>

                    <div className="bg-emerald-500/10 p-4 rounded-xl border border-emerald-500/20 flex flex-col justify-between">
                      <span className="text-emerald-500 font-semibold mb-2">AI Recommended Action</span>
                      <div className="flex gap-4 items-center">
                         <span className="text-2xl font-black text-white">{analyzingProduct.optimization?.action}</span>
                         <span className="text-emerald-400 bg-emerald-500/20 px-2 py-1 rounded-md text-sm font-bold">New: ${analyzingProduct.optimization?.recommendedPrice}</span>
                      </div>
                      <span className="text-slate-300 text-sm mt-3 border-t border-emerald-500/20 pt-3">
                        {analyzingProduct.optimization?.message}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <button onClick={() => setAnalyzingProduct(null)} className="flex-1 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 transition-all text-sm font-semibold">Dismiss</button>
                    <button onClick={handleApplyScenario} className="flex-1 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 transition-all text-white text-sm font-bold shadow-lg shadow-emerald-500/20">Apply Scenario</button>
                  </div>
                 </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* A/B Test Modal */}
      <ABTestModal
        isOpen={showABModal}
        onClose={() => setShowABModal(false)}
        products={products}
        tests={tests}
        onCreateTest={createTest}
        onStartTest={async (id) => { await startTest(id); showToast('A/B test started!'); }}
        onStopTest={async (id) => { await stopTest(id); showToast('A/B test stopped!'); }}
        onDeleteTest={async (id) => { await deleteTest(id); showToast('A/B test deleted'); }}
        showToast={showToast}
      />
    </div>
  );
}

export default App;
