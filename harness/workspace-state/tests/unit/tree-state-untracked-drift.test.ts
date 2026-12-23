/**
The `untrackedDrift` case of the shared tree primitives in `harness/workspace-state/src/tree-state.ts`.

The comparison the gate, `check-result` and `board audit` share: two untracked maps, and the paths that
agree in neither membership nor digest. A path only the record has was deleted; a path only the
checkout has was added after the gate.
*/
import { describe, expect, it } from 'vitest';

import { untrackedDrift } from '../../src/index';

describe('untrackedDrift', () => {
    // RISK-harness-workspace-state-16: `untrackedDrift` names a changed digest and a path present in
    // only one map; returning `[]` would read a drifted record as clean.
    it('names a changed, a deleted and an added untracked path', () => {
        const stored = { 'changed.txt': 'aaaaaaaaaaaa', 'deleted.txt': 'bbbbbbbbbbbb' };
        const current = { 'changed.txt': 'cccccccccccc', 'added.txt': 'dddddddddddd' };

        expect(untrackedDrift(stored, current)).toStrictEqual([
            'added.txt',
            'changed.txt',
            'deleted.txt',
        ]);
    });
});
