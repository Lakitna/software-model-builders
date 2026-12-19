/**
 * Shared fixtures for the component tests. Deliberately NOT named `*.test.ts` so vitest does not
 * collect it as a suite (see `include` in vitest.config.ts).
 *
 * `makeModel` produces a model that already satisfies the strict `parseModel` contract, so tests
 * can use it both as a valid input and as a known-good baseline to mutate.
 */
import { isRecord } from '@repo/builder';

import {
    type Curve,
    DEFAULT_OPACITY,
    type GraphEvent,
    type GraphModel,
    MODEL_VERSION,
    type Phase,
} from '../../src/model';

export function patched<T extends object>(base: T, patch: object): T {
    return Object.assign(structuredClone(base), patch);
}

export function makeCurve(overrides: Partial<Curve> = {}): Curve {
    return patched(
        {
            label: 'Curve',
            color: '#22c1d9',
            notes: '',
            smooth: true,
            opacity: DEFAULT_OPACITY,
            points: [
                { x: 0, y: 0 },
                { x: 50, y: 50 },
                { x: 100, y: 0 },
            ],
        },
        overrides
    );
}

export function makePhase(label = 'Phase'): Phase {
    return { label };
}

export function makeEvent(overrides: Partial<GraphEvent> = {}): GraphEvent {
    return patched({ label: 'Release', note: '', x: 75 }, overrides);
}

export function makeModel(overrides: Partial<GraphModel> = {}): GraphModel {
    return patched(
        {
            version: MODEL_VERSION,
            title: 'Shift-Left / Shift-Right',
            yAxisTitle: 'Test volume',
            numericAxis: false,
            phases: [makePhase('Pre-merge'), makePhase('Post-merge'), makePhase('Pre-release')],
            events: [],
            curves: [makeCurve({ label: 'Shift-left' })],
        },
        overrides
    );
}

/**
Narrow `unknown` to a plain object: arrays and `null` are not records. Re-exported from
`@repo/builder` so the suite keeps one import site, without a second implementation.
*/
export { isRecord } from '@repo/builder';

/**
A detached copy of a `makeModel` result, for feeding deliberately-broken payloads into parseModel.
*/
export function makeRawModel(): Record<string, unknown> {
    const model = structuredClone(makeModel());
    return {
        version: model.version,
        title: model.title,
        yAxisTitle: model.yAxisTitle,
        numericAxis: model.numericAxis,
        phases: model.phases,
        events: model.events,
        curves: model.curves,
    };
}

/**
The first entry of a wire array field as a mutable record, so a test can corrupt one field.
*/
export function firstRecord(
    payload: Record<string, unknown>,
    key: string
): Record<string, unknown> {
    const value = payload[key];
    const entries: readonly unknown[] = Array.isArray(value) ? value : [];
    const [first] = entries;
    if (!isRecord(first)) {
        throw new TypeError(`fixture: "${key}" is not an array of objects`);
    }
    return first;
}
