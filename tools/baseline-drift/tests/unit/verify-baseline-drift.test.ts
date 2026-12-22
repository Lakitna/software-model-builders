/**
`tools/baseline-drift/src/verify-baseline-drift.ts`: the `verify:baselines` gate fails when a
committed visual baseline moved, unless the run carries the one intentional-reseed signal,
`GATE_BASELINE_RESEED=1`.

The decision is pure, so these cases pin both branches without moving a real baseline: a moved path
reds on exit 1, and the same tree passes only under the exact flag value. RISK-tool-baseline-drift-01.
*/
import { describe, expect, it } from 'vitest';

import { evaluateBaselineDrift, RESEED_VARIABLE } from '../../src/verify-baseline-drift';

const MOVED =
    ' M apps/test-pyramid/tests/e2e/__screenshots__/firefox/visual.spec.ts/style-classic-dark.png\n';

describe('evaluateBaselineDrift (RISK-tool-baseline-drift-01)', () => {
    it('passes when no baseline moved', () => {
        expect(evaluateBaselineDrift('', {})).toStrictEqual({
            exitCode: 0,
            moved: [],
            reseeded: false,
        });
    });

    it('reds when a baseline moved', () => {
        const result = evaluateBaselineDrift(MOVED, {});

        expect(result.exitCode).toBe(1);
        expect(result.moved).toEqual([MOVED.trimEnd()]);
    });

    it('passes a moved baseline under GATE_BASELINE_RESEED=1', () => {
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: '1' })).toStrictEqual({
            exitCode: 0,
            moved: [MOVED.trimEnd()],
            reseeded: true,
        });
    });

    it('does not treat another value as the reseed signal', () => {
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: '0' }).exitCode).toBe(1);
        expect(evaluateBaselineDrift(MOVED, { [RESEED_VARIABLE]: 'true' }).exitCode).toBe(1);
    });
});
