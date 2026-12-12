/** How long a glide across the whole volume range takes */
const FULL_RANGE_MS = 2000;
/** How often a glide moves the volume */
export const GLIDE_STEP_MS = 16;

/**
 * Move a volume toward its target at a fixed speed. A glide keeps one speed
 * however the target moves, so a drag that keeps retargeting glides just like
 * a single click does.
 */
export function stepToward(current: number, target: number, elapsedMs: number) {
  const maxStep = elapsedMs / FULL_RANGE_MS;
  const diff = target - current;
  if (Math.abs(diff) <= maxStep) return target;
  return current + Math.sign(diff) * maxStep;
}
