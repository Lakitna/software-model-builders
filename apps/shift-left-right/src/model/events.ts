/**
Event operations: add, remove and move along the time axis.

An event is a moment in time — a label, a note and an x — rendered as a gate line with a callout above
the plot.
*/

import { MAX_EVENTS, MIN_EVENTS, clampCoord } from './types';
import type { GraphEvent, GraphModel } from './types';

// --- Event operations --------------------------------------------------------

export function canAddEvent(model: GraphModel): boolean {
    return model.events.length < MAX_EVENTS;
}

export function canRemoveEvent(model: GraphModel): boolean {
    return model.events.length > MIN_EVENTS;
}

/** Append an event at the centre of the timeline; the caller drags it into place. Returns the
 *  new event (so the editor can locate it after the re-render) or undefined when the cap is reached. */
export function addEvent(model: GraphModel): GraphEvent | undefined {
    if (!canAddEvent(model)) {
        return undefined;
    }
    const event: GraphEvent = {
        label: `Event ${String(model.events.length + 1)}`,
        note: '',
        x: 50,
    };
    model.events.push(event);
    model.events.sort((a, b) => a.x - b.x);
    return event;
}

export function didRemoveEvent(model: GraphModel, index: number): boolean {
    if (!canRemoveEvent(model) || index < 0 || index >= model.events.length) {
        return false;
    }
    model.events.splice(index, 1);
    return true;
}

/**
 * Move an event to a new x (clamped to 0..100) and re-sort. The event object identity survives the
 * re-sort, so a drag keeps tracking the same event by reference (mirrors `setPoint`).
 */
export function didSetEventX(model: GraphModel, event: GraphEvent, x: number): boolean {
    if (!model.events.includes(event)) {
        return false;
    }
    event.x = clampCoord(x);
    model.events.sort((a, b) => a.x - b.x);
    return true;
}
