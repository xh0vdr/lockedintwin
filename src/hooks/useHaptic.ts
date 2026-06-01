/**
 * useHaptic — small wrapper around navigator.vibrate with named presets.
 *
 *   const haptic = useHaptic();
 *   haptic("light");    // button tap
 *   haptic("medium");   // confirm
 *   haptic("heavy");    // error / streak break
 *   haptic("success");  // goal complete / reveal
 *
 * No-ops on platforms without the Vibration API (iOS Safari).
 */
export type HapticIntensity = "light" | "medium" | "heavy" | "success" | "tap";

const PATTERNS: Record<HapticIntensity, number | number[]> = {
  tap: 25,
  light: 50,
  medium: 100,
  heavy: [50, 50, 100],
  success: [40, 20, 40],
};

export function triggerHaptic(intensity: HapticIntensity = "light") {
  if (typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(PATTERNS[intensity]);
  } catch {
    // unsupported — silently ignore
  }
}

export function useHaptic() {
  return triggerHaptic;
}
