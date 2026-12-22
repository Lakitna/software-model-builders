/**
The one `RISK`/`REQ` id grammar: `REQ-NN` and `REQ-<app|harness|pkg|tool>-<tag>-NN` (and the `RISK`
mirrors).

`verify:risks` scans citations and `Requirements` rows with this marker (`MARKER`) and `check-result`
scans a Result with the same token set (`IDENTIFIER`), so a future id shape is an
`agent_memory/tests.md` change in one place, not a per-module regex. A sibling module, the
`gate-constants.ts` shape, so both entries import it without pulling an entry's `main`. The scheme
(flat vs namespaced, two-digit suffix, dashes in the tag) lives in `agent_memory/tests.md`.
*/
export const MARKER =
    /\b(?:REQ|RISK)-(?:app|harness|pkg|tool)-[a-z0-9]+(?:-[a-z0-9]+)*-\d{2}\b|\b(?:REQ|RISK)-\d{2}\b/gu;

/**
Whether an id the marker matched is a requirement. The marker accepts either prefix, so every caller
that needs the distinction asks here rather than re-spelling `startsWith('REQ-')`.
*/
export const isRequirementId = (id: string): boolean => id.startsWith('REQ-');

/**
Whether an id the marker matched is a risk.
*/
export const isRiskId = (id: string): boolean => id.startsWith('RISK-');
