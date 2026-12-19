/**
 * Component tests for the undo/redo snapshot history that backs the toolbar buttons and the
 * Ctrl+Z / Ctrl+Y shortcuts (RISK-pkg-ui-14). The mechanism itself is `@repo/ui`'s
 * SnapshotHistory (contract-tested in packages/ui/tests); this file keeps the app-side half:
 * the real `parseModel` revalidation over real graph models.
 */
import { SnapshotHistory } from '@repo/ui';
import { describe, expect, it } from 'vitest';

import { parseModel } from '../../src/model';
import { makeModel } from './fixtures';

describe('RISK-pkg-ui-14 undo/redo history', () => {
    it('starts with nothing to undo or redo', () => {
        const history = new SnapshotHistory(parseModel);
        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(false);
        expect(history.step(-1)).toBeUndefined();
        expect(history.step(1)).toBeUndefined();
    });

    it('treats a repeated push of the same model as a no-op', () => {
        const history = new SnapshotHistory(parseModel);
        const model = makeModel({ title: 'A' });

        for (const state of [model, model]) {
            history.push(state);
        }
        expect(history.canUndo()).toBe(false);
    });

    it('steps back and forward over recorded states', () => {
        const history = new SnapshotHistory(parseModel);
        const states = [makeModel({ title: 'A' }), makeModel({ title: 'B' })];
        for (const state of states) {
            history.push(state);
        }

        expect(history.canUndo()).toBe(true);
        const undone = history.step(-1);
        expect(undone === undefined ? undefined : undone.title).toBe('A');
        expect(history.canRedo()).toBe(true);
        const redone = history.step(1);
        expect(redone === undefined ? undefined : redone.title).toBe('B');
        expect(history.canRedo()).toBe(false);
    });

    it('drops the redo tail when a new state is pushed after an undo', () => {
        const history = new SnapshotHistory(parseModel);
        const states = [makeModel({ title: 'A' }), makeModel({ title: 'B' })];
        for (const state of states) {
            history.push(state);
        }
        history.step(-1);

        history.push(makeModel({ title: 'C' }));
        expect(history.canRedo()).toBe(false);
        expect(history.step(1)).toBeUndefined();
        const restored = history.step(-1);
        expect(restored === undefined ? undefined : restored.title).toBe('A');
    });

    it('caps the history at 100 states and returns undefined past the oldest', () => {
        const history = new SnapshotHistory(parseModel);
        for (let index = 0; index < 150; index += 1) {
            history.push(makeModel({ title: `T${String(index)}` }));
        }

        let steps = 0;
        while (history.step(-1) !== undefined) {
            steps += 1;
        }

        // 100 retained states means 99 steps back before the boundary.
        expect(steps).toBe(99);
    });

    it('reset collapses the history to a single state', () => {
        const history = new SnapshotHistory(parseModel);
        const states = [makeModel({ title: 'A' }), makeModel({ title: 'B' })];
        for (const state of states) {
            history.push(state);
        }

        history.reset(makeModel({ title: 'Z' }));
        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(false);
        expect(history.step(1)).toBeUndefined();
        expect(history.step(-1)).toBeUndefined();
    });

    it('hands back a detached model, not a live reference into the history', () => {
        const history = new SnapshotHistory(parseModel);
        const original = makeModel({ title: 'A' });
        for (const state of [original, makeModel({ title: 'B' })]) {
            history.push(state);
        }

        const restored = history.step(-1);
        expect(restored).not.toBe(original);
        if (restored === undefined) {
            throw new Error('history.step(-1) should have returned a model');
        }
        restored.curves[0].points[0].y = 42;
        expect(original.curves[0].points[0].y).toBe(0);
    });
});
