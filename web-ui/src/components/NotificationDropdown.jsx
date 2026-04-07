import React, { useState, useRef, useEffect } from 'react';
import { Bell, X, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const NotificationDropdown = ({ events = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getIcon = (type) => {
    switch (type) {
      case 'competitor:price_changed': return <TrendingDown size={14} className="text-amber-400" />;
      case 'price:recommended': return <TrendingUp size={14} className="text-emerald-400" />;
      case 'price:updated': return <TrendingUp size={14} className="text-blue-400" />;
      default: return <AlertTriangle size={14} className="text-slate-400" />;
    }
  };

  const formatEvent = (event) => {
    if (!event) return {};
    switch (event.type) {
      case 'competitor:price_changed':
        return {
          title: `${event.data?.competitor} Price Change`,
          desc: `Product ${event.data?.productId}: $${event.data?.oldPrice?.toFixed(2)} → $${event.data?.newPrice?.toFixed(2)}`,
          time: event.data?.timestamp
        };
      case 'price:recommended':
        return {
          title: `Price Recommendation`,
          desc: `${event.data?.productName}: $${event.data?.recommendedPrice} (${event.data?.action})`,
          time: event.data?.timestamp
        };
      case 'analytics:updated':
        return {
          title: `Analytics Updated`,
          desc: `Revenue: ${event.data?.metrics?.totalRevenue?.value}`,
          time: event.data?.timestamp
        };
      default:
        return {
          title: event.type || 'Notification',
          desc: JSON.stringify(event.data).slice(0, 60),
          time: new Date().toISOString()
        };
    }
  };

  const hasNew = events.length > 0;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2.5 bg-slate-800/80 border border-white/5 rounded-xl text-slate-400 hover:text-slate-100 hover:border-white/20 transition-all shadow-xl relative"
      >
        <Bell size={20} />
        {hasNew && (
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-950 animate-pulse" />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="absolute right-0 top-12 w-80 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl z-[100] overflow-hidden"
          >
            <div className="p-4 border-b border-white/5 flex justify-between items-center">
              <h4 className="font-bold text-sm">Notifications</h4>
              <span className="text-xs text-slate-500">{events.length} events</span>
            </div>

            <div className="max-h-72 overflow-y-auto">
              {events.length === 0 ? (
                <div className="p-6 text-center text-slate-500 text-sm">
                  No real-time events yet.
                  <p className="text-xs mt-1 text-slate-600">WebSocket events will appear here.</p>
                </div>
              ) : (
                events.slice(0, 10).map((event, i) => {
                  const formatted = formatEvent(event);
                  return (
                    <div key={i} className="p-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 p-1.5 bg-slate-800 rounded-lg border border-white/5">
                          {getIcon(event.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-200 truncate">{formatted.title}</p>
                          <p className="text-xs text-slate-400 mt-0.5 truncate">{formatted.desc}</p>
                          <p className="text-[10px] text-slate-600 mt-1">
                            {formatted.time ? new Date(formatted.time).toLocaleTimeString() : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationDropdown;
