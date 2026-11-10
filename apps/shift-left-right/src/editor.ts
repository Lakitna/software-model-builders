/**
 * The graph editor entry point — the module the tests and the manifest import.
 *
 * It keeps the public export shape (`createEditor`, the editor type) while the wiring body lives in
 * `editor/compose.ts`, so this entry stays under its size budget. See the editor skeleton in
 * `TARGET_ARCHITECTURE.md` §8.
 */

export { createEditor } from './editor/compose';
export type { EditorHost, GraphEditor } from './editor/host';
