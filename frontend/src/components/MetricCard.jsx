import React from 'react';

const MetricCard = ({ title, value, subtitle, icon: Icon, badge, color = 'cyan' }) => {
  const colorMap = {
    cyan: {
      border: 'hover:border-cyan-500/50',
      iconBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      badge: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
    },
    emerald: {
      border: 'hover:border-emerald-500/50',
      iconBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      badge: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    },
    red: {
      border: 'hover:border-red-500/50',
      iconBg: 'bg-red-500/10 text-red-400 border-red-500/20',
      badge: 'bg-red-500/20 text-red-400 border-red-500/30'
    },
    amber: {
      border: 'hover:border-amber-500/50',
      iconBg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30'
    }
  };

  const scheme = colorMap[color] || colorMap.cyan;

  return (
    <div className={`cyber-card ${scheme.border} transition-all duration-200 group`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400">{title}</p>
          <h3 className="text-2xl font-bold text-slate-100 font-mono mt-1 group-hover:text-cyan-400 transition-colors">
            {value}
          </h3>
        </div>
        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${scheme.iconBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">{subtitle}</span>
        {badge && (
          <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded border ${scheme.badge}`}>
            {badge}
          </span>
        )}
      </div>
    </div>
  );
};

export default MetricCard;
