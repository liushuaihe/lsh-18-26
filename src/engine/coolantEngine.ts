import { CoolantLoop, Device, DeviceStatus, ThresholdAdjustment } from '../types';
import { isDeviceRunning } from './stateMachine';

export function evaluateCoolantBalance(
  loop: CoolantLoop,
  devices: Record<string, Device>
): CoolantLoop {
  const pump = devices[loop.pumpId];
  const pumpRunning = pump && isDeviceRunning(pump.status);
  if (!pumpRunning) {
    return { ...loop, isBalanced: false };
  }
  const flowOk = loop.flowRate >= loop.lowFlowThreshold;
  const pressureOk = loop.pressureDiff >= loop.nominalPressure * 0.6;
  return { ...loop, isBalanced: flowOk && pressureOk };
}

export function getLowFlowAdjustments(
  coolantLoops: Record<string, CoolantLoop>,
  devices: Record<string, Device>,
  deviceId: string
): ThresholdAdjustment[] {
  const adjustments: ThresholdAdjustment[] = [];
  const device = devices[deviceId];
  if (!device) return adjustments;

  for (const loop of Object.values(coolantLoops)) {
    if (!loop.downstreamDeviceIds.includes(deviceId)) continue;

    const pump = devices[loop.pumpId];
    const pumpRunning = pump && isDeviceRunning(pump.status);

    const flowRatio = loop.flowRate / loop.nominalFlow;
    if (!pumpRunning || flowRatio < 0.4) {
      adjustments.push({
        warningDelta: -12,
        criticalDelta: -10,
        fuseDelta: -7,
        reason: pumpRunning
          ? `${loop.name} 流量极低 (${loop.flowRate.toFixed(0)}/${loop.nominalFlow} L/min)`
          : `${loop.name} 冷却泵未运行`,
      });
    } else if (flowRatio < 0.7) {
      const severity = 1 - (flowRatio - 0.4) / 0.3;
      const delta = Math.round(severity * 6);
      adjustments.push({
        warningDelta: -delta - 2,
        criticalDelta: -delta - 1,
        fuseDelta: -Math.round(delta * 0.6),
        reason: `${loop.name} 流量偏低 (${loop.flowRate.toFixed(0)}/${loop.nominalFlow} L/min)`,
      });
    } else if (flowRatio < 0.95) {
      const severity = 1 - (flowRatio - 0.7) / 0.25;
      const delta = Math.round(severity * 3);
      adjustments.push({
        warningDelta: -delta,
        criticalDelta: -Math.max(0, delta - 1),
        fuseDelta: -Math.max(0, Math.round(delta * 0.5)),
        reason: `${loop.name} 流量略降 (${loop.flowRate.toFixed(0)}/${loop.nominalFlow} L/min)`,
      });
    }

    const pressureRatio = loop.pressureDiff / loop.nominalPressure;
    if (pressureRatio < 0.5) {
      adjustments.push({
        warningDelta: -6,
        criticalDelta: -4,
        fuseDelta: -3,
        reason: `${loop.name} 压差不足 (${loop.pressureDiff.toFixed(1)}/${loop.nominalPressure} bar)`,
      });
    } else if (pressureRatio < 0.7) {
      adjustments.push({
        warningDelta: -3,
        criticalDelta: -2,
        fuseDelta: -1,
        reason: `${loop.name} 压差偏低 (${loop.pressureDiff.toFixed(1)}/${loop.nominalPressure} bar)`,
      });
    }
  }

  return adjustments;
}

export function recomputeAllCoolantBalance(
  coolantLoops: Record<string, CoolantLoop>,
  devices: Record<string, Device>
): Record<string, CoolantLoop> {
  const result: Record<string, CoolantLoop> = {};
  for (const [id, loop] of Object.entries(coolantLoops)) {
    result[id] = evaluateCoolantBalance(loop, devices);
  }
  return result;
}

export function getCoolantStatusSummary(
  coolantLoops: Record<string, CoolantLoop>,
  devices: Record<string, Device>
): { total: number; balanced: number; unbalanced: number; lowFlow: number } {
  const loops = Object.values(coolantLoops);
  return {
    total: loops.length,
    balanced: loops.filter(l => {
      const pump = devices[l.pumpId];
      const pumpRunning = pump && isDeviceRunning(pump.status);
      return pumpRunning && l.isBalanced;
    }).length,
    unbalanced: loops.filter(l => {
      const pump = devices[l.pumpId];
      const pumpRunning = pump && isDeviceRunning(pump.status);
      return !pumpRunning || !l.isBalanced;
    }).length,
    lowFlow: loops.filter(l => l.flowRate < l.lowFlowThreshold).length,
  };
}
