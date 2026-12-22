/**
 * Building deliberately altered test inputs
 *
 * Unit and end-to-end specs patch a known-good fixture without touching the shared object the
 * other cases read. `structuredClone` detaches the copy and `Object.assign` overlays the patch, so
 * every suite builds its altered input the same way.
 */

/**
 * A structured clone of `base` with `patch` overlaid.
 */
export function patched<T extends object>(base: T, patch: object): T {
    return Object.assign(structuredClone(base), patch);
}
