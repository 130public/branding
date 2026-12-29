export function advanceMotion(current, target, seconds) {
  const blend = 1 - Math.exp(-2.5 * seconds);
  return {
    x: current.x + (target.x - current.x) * blend,
    z: current.z + (target.z - current.z) * blend
  };
}
