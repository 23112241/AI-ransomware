import React from 'react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ReferenceLine,
  Area,
  ComposedChart
} from 'recharts';
import { Activity, Zap } from 'lucide-react';

const EntropyChart = ({ data, threshold = 7.20 }) => {
  return (
    <div className="cyber-card relative">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              Shannon Byte Entropy Telemetry
              <span className="flex items-center gap-1 text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                LIVE STREAM
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">Real-time byte randomness ($H(X)$ from 0.0 to 8.0) & write burst velocity</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-cyan-400" />
            <span className="text-slate-300">Entropy $H(X)$</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded bg-amber-400" />
            <span className="text-slate-300">Mod Rate (ops/s)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-red-500 border-b border-dashed border-red-500" />
            <span className="text-red-400">Threat Threshold (7.20)</span>
          </div>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="entropyGlow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00f0ff" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#00f0ff" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f293d" vertical={false} />
            <XAxis dataKey="timestamp" stroke="#64748b" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
            <YAxis yAxisId="left" domain={[0, 8.5]} stroke="#64748b" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
            <YAxis yAxisId="right" orientation="right" stroke="#64748b" tick={{ fontSize: 10, fontFamily: 'monospace' }} />
            
            <Tooltip
              contentStyle={{
                backgroundColor: '#111726',
                borderColor: '#1f293d',
                borderRadius: '0.75rem',
                fontSize: '12px',
                fontFamily: 'monospace',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)'
              }}
              formatter={(val, name) => [
                name === 'entropy' ? `${val} / 8.00 bits` : `${val} ops/sec`,
                name === 'entropy' ? 'Shannon Entropy' : 'I/O Rate'
              ]}
            />
            
            <ReferenceLine yAxisId="left" y={threshold} stroke="#ef4444" strokeDasharray="4 4" label={{ value: 'RANSOM THRESHOLD 7.20', fill: '#ef4444', fontSize: 10, position: 'top' }} />

            <Area yAxisId="left" type="monotone" dataKey="entropy" fill="url(#entropyGlow)" stroke="#00f0ff" strokeWidth={2} dot={{ r: 2, fill: '#00f0ff' }} activeDot={{ r: 5, fill: '#00f0ff' }} />
            <Line yAxisId="right" type="monotone" dataKey="modificationRate" stroke="#f59e0b" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default EntropyChart;
