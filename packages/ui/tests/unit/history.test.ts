/**
 * Contract tests for the shared snapshot history (`REQ-pkg-ui-01`, and REQ-03/REQ-04 undo/redo
 * requirements; the keyboard/toolbar wiring stays covered by the apps' e2e suites).
 */
import { describe, expect, it } from 'vitest';

import { HISTORY_LIMIT, SnapshotHistory } from '../../src/index';

interface Numbered {
    v: number;
}

/**
The value 9999 stands in for a corrupt snapshot: parse rejects it. (Deliberately outside the
0..104 range the cap test pushes.)
*/
function isNumbered(value: unknown): value is Numbered {
    return (
        typeof value === 'object' && value !== null && 'v' in value && typeof value.v === 'number'
    );
}

function parse(raw: unknown): Numbered | undefined {
    if (!isNumbered(raw)) {
        return undefined;
    }
    return raw.v === 9999 ? undefined : raw;
}

describe('REQ-pkg-ui-01 SnapshotHistory', () => {
    it('starts with nothing to undo or redo', () => {
        const history = new SnapshotHistory(parse);
        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(false);
        expect(history.step(-1)).toBeUndefined();
    });

    it('ignores a push identical to the current state', () => {
        const history = new SnapshotHistory(parse);
        history.reset({ v: 1 });
        history.push({ v: 1 });
        expect(history.canUndo()).toBe(false);
    });

    it('steps back and forward through parsed models', () => {
        const history = new SnapshotHistory(parse);
        history.push({ v: 1 });
        history.push({ v: 2 });
        history.push({ v: 3 });
        expect(history.step(-1)).toEqual({ v: 2 });
        expect(history.step(-1)).toEqual({ v: 1 });
        expect(history.step(-1)).toBeUndefined();
        expect(history.step(1)).toEqual({ v: 2 });
        expect(history.canRedo()).toBe(true);
    });

    it('drops the redo tail when a new state is pushed', () => {
        const history = new SnapshotHistory(parse);
        history.push({ v: 1 });
        history.push({ v: 2 });
        history.push({ v: 3 });
        history.step(-1);
        history.push({ v: 4 });
        expect(history.step(1)).toBeUndefined();
        expect(history.step(-1)).toEqual({ v: 2 });
    });

    it('leaves the position untouched when a snapshot fails to parse', () => {
        const history = new SnapshotHistory(parse);
        history.push({ v: 1 });
        history.push({ v: 9999 });
        expect(history.step(-1)).toEqual({ v: 1 });
        expect(history.step(1)).toBeUndefined(); // redo hits the corrupt entry…
        expect(history.canRedo()).toBe(true); // …and the position did not move
    });

    it('reset starts over from one state', () => {
        const history = new SnapshotHistory(parse);
        history.push({ v: 1 });
        history.push({ v: 2 });
        history.reset({ v: 9 });
        expect(history.canUndo()).toBe(false);
        expect(history.step(-1)).toBeUndefined();
    });

    it('caps the snapshots at the limit, dropping the oldest', () => {
        const history = new SnapshotHistory(parse);
        for (let value = 0; value <= HISTORY_LIMIT + 4; value++) {
            history.push({ v: value });
        }
        let steps = 0;
        while (history.step(-1) !== undefined) {
            steps++;
        }
        expect(steps).toBe(HISTORY_LIMIT - 1);
    });
});
