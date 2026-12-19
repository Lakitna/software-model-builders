/**
 * The mindsets editor's shared state.
 *
 * Every extracted module receives the same `MindsetsState` object, so a write through it is a write the
 * editor sees — there is no second binding to keep in step.
 */

import { isDarkMode } from '@repo/theme';

import type { MutableShapeFill } from '@repo/styles';
import type { Marker, MindsetsModel } from '../model';
import { layoutSheet, type RenderSelection } from '../render';
import { markerGroundColor } from '../render/paint';
import { getActiveStyle } from '../style-state';
import type { MindsetsStyle } from '../styles';

/**
The window in which a second press on the same marker counts as a double-click. Measured from
`event.timeStamp` (monotonic, unaffected by clock changes).
*/
export const DOUBLE_PRESS_MS = 400;

/**
A marker drag in progress.
*/
interface DragState {
    readonly marker: Marker;
    readonly mode: 'body' | 'leader';
    readonly startX: number;
    readonly startY: number;
    /**
    The marker was already selected when the press landed, so a press that does not move is a
    click on the selected marker — which types on it.
    */
    readonly wasSelected: boolean;
    /**
    The press started on the selected marker's arrow control rather than its plate or tip handle, so
    a release that never moved arms the two-press placement instead of opening the field.
    */
    readonly fromArrowControl: boolean;
    moved: boolean;
}

/**
The drag a press on a selected marker's arrow control starts: `mode: 'leader'` so the tip follows
the pointer, and `fromArrowControl` so a release that never moved arms the two-press placement
instead of opening the field. Only a selected marker is hit-tested as `'arrow-arm'`, so it is always
`wasSelected`.
*/
export function arrowControlDrag(marker: Marker, event: PointerEvent): DragState {
    return {
        marker,
        mode: 'leader',
        fromArrowControl: true,
        startX: event.clientX,
        startY: event.clientY,
        wasSelected: true,
        moved: false,
    };
}

export interface MindsetsState {
    selected: RenderSelection;
    isArmed: boolean;
    /**
    The marker whose arrow the next press on the sheet sets — the arrow sibling of `isArmed`. Cleared
    whenever the selection changes, so `Escape` (which clears the selection) disarms it too.
    */
    armedLeader: string | undefined;
    drag: DragState | undefined;
    draft: MutableShapeFill | undefined;
    /**
    What `draft` was taken from. Separate from `selected`: the picker commits on the press that
    dismisses it, by which time the selection may already have moved on.
    */
    draftTarget: RenderSelection;
    pendingNewMarker: string | undefined;
    svg: SVGSVGElement | undefined;
    /**
    The marker a press last landed on. The second press of a pair must be recognised without relying
    on the DOM node, because the first press re-renders the sheet and replaces it.
    */
    lastMarkerPress: { readonly id: string; readonly time: number } | undefined;
    /**
    The marker whose armed arrow press just wrote a tip, and when. The next press inside the same
    double-click window is the second half of that gesture: it must not also open the field.
    */
    armedTip: { readonly id: string; readonly time: number } | undefined;
}

export function createState(): MindsetsState {
    return {
        selected: {},
        isArmed: false,
        armedLeader: undefined,
        drag: undefined,
        draft: undefined,
        draftTarget: {},
        pendingNewMarker: undefined,
        svg: undefined,
        lastMarkerPress: undefined,
        armedTip: undefined,
    };
}

/**
Whether the armed tip recorded for `id` is still inside its double-click window at `timeStamp`.
*/
export function isArmedTipFor(state: MindsetsState, id: string, timestamp: number): boolean {
    // oxlint-disable-next-line oxc/no-optional-chaining -- old ESLint prefers the optional chain; removed with the ESLint stack
    return state.armedTip?.id === id && timestamp - state.armedTip.time <= DOUBLE_PRESS_MS;
}

/**
Clear an armed tip that has fallen outside its double-click window, so an old one cannot swallow a
later, unrelated press.
*/
export function disarmStaleArmedTip(state: MindsetsState, timestamp: number): void {
    if (state.armedTip !== undefined && timestamp - state.armedTip.time > DOUBLE_PRESS_MS) {
        state.armedTip = undefined;
    }
}

/**
Consume the armed tip still inside its window, so the `dblclick` its first press produced does not
also place a marker on the tip it just wrote.
*/
export function didConsumeArmedTip(state: MindsetsState, timestamp: number): boolean {
    if (state.armedTip === undefined || timestamp - state.armedTip.time > DOUBLE_PRESS_MS) {
        return false;
    }
    state.armedTip = undefined;
    return true;
}

/**
The active style, read at call time so a style switch is picked up without re-creating the editor.
*/
export const style = (): MindsetsStyle => getActiveStyle();

export const sheetOf = (model: MindsetsModel) => layoutSheet(model, style(), { isEditing: true });

export const plotOf = (model: MindsetsModel) => sheetOf(model).plot;

/**
The default fill for a marker: the colour the plate paints — its region's colour, else the canvas
marker ink.
*/
export function markerDefault(model: MindsetsModel, marker: Marker | undefined): string {
    if (marker === undefined) {
        return style().canvas[isDarkMode() ? 'dark' : 'light'].markerInk;
    }
    return markerGroundColor(model, style(), marker, isDarkMode());
}
