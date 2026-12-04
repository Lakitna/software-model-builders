/**
 * Contract tests for the model-history application layer (`RISK-pkg-ui-15`).
 *
 * `SnapshotHistory` owns the stack and is tested on its own; this is the layer above it — push, step,
 * install, notify — and the two rules that only exist here: a snapshot the app's parser rejects must
 * change nothing, and the restored model must be installed *before* the repaint is requested.
 */
import { describe, expect, it } from 'vitest';

import { createModelHistory } from '../../src/index';

interface Model {
    readonly value: string;
}

const REJECTED = 'unstorable';

const isModel = (raw: unknown): raw is Model =>
    typeof raw === 'object' && raw !== null && 'value' in raw && typeof raw.value === 'string';

/**
A model holder plus a log of what the history did, in order — the order is the contract.
*/
const fixture = () => {
    const log: string[] = [];
    const models: { current: Model } = { current: { value: 'a' } };
    const history = createModelHistory<Model>({
        parse: (raw) => (isModel(raw) && raw.value !== REJECTED ? { value: raw.value } : undefined),
        getModel: () => models.current,
        setModel: (model) => {
            models.current = model;
            log.push(`set:${model.value}`);
        },
        onChange: () => {
            log.push('change');
        },
    });
    return { history, log, models };
};

describe('RISK-pkg-ui-15 createModelHistory', () => {
    it('undo restores the previous model, then asks for one repaint', () => {
        const { history, log, models } = fixture();

        history.reset(models.current);
        models.current = { value: 'b' };
        history.push(models.current);

        expect(history.canUndo()).toBe(true);
        history.undo();

        expect(models.current).toEqual({ value: 'a' });
        // Installing the model before notifying is what keeps the repaint from reading a stale one.
        expect(log).toEqual(['set:a', 'change']);
        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(true);
    });

    it('redo re-applies the state undo left behind', () => {
        const { history, log, models } = fixture();

        history.reset(models.current);
        models.current = { value: 'b' };
        history.push(models.current);
        history.undo();
        log.length = 0;

        history.redo();

        expect(models.current).toEqual({ value: 'b' });
        expect(log).toEqual(['set:b', 'change']);
    });

    it('a push after undo drops the redo tail', () => {
        const { history, models } = fixture();

        history.reset(models.current);
        models.current = { value: 'b' };
        history.push(models.current);
        history.undo();
        models.current = { value: 'c' };
        history.push(models.current);

        expect(history.canRedo()).toBe(false);
    });

    it('reset makes the current state the only one', () => {
        const { history, models } = fixture();

        models.current = { value: 'b' };
        history.push(models.current);
        history.reset(models.current);

        expect(history.canUndo()).toBe(false);
        expect(history.canRedo()).toBe(false);
    });

    it('a snapshot the parser rejects changes nothing and fires no repaint', () => {
        const { history, log, models } = fixture();

        // The baseline cannot be restored, so stepping back must give up rather than install junk.
        history.reset({ value: REJECTED });
        models.current = { value: 'b' };
        history.push(models.current);

        history.undo();

        expect(models.current).toEqual({ value: 'b' });
        expect(log).toEqual([]);
    });
});
