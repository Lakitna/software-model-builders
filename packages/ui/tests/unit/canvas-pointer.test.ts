/**
 * Contract tests for the canvas-pointer kit's shared press-dispatch skeleton (`RISK-pkg-ui-47`):
 * the ordered `{ match, consume }` candidates, the inline-editor deferral and commit, and the
 * capture drag's move/up/cancel listener lifecycle with commit on pointerup.
 *
 * The kit's DOM-free core runs against fake surfaces here; the live pointer capture and the graph's
 * press routing stay covered by the app's Playwright suite.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    type CaptureDragHandlers,
    type PointerCandidate,
    type PressControl,
    createCanvasPointer,
    pressCandidate,
} from '../../src/index';
import { didDispatchPointer } from '../../src/canvas-pointer/dispatch';

type Listener = (event: PointerEvent) => void;

class FakeElement {
    private readonly isInEditor: boolean;

    constructor(isInEditor = false) {
        this.isInEditor = isInEditor;
    }

    closest(selector: string): FakeElement | null {
        // oxlint-disable-next-line unicorn/no-null -- mirror the DOM API's no-match value, which the kit compares against null.
        return selector === '.inline-editor' && this.isInEditor ? this : null;
    }
}

interface FakeCanvas {
    readonly listeners: Map<string, Set<Listener>>;
    readonly captured: Set<number>;
    addEventListener(type: string, listener: Listener): void;
    removeEventListener(type: string, listener: Listener): void;
    setPointerCapture(pointerId: number): void;
    hasPointerCapture(pointerId: number): boolean;
    releasePointerCapture(pointerId: number): void;
    count(type: string): number;
    emit(type: string, event: PointerEvent): void;
}

function createFakeCanvas(): FakeCanvas {
    const listeners = new Map<string, Set<Listener>>();
    const captured = new Set<number>();
    return {
        listeners,
        captured,
        addEventListener(type, listener) {
            const set = listeners.get(type) ?? new Set<Listener>();
            set.add(listener);
            listeners.set(type, set);
        },
        removeEventListener(type, listener) {
            const set = listeners.get(type);
            if (set !== undefined) {
                set.delete(listener);
            }
        },
        setPointerCapture(pointerId) {
            captured.add(pointerId);
        },
        hasPointerCapture(pointerId) {
            return captured.has(pointerId);
        },
        releasePointerCapture(pointerId) {
            captured.delete(pointerId);
        },
        count(type) {
            const set = listeners.get(type);
            return set === undefined ? 0 : set.size;
        },
        emit(type, event) {
            const current = listeners.get(type);
            if (current === undefined) {
                return;
            }
            for (const listener of current) {
                listener(event);
            }
        },
    };
}

function element(isInEditor = false): Element {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- FakeElement stands in for a DOM Element in this fake-surface unit test.
    return new FakeElement(isInEditor) as unknown as Element;
}

function asCanvas(canvas: FakeCanvas): HTMLElement {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- FakeCanvas carries the canvas methods the kit calls, not the full HTMLElement surface.
    return canvas as unknown as HTMLElement;
}

function pointerEvent(type: string, target?: Element, pointerId = 1): PointerEvent {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the object is a minimal PointerEvent stand-in for the dispatch contract.
    return { type, target, clientX: 0, clientY: 0, pointerId } as unknown as PointerEvent;
}

function recordingEditor(
    isActive: boolean,
    log: string[] = []
): {
    hasActive(): boolean;
    commitActive(): void;
} {
    let isEditorActive = isActive;
    return {
        hasActive: () => isEditorActive,
        commitActive: () => {
            log.push('commit');
            isEditorActive = false;
        },
    };
}

function candidate(name: string, isMatch: boolean, log: string[]): PointerCandidate {
    return {
        match: () => {
            log.push(`match ${name}`);
            return isMatch;
        },
        consume: () => {
            log.push(`consume ${name}`);
        },
    };
}

function dragKit(canvas: FakeCanvas) {
    return createCanvasPointer({
        canvas: asCanvas(canvas),
        editor: recordingEditor(false),
        candidates: [],
    });
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe('RISK-pkg-ui-47 canvas pointer', () => {
    it('hands the press to the first matching candidate and stops the list there', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(false),
            candidates: [
                candidate('first', false, log),
                candidate('second', true, log),
                candidate('third', true, log),
            ],
            onUnhandled: () => {
                log.push('unhandled');
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(log).toEqual(['match first', 'match second', 'consume second']);
    });

    it('falls through every non-match to the unhandled empty-canvas action', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(false),
            candidates: [candidate('first', false, log), candidate('second', false, log)],
            onUnhandled: () => {
                log.push('unhandled');
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(log).toEqual(['match first', 'match second', 'unhandled']);
    });

    it('leaves a press inside the inline editor to the browser', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(true, log),
            candidates: [candidate('hit', true, log)],
            onUnhandled: () => {
                log.push('unhandled');
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element(true)));

        expect(log).toEqual([]);
    });

    it('commits the active inline editor before an outside press is dispatched', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(true, log),
            candidates: [candidate('hit', true, log)],
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(log).toEqual(['commit', 'match hit', 'consume hit']);
    });

    it('passes resolveTarget true when the active inline editor was committed first', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(true, log),
            candidates: [],
            resolveTarget: (_event, isCommitted) => {
                log.push(`resolve ${String(isCommitted)}`);
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(log).toEqual(['commit', 'resolve true']);
    });

    it('passes resolveTarget false when no inline editor is active', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor: recordingEditor(false, log),
            candidates: [],
            resolveTarget: (_event, isCommitted) => {
                log.push(`resolve ${String(isCommitted)}`);
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(log).toEqual(['resolve false']);
    });

    it('ties resolveTarget isCommitted to whether the editor was actually committed', () => {
        vi.stubGlobal('Element', FakeElement);
        const log: string[] = [];
        let activeCalls = 0;
        const editor = {
            hasActive: () => {
                activeCalls += 1;
                return activeCalls === 1;
            },
            commitActive: () => {
                log.push('commit');
            },
        };
        let received: boolean | undefined;
        const pointer = createCanvasPointer({
            canvas: asCanvas(createFakeCanvas()),
            editor,
            candidates: [],
            resolveTarget: (_event, isCommitted) => {
                received = isCommitted;
            },
        });

        pointer.onPointerDown(pointerEvent('pointerdown', element()));

        expect(received).toBe(log.includes('commit'));
    });

    it('detaches the move, up and cancel listeners on pointerup and pointercancel', () => {
        const canvas = createFakeCanvas();
        const pointer = dragKit(canvas);
        const onMove = vi.fn<CaptureDragHandlers['onMove']>();
        const onCommit = vi.fn<CaptureDragHandlers['onCommit']>();
        const onCancel = vi.fn<NonNullable<CaptureDragHandlers['onCancel']>>();
        const handlers = { onMove, onCommit, onCancel };

        pointer.startDrag(pointerEvent('pointerdown', undefined, 7), handlers);
        expect(canvas.captured.has(7)).toBe(true);
        expect([
            canvas.count('pointermove'),
            canvas.count('pointerup'),
            canvas.count('pointercancel'),
        ]).toEqual([1, 1, 1]);

        canvas.emit('pointermove', pointerEvent('pointermove', undefined, 7));
        expect(onMove).toHaveBeenCalledOnce();

        canvas.emit('pointerup', pointerEvent('pointerup', undefined, 7));
        expect(onCommit).toHaveBeenCalledOnce();
        expect(canvas.captured.has(7)).toBe(false);
        expect([
            canvas.count('pointermove'),
            canvas.count('pointerup'),
            canvas.count('pointercancel'),
        ]).toEqual([0, 0, 0]);

        pointer.startDrag(pointerEvent('pointerdown', undefined, 8), handlers);
        canvas.emit('pointercancel', pointerEvent('pointercancel', undefined, 8));
        expect(onCancel).toHaveBeenCalledOnce();
        expect(onCommit).toHaveBeenCalledOnce();
        expect(canvas.captured.has(8)).toBe(false);
        expect([
            canvas.count('pointermove'),
            canvas.count('pointerup'),
            canvas.count('pointercancel'),
        ]).toEqual([0, 0, 0]);
    });

    it('commits only on pointerup, never on a move or a cancel', () => {
        const canvas = createFakeCanvas();
        const pointer = dragKit(canvas);
        const onMove = vi.fn<CaptureDragHandlers['onMove']>();
        const onCommit = vi.fn<CaptureDragHandlers['onCommit']>();
        const onCancel = vi.fn<NonNullable<CaptureDragHandlers['onCancel']>>();
        const handlers = { onMove, onCommit, onCancel };

        pointer.startDrag(pointerEvent('pointerdown', undefined, 9), handlers);
        const move = pointerEvent('pointermove', undefined, 9);
        canvas.emit('pointermove', move);
        expect(onMove).toHaveBeenCalledWith(move);
        expect(onCommit).not.toHaveBeenCalled();

        const up = pointerEvent('pointerup', undefined, 9);
        canvas.emit('pointerup', up);
        expect(onCommit).toHaveBeenCalledOnce();
        expect(onCommit).toHaveBeenCalledWith(up);

        pointer.startDrag(pointerEvent('pointerdown', undefined, 10), handlers);
        const cancel = pointerEvent('pointercancel', undefined, 10);
        canvas.emit('pointercancel', cancel);
        expect(onCancel).toHaveBeenCalledWith(cancel);
        expect(onCommit).toHaveBeenCalledOnce();
    });
});

describe('RISK-pkg-ui-48 the press-candidate helper', () => {
    const control: PressControl = {
        startDrag: vi.fn<PressControl['startDrag']>(),
    };

    it('calls one hit test for both match and consume with the same target and event, and passes the matched value to the action', () => {
        const target = element();
        const event = pointerEvent('pointerdown', target);
        const hitCalls: { target: Element; event: PointerEvent }[] = [];
        const actions: { matched: string; target: Element; event: PointerEvent }[] = [];
        const built = pressCandidate(
            (hitTarget: Element, hitEvent: PointerEvent) => {
                hitCalls.push({ target: hitTarget, event: hitEvent });
                return hitTarget === target ? 'matched-value' : undefined;
            },
            (matched: string, actionTarget: Element, actionEvent: PointerEvent) => {
                actions.push({ matched, target: actionTarget, event: actionEvent });
            }
        );

        expect(built.match(target, event)).toBe(true);
        built.consume(target, event, control);

        expect(hitCalls).toEqual([
            { target, event },
            { target, event },
        ]);
        expect(actions).toEqual([{ matched: 'matched-value', target, event }]);
    });

    it('runs the action only when the hit test returned a value', () => {
        const action = vi.fn<(matched: string, target: Element, event: PointerEvent) => void>();
        const missing: string | undefined = undefined;
        const built = pressCandidate((_target: Element, _event: PointerEvent) => missing, action);

        expect(built.match(element(), pointerEvent('pointerdown'))).toBe(false);
        built.consume(element(), pointerEvent('pointerdown'), control);

        expect(action).not.toHaveBeenCalled();
    });

    it("composes with didDispatchPointer's first-match dispatch", () => {
        const target = element();
        const event = pointerEvent('pointerdown', target);
        const log: string[] = [];
        const missing: string | undefined = undefined;
        const miss = pressCandidate(
            () => {
                log.push('hit miss');
                return missing;
            },
            () => {
                log.push('action miss');
            }
        );
        const hit = pressCandidate(
            () => {
                log.push('hit match');
                return 'hit-value';
            },
            (matched: string) => {
                log.push(`action ${matched}`);
            }
        );
        const later = pressCandidate(
            () => {
                log.push('hit later');
                return 'later-value';
            },
            () => {
                log.push('action later');
            }
        );

        const dispatched = didDispatchPointer([miss, hit, later], target, event, control);

        expect(dispatched).toBe(true);
        expect(log).toEqual(['hit miss', 'hit match', 'hit match', 'action hit-value']);
    });

    it('accepts a target-only hit function', () => {
        const target = element();
        const event = pointerEvent('pointerdown', target);
        const actions: { matched: string; target: Element; event: PointerEvent }[] = [];
        const built = pressCandidate(
            (hitTarget: Element) => (hitTarget === target ? 'target-only' : undefined),
            (matched: string, actionTarget: Element, actionEvent: PointerEvent) => {
                actions.push({ matched, target: actionTarget, event: actionEvent });
            }
        );

        expect(built.match(target, event)).toBe(true);
        built.consume(target, event, control);

        expect(actions).toEqual([{ matched: 'target-only', target, event }]);
    });
});
