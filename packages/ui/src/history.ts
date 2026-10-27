/**
 * Undo/redo over whole-model snapshots. Snapshots are JSON strings so the history is a plain
 * bounded list with no shared object references; `step` hands back the parsed model (or
 * `undefined` at a boundary, or when a snapshot fails the app's `parse` revalidation) and the app
 * applies it. Both builders *replace* their model object with that value rather than copying into
 * a stable one: nothing needs the identity, and replacing cannot leave a stale reference pointing
 * at live state.
 */

export const HISTORY_LIMIT = 100;

export class SnapshotHistory<TModel> {
    private readonly snapshots: string[] = [];
    private index = -1;
    private readonly parse: (raw: unknown) => TModel | undefined;

    /**
     * @param parse revalidates a parsed snapshot (the apps' `parseModel`); returning `undefined`
     * makes the step a no-op, exactly as both builders' inline versions did.
     */
    constructor(parse: (raw: unknown) => TModel | undefined) {
        this.parse = parse;
    }

    /**
    Record the current model as a new state, dropping any redo tail. No-op if unchanged.
    */
    push(model: TModel): void {
        const snapshot = JSON.stringify(model);
        if (this.snapshots[this.index] === snapshot) {
            return;
        }
        this.snapshots.splice(this.index + 1);
        this.snapshots.push(snapshot);
        if (this.snapshots.length > HISTORY_LIMIT) {
            this.snapshots.shift();
        }
        this.index = this.snapshots.length - 1;
    }

    canUndo(): boolean {
        return this.index > 0;
    }

    canRedo(): boolean {
        return this.index < this.snapshots.length - 1;
    }

    /**
    Step back/forward and return the restored model, or undefined when at a boundary.
    */
    step(offset: -1 | 1): TModel | undefined {
        const target = this.index + offset;
        if (target < 0 || target >= this.snapshots.length) {
            return undefined;
        }
        const parsed = this.parse(JSON.parse(this.snapshots[target]));
        if (parsed === undefined) {
            return undefined;
        }
        this.index = target;
        return parsed;
    }

    /**
    Start over from a single initial state (e.g. after loading a model from the URL).
    */
    reset(model: TModel): void {
        this.snapshots.length = 0;
        this.snapshots.push(JSON.stringify(model));
        this.index = 0;
    }
}
