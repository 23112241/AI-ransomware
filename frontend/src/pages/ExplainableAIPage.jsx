import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { 
  BrainCircuit, 
  HelpCircle, 
  ShieldCheck, 
  ShieldAlert, 
  Cpu, 
  ArrowRight,
  TrendingUp,
  Info
} from 'lucide-react';

const ExplainableAIPage = () => {
  const [entropyMean, setEntropyMean] = useState(7.94);
  const [entropyDelta, setEntropyDelta] = useState(4.2);
  const [modificationRate, setModificationRate] = useState(85.0);
  const [massRenameCount, setMassRenameCount] = useState(25);
  const [suspiciousExtRatio, setSuspiciousExtRatio] = useState(0.9);
  const [canaryTouched, setCanaryTouched] = useState(1);
  const [processCpu, setProcessCpu] = useState(85.0);
  
  const [explanation, setExplanation] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleExplain = async () => {
    setLoading(true);
    try {
      const payload = {
        entropy_mean: Number(entropyMean),
        entropy_delta: Number(entropyDelta),
        modification_rate: Number(modificationRate),
        mass_rename_count: Number(massRenameCount),
        suspicious_extension_ratio: Number(suspiciousExtRatio),
        canary_touched: Number(canaryTouched),
        file_type_diversity_drop: Number(suspiciousExtRatio > 0.5 ? 0.85 : 0.1),
        process_cpu_spike: Number(processCpu),
        traversal_depth_rate: Number(modificationRate * 0.3)
      };

      const res = await api.post('/api/v1/xai/explain', payload);
      setExplanation(res.data);
    } catch (e) {
      console.error('XAI evaluation failed:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleExplain();
  }, []);

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-cyan-400" />
          Explainable AI (XAI) Threat Attribution Inspector
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Detailed transparency into machine learning feature weights, SHAP-style attribution, and natural language decision reasoning.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Telemetry Feature Adjuster (4 Cols) */}
        <div className="lg:col-span-4 cyber-card space-y-4">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            Simulate Input Feature Vector
          </h2>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1">
                <span>Shannon Entropy Mean:</span>
                <span className="font-mono text-cyan-400 font-bold">{entropyMean} / 8.0</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="8.0"
                step="0.05"
                value={entropyMean}
                onChange={(e) => setEntropyMean(e.target.value)}
                className="w-full accent-cyan-400 bg-slate-800 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1">
                <span>Entropy Delta Jump:</span>
                <span className="font-mono text-cyan-400 font-bold">+{entropyDelta}</span>
              </div>
              <input
                type="range"
                min="0.0"
                max="6.0"
                step="0.1"
                value={entropyDelta}
                onChange={(e) => setEntropyDelta(e.target.value)}
                className="w-full accent-cyan-400 bg-slate-800 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1">
                <span>File Mod Rate (ops/sec):</span>
                <span className="font-mono text-cyan-400 font-bold">{modificationRate}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="150"
                step="1"
                value={modificationRate}
                onChange={(e) => setModificationRate(e.target.value)}
                className="w-full accent-cyan-400 bg-slate-800 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1">
                <span>Mass Renames in Window:</span>
                <span className="font-mono text-cyan-400 font-bold">{massRenameCount}</span>
              </div>
              <input
                type="range"
                min="0"
                max="50"
                value={massRenameCount}
                onChange={(e) => setMassRenameCount(e.target.value)}
                className="w-full accent-cyan-400 bg-slate-800 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between font-medium text-slate-300 mb-1">
                <span>Canary Decoy Breached?</span>
                <span className={`font-mono font-bold ${canaryTouched ? 'text-red-400' : 'text-emerald-400'}`}>
                  {canaryTouched ? 'YES (TRIPPED)' : 'NO (SAFE)'}
                </span>
              </div>
              <select
                value={canaryTouched}
                onChange={(e) => setCanaryTouched(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono"
              >
                <option value="1">1 - Canary Decoy File Modified/Breached</option>
                <option value="0">0 - Canary Files Untouched</option>
              </select>
            </div>

            <button
              onClick={handleExplain}
              disabled={loading}
              className="cyber-btn-primary w-full py-2.5 mt-2"
            >
              <span>{loading ? 'Recalculating Attribution...' : 'Evaluate & Explain'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right XAI Breakdown (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {explanation && (
            <>
              {/* Classification Outcome Card */}
              <div className={`p-4 rounded-xl border ${
                explanation.is_ransomware
                  ? 'bg-red-950/30 border-red-500/50 shadow-glow-red/20'
                  : 'bg-emerald-950/30 border-emerald-500/50 shadow-glow-emerald/20'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {explanation.is_ransomware ? (
                      <ShieldAlert className="w-6 h-6 text-red-400" />
                    ) : (
                      <ShieldCheck className="w-6 h-6 text-emerald-400" />
                    )}
                    <div>
                      <h3 className="font-bold text-sm text-white">
                        Classification: {explanation.is_ransomware ? 'MALICIOUS RANSOMWARE' : 'BENIGN OPERATING BEHAVIOR'}
                      </h3>
                      <p className="text-xs text-slate-300 font-mono">
                        Threat Level: <span className="font-bold">{explanation.threat_level}</span> | AI Confidence: <span className="text-cyan-400 font-bold">{Math.round(explanation.confidence_score * 100)}%</span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-200">
                  <p className="font-semibold text-cyan-300 mb-1 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    SOC Natural Language Rationale:
                  </p>
                  <p className="text-slate-300 leading-relaxed font-sans">{explanation.natural_language_summary}</p>
                </div>
              </div>

              {/* Feature Attribution Weights */}
              <div className="cyber-card space-y-3">
                <h3 className="text-sm font-bold text-slate-100 flex items-center justify-between">
                  <span>Feature Attribution & Risk Weight Breakdown</span>
                  <span className="text-[11px] font-mono text-slate-400">SHAP-Approximation</span>
                </h3>

                <div className="space-y-3">
                  {explanation.feature_breakdown && explanation.feature_breakdown.map((feat, idx) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-slate-200 uppercase">
                          {feat.feature_name.replace(/_/g, ' ')}
                        </span>
                        <div className="flex items-center gap-2 font-mono">
                          <span className="text-slate-400">Value: <span className="text-white font-bold">{feat.observed_value}</span></span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            feat.impact_level === 'CRITICAL_TRIPWIRE' || feat.impact_level === 'HIGH_RISK'
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : feat.impact_level === 'MEDIUM_RISK'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {feat.impact_level}
                          </span>
                        </div>
                      </div>

                      {/* Weight Bar */}
                      <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            feat.contribution_score > 0 ? 'bg-gradient-to-r from-red-500 to-rose-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(Math.abs(feat.contribution_score) * 100, 100)}%` }}
                        />
                      </div>

                      <p className="text-[11px] text-slate-400 mt-1">{feat.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExplainableAIPage;
