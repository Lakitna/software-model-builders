/**
The undo/redo wiring both shells had inline: push a snapshot after a commit, step it on undo/redo,
re-render when the model changed.
 *
`SnapshotHistory` owns the snapshots; this owns the *application* of one — reading the current model
through the app's getter, replacing it with the restored snapshot, and firing the app's repaint. Both
builders replace their model object, so there is nothing app-specific left here.
 */

import { SnapshotHistory } from './history';

export interface ModelHistory<TModel> {
    /**
    Record the current model as a new state, dropping any redo tail.
    */
    push(model: TModel): void;
    /**
    Drop the history and make `model` the single baseline state.
    */
    reset(model: TModel): void;
    undo(): void;
    redo(): void;
    canUndo(): boolean;
    canRedo(): boolean;
}

export interface ModelHistoryOptions<TModel> {
    /**
    Revalidates a parsed snapshot (the app's `parseModel`); `undefined` makes the step a no-op.
    */
    parse(raw: unknown): TModel | undefined;
    /**
    The live model, read at step time so a replaced object is always the current one.
    */
    getModel(): TModel;
    /**
    Install a restored snapshot. Both builders assign their model object rather than copying into it.
    */
    setModel(model: TModel): void;
    /**
    Repaint (and, in both apps, reschedule the URL write).
    */
    onChange(): void;
}

export function createModelHistory<TModel>(
    options: ModelHistoryOptions<TModel>
): ModelHistory<TModel> {
    const snapshots = new SnapshotHistory<TModel>((raw) => options.parse(raw));

    const step = (offset: -1 | 1): void => {
        const restored = snapshots.step(offset);
        if (restored === undefined) {
            return;
        }
        options.setModel(restored);
        options.onChange();
    };

    return {
        push(model: TModel): void {
            snapshots.push(model);
        },
        reset(model: TModel): void {
            snapshots.reset(model);
        },
        undo(): void {
            step(-1);
        },
        redo(): void {
            step(1);
        },
        canUndo: () => snapshots.canUndo(),
        canRedo: () => snapshots.canRedo(),
    };
}
