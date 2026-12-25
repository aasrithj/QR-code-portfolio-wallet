export interface Spring {
  value: number;
  velocity: number;
}

/**
 * Critically damped spring: eases in as well as out, never overshoots, and keeps its speed when the
 * target changes halfway. `time` is roughly how many seconds it lags behind the target.
 */
export function springTo(s: Spring, target: number, time: number, dt: number): number {
  const omega = 2 / time;
  const decay = Math.exp(-omega * dt);
  const offset = s.value - target;
  const push = (s.velocity + omega * offset) * dt;
  s.velocity = (s.velocity - omega * push) * decay;
  s.value = target + (offset + push) * decay;
  return s.value;
}
