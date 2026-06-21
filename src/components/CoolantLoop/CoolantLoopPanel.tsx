import React from 'react';
import { useMonitorStore } from '../../store/useMonitorStore';
import { getCoolantStatusSummary } from '../../engine/coolantEngine';
import { Droplets, Gauge, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const CoolantLoopPanel: React.FC = () => {
  const { coolantLoops, devices, setCoolantFlowRate, setCoolantPressureDiff } = useMonitorStore();
  const summary = getCoolantStatusSummary(coolantLoops, devices);

  return (
    <div className="rounded-lg border border-cyber-line bg-cyber-panel/70 p-3 relative overflow-hidden hud-corner flex-shrink-0 max-h-[45%] overflow-y-auto">
      <div className="absolute inset-0 pointer-events-none opacity-30 bg-grid-cyber" />
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-orbitron text-sm tracking-[0.2em] text-cyber-cyan neon-text-cyan flex items-center gap-2">
            <Droplets size={16} />
            水路平衡监控
          </h2>
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className="px-2 py-1 rounded bg-emerald-900/30 text-emerald-400 border border-emerald-500/40">
              {summary.balanced} 平衡
            </span>
            {summary.unbalanced > 0 && (
              <span className="px-2 py-1 rounded bg-rose-900/30 text-rose-400 border border-rose-500/40 animate-blink-led">
                {summary.unbalanced} 失衡
              </span>
            )}
            {summary.lowFlow > 0 && (
              <span className="px-2 py-1 rounded bg-amber-900/30 text-amber-400 border border-amber-500/40">
                {summary.lowFlow} 低流量
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {Object.values(coolantLoops).map(loop => {
            const pump = devices[loop.pumpId];
            const pumpRunning = pump && (pump.status === 'on' || pump.status === 'standby');
            const flowRatio = loop.flowRate / loop.nominalFlow;
            const pressureRatio = loop.pressureDiff / loop.nominalPressure;
            const isLowFlow = loop.flowRate < loop.lowFlowThreshold;
            const isLowPressure = pressureRatio < 0.7;

            const flowBarColor = isLowFlow
              ? 'bg-rose-500'
              : flowRatio < 0.8
                ? 'bg-amber-400'
                : 'bg-emerald-400';
            const pressureBarColor = isLowPressure
              ? 'bg-rose-500'
              : pressureRatio < 0.8
                ? 'bg-amber-400'
                : 'bg-emerald-400';

            return (
              <div
                key={loop.id}
                className={`rounded border p-3 transition-all ${
                  !loop.isBalanced
                    ? 'border-rose-500/60 bg-rose-950/20'
                    : 'border-cyber-line/50 bg-cyber-card/40'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-orbitron text-xs tracking-wider text-slate-200">
                      {loop.name}
                    </span>
                    <span className="text-[10px] font-mono text-cyber-grey">
                      [{loop.id}]
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {!pumpRunning && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-700/50 text-slate-500 border border-slate-600/40">
                        泵未运行
                      </span>
                    )}
                    {loop.isBalanced ? (
                      <CheckCircle2 size={13} className="text-emerald-400" />
                    ) : (
                      <AlertTriangle size={13} className="text-amber-400 animate-pulse" />
                    )}
                  </div>
                </div>

                <div className="mb-3 text-[10px] font-mono text-slate-500">
                  泵: {pump?.name || loop.pumpId} · 下游: {loop.downstreamDeviceIds.map(id => devices[id]?.name || id).join('、')}
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1 text-[10px] font-mono">
                        <Droplets size={11} className={isLowFlow ? 'text-rose-400' : 'text-cyber-cyan'} />
                        <span className={isLowFlow ? 'text-rose-300' : 'text-slate-300'}>
                          流量 {loop.flowRate.toFixed(0)} L/min
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        额定 {loop.nominalFlow} · 低流量阈值 {loop.lowFlowThreshold}
                      </div>
                    </div>
                    <div className="relative h-2 bg-slate-800/60 rounded-full overflow-hidden">
                      <div
                        className={`absolute inset-y-0 left-0 rounded-full transition-all duration-200 ${flowBarColor}`}
                        style={{ width: `${Math.min(100, flowRatio * 100)}%` }}
                      />
                      <div
                        className="absolute inset-y-0 w-0.5 bg-amber-500/80"
                        style={{ left: `${(loop.lowFlowThreshold / loop.nominalFlow) * 100}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={loop.nominalFlow * 1.2}
                      step={1}
                      value={loop.flowRate}
                      onChange={e => setCoolantFlowRate(loop.id, Number(e.target.value))}
                      className="w-full mt-1 accent-cyber-cyan h-1 cursor-pointer"
                      style={{ accentColor: isLowFlow ? '#f43f5e' : '#00F0FF' }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1 text-[10px] font-mono">
                        <Gauge size={11} className={isLowPressure ? 'text-rose-400' : 'text-cyber-cyan'} />
                        <span className={isLowPressure ? 'text-rose-300' : 'text-slate-300'}>
                          压差 {loop.pressureDiff.toFixed(1)} bar
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        额定 {loop.nominalPressure} · 最低 {loop.nominalPressure * 0.6} bar
                      </div>
                    </div>
                    <div className="relative h-2 bg-slate-800/60 rounded-full overflow-hidden">
                      <div
                        className={`absolute inset-y-0 left-0 rounded-full transition-all duration-200 ${pressureBarColor}`}
                        style={{ width: `${Math.min(100, pressureRatio * 100)}%` }}
                      />
                      <div
                        className="absolute inset-y-0 w-0.5 bg-amber-500/80"
                        style={{ left: '60%' }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={loop.nominalPressure * 1.5}
                      step={0.1}
                      value={loop.pressureDiff}
                      onChange={e => setCoolantPressureDiff(loop.id, Number(e.target.value))}
                      className="w-full mt-1 accent-cyber-cyan h-1 cursor-pointer"
                      style={{ accentColor: isLowPressure ? '#f43f5e' : '#00F0FF' }}
                    />
                  </div>
                </div>

                {!loop.isBalanced && (
                  <div className="mt-2 text-[10px] font-mono text-amber-400/90 flex items-center gap-1 px-1">
                    <AlertTriangle size={10} />
                    {isLowFlow && '流量低于阈值，下游设备温度阈值收紧'}
                    {isLowFlow && isLowPressure && '；'}
                    {isLowPressure && '压差不足，冷却效率下降'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
