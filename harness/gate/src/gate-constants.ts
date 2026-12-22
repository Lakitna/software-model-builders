/**
The gate's one gate-name list and path-safe ticket-id pattern: every entry and the result checker
validate against the same pair, so they cannot drift. Kept in a sibling module, the shape
`gate-lock.ts` established, so the entries and the result checker can import the pair without
pulling `gate.ts`'s `main` guard and lock into their bundles.
*/
export const GATES: readonly string[] = ['verify', 'test'];
export const TICKET = /^[a-z0-9][a-z0-9-]*$/u;
