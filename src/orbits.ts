/**
 * Orbital motion helpers.
 *
 * Real orbital periods span 88 days (Mercury) to 165 years (Neptune). Rendered
 * at a single playback speed, the inner planets would be an unreadable blur
 * while the outer ones appeared frozen, so the speeds below are compressed with
 * a power curve. What is preserved is the *ordering* of the periods and the
 * direction of travel (negative moon periods such as Triton's stay retrograde).
 *
 * Everything here is pure and frame-rate independent, which keeps it unit
 * testable and keeps the animation loop free of magic numbers.
 */

/** Global multiplier applied to every angular step per rendered second. */
export const ORBIT_TIME_SCALE = 0.35;

const PLANET_SPEED_GAIN = 0.9;
const PLANET_SPEED_POWER = 0.6;
const MOON_SPEED_GAIN = 1.2;
const MOON_SPEED_CAP = 5;
/** Earth's Moon, in days — the reference point for moon speeds. */
const MOON_REFERENCE_DAYS = 27.3;

/**
 * Angular speed for a planet, in radians per rendered second at 1x speed.
 * @param periodYears sidereal orbital period in Earth years; must be > 0.
 */
export function planetAngularSpeed(periodYears: number): number {
  if (!Number.isFinite(periodYears) || periodYears <= 0) {
    throw new Error(`planetAngularSpeed: period must be a positive number, got ${periodYears}`);
  }
  return PLANET_SPEED_GAIN / Math.pow(periodYears, PLANET_SPEED_POWER);
}

/**
 * Angular speed for a moon, in radians per rendered second at 1x speed.
 * The sign follows the orbit direction: negative periods are retrograde.
 * @param periodDays sidereal orbital period in Earth days; must be non-zero.
 */
export function moonAngularSpeed(periodDays: number): number {
  if (!Number.isFinite(periodDays) || periodDays === 0) {
    throw new Error(`moonAngularSpeed: period must be a non-zero number, got ${periodDays}`);
  }
  const direction = periodDays < 0 ? -1 : 1;
  const magnitude = Math.min(
    MOON_SPEED_CAP,
    MOON_SPEED_GAIN * Math.sqrt(MOON_REFERENCE_DAYS / Math.abs(periodDays))
  );
  return direction * magnitude;
}

/** Wraps an angle into `[0, 2π)` so long sessions cannot lose float precision. */
export function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  const wrapped = angle % twoPi;
  return wrapped < 0 ? wrapped + twoPi : wrapped;
}

/**
 * Position on a circular orbit in the XZ plane.
 * Returns `[x, z]`; the scene keeps every orbit flat and tilted via groups.
 */
export function orbitXZ(angle: number, distance: number): [number, number] {
  return [Math.cos(angle) * distance, Math.sin(angle) * distance];
}

/**
 * Advance an angle by one frame.
 * @param dt elapsed seconds (already clamped by the caller)
 * @param speed playback multiplier; 0 pauses the orbit
 */
export function advanceAngle(angle: number, omega: number, speed: number, dt: number): number {
  return wrapAngle(angle + omega * speed * ORBIT_TIME_SCALE * dt);
}
