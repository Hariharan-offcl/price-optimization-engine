import React from 'react';
import { 
  LayoutDashboard, 
  Tag, 
  BarChart3, 
  Users, 
  TrendingUp, 
  Settings, 
  Bell,
  Search,
  ChevronRight
} from 'lucide-react';

const SidebarItem = ({ icon: Icon, label, active = false, onClick }) => (
  <div 
    onClick={onClick}
    className={`flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200 ${
    active 
      ? 'bg-emerald-500/10 text-emerald-400 border-r-2 border-emerald-500' 
      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
  }`}>
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </div>
);

const Sidebar = ({ activeTab, setActiveTab }) => {
  return (
    <div className="w-64 h-screen glass border-r flex flex-col p-4 fixed left-0 top-0 z-50">
      <div className="flex items-center gap-2 px-4 mb-8">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
          <TrendingUp className="text-white" size={20} />
        </div>
        <span className="text-xl font-bold gradient-text">OptimaPrice</span>
      </div>

      <nav className="flex-1 space-y-2">
        <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
        <SidebarItem icon={Tag} label="Price Manager" active={activeTab === 'price-manager'} onClick={() => setActiveTab('price-manager')} />
        <SidebarItem icon={BarChart3} label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
        <SidebarItem icon={Users} label="Competitors" active={activeTab === 'competitors'} onClick={() => setActiveTab('competitors')} />
        <SidebarItem icon={Settings} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
      </nav>

      <div className="mt-auto p-4 bg-slate-800/50 rounded-xl border border-white/5">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-blue-500" />
          <div>
            <p className="text-sm font-semibold">Alex Rivera</p>
            <p className="text-xs text-slate-500">Pricing Manager</p>
          </div>
        </div>
        <button className="w-full py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-medium transition-colors">
          View Profile
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
