/**
The model's public surface: make one, copy one, and accept one only if it is really this builder's.
Everything else (rendering, editing, the URL) goes through these three.
*/
import { createPresetModel } from './presets';
import { DEFAULT_VIEW, type Marker, type MindsetsModel, type ModelView } from './types';

export * from './geometry';
export * from './regions';
export * from './presets';
export * from './types';
export { parseModel } from './parse';

/**
The model a fresh page opens on: the Full preset, nothing of the author's yet.
*/
export function createDefaultModel(): MindsetsModel {
    return createPresetModel(0);
}

export function cloneModel(model: MindsetsModel): MindsetsModel {
    return structuredClone(model);
}

/**
The next free marker id. Ids only need to be unique inside one model, and a stable one keeps the
selection and the history keys valid while other markers come and go.
*/
export function nextMarkerId(markers: readonly Marker[]): string {
    let highest = 0;
    for (const marker of markers) {
        const match = /^m(?<index>\d+)$/u.exec(marker.id);
        const groups = match === null ? undefined : match.groups;
        const index = groups === undefined ? undefined : groups.index;
        if (index !== undefined) {
            highest = Math.max(highest, Number(index));
        }
    }
    return `m${String(highest + 1)}`;
}

/**
What the sheet should show. Absent means the defaults, which is what a link written before the
toggles existed keeps.
*/
export function viewOf(model: MindsetsModel): ModelView {
    return model.view ?? DEFAULT_VIEW;
}

/**
Write one toggle into the model. The caller commits, so a toggle is one undo step and one URL write.
*/
export function setView(model: MindsetsModel, patch: Partial<ModelView>): void {
    const current = viewOf(model);
    model.view = {
        avoidZones: patch.avoidZones ?? current.avoidZones,
        regionLabels: patch.regionLabels ?? current.regionLabels,
    };
}
