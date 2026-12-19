/**
 * A structured clone of `base` with `patch` overlaid, for building deliberately altered test inputs
 * without touching the shared fixture the other cases read.
 */
export function patched<T extends object>(base: T, patch: object): T {
    return Object.assign(structuredClone(base), patch);
}
