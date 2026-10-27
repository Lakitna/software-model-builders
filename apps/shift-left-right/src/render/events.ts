/**
The event layer: a dashed gate per event, its baseline diamond, the leader tick, and the label with
its wrapped note in the reserved callout band.

Gate lines and diamonds are appended to the `axes` group so they paint above the translucent curve
fills — a gate has to stay readable wherever a curve happens to run. Callouts go to the root so the
edit-mode affordances sit above everything.
*/

import { round2 as round, svgElement, textElement } from '@repo/svg';

import { addBadge, removeBadge } from '../dom';
import type { GraphModel } from '../model';
import { MAX_EVENTS } from '../model';
import { hintPlaceholder } from './labels';
import { fontStack } from './text';
import type { GraphGeom, RenderOptions } from './types';

export function renderEvents(
    axes: SVGGElement,
    svg: SVGSVGElement,
    model: GraphModel,
    options: RenderOptions,
    geom: GraphGeom
): void {
    const { style } = geom;
    const { palette } = geom;
    const R = style.typography.roles;
    const L = style.layout;

    // Events (moments in time). The gate line + baseline diamond are appended to `axes` so they
    // paint ABOVE the translucent curve fills — a gate must stay readable wherever a curve runs.
    // The label + wrapped note sit in the reserved band above the plot, joined by a short leader
    // tick. In edit mode each callout reveals a hover ✕ (remove) and empty labels show a hint.
    for (const [index, event] of model.events.entries()) {
        const callout = geom.eventCallouts[index];
        const px = geom.eventXs[index];
        axes.append(
            svgElement('line', {
                x1: round(px),
                y1: round(geom.plotY0),
                x2: round(px),
                y2: round(geom.baselineY),
                stroke: palette.eventLine,
                'stroke-width': 1.5,
                'stroke-dasharray': '6 4',
                class: 'event-line',
                'data-event-line': index,
                'pointer-events': 'none',
            })
        );
        const dm = 5;
        const points =
            `${String(round(px))},${String(round(geom.baselineY - dm))} ` +
            `${String(round(px + dm))},${String(round(geom.baselineY))} ` +
            `${String(round(px))},${String(round(geom.baselineY + dm))} ` +
            `${String(round(px - dm))},${String(round(geom.baselineY))}`;
        axes.append(
            svgElement('polygon', {
                points,
                fill: palette.eventLine,
                stroke: palette.background,
                'stroke-width': 1,
                class: 'event-diamond',
                'data-event-diamond': index,
                'pointer-events': 'none',
            })
        );

        const group = svgElement('g', { class: 'event-group' });
        const blockBottom = geom.eventNoteTop + callout.noteLines.length * R.eventNote.lineHeight;
        group.append(
            svgElement('line', {
                x1: round(px),
                y1: round(blockBottom),
                x2: round(px),
                y2: round(geom.plotY0 - L.eventLeader),
                stroke: palette.eventLine,
                'stroke-width': 1,
                'data-event-leader': index,
                'pointer-events': 'none',
            })
        );
        const label = event.label.trim();
        if (label !== '') {
            group.append(
                textElement(label, {
                    x: round(callout.textX),
                    y: round(geom.eventLabelY),
                    'text-anchor': callout.anchor,
                    fill: palette.eventLabel,
                    'font-size': R.eventLabel.size,
                    'font-weight': R.eventLabel.weight,
                    'font-family': fontStack(style, 'eventLabel'),
                    class: 'event-label',
                    'data-edit-field': 'event',
                    'data-event-index': index,
                })
            );
        } else if (options.isEditing === true) {
            group.append(
                hintPlaceholder(callout.textX, geom.eventLabelY - 5, 36, palette, {
                    'data-edit-field': 'event',
                    'data-event-index': index,
                })
            );
        }
        for (const [index_, line] of callout.noteLines.entries()) {
            group.append(
                textElement(line, {
                    x: round(callout.textX),
                    y: round(
                        geom.eventNoteTop + index_ * R.eventNote.lineHeight + R.eventNote.size
                    ),
                    'text-anchor': callout.anchor,
                    fill: palette.legendMuted,
                    'font-size': R.eventNote.size,
                    'font-weight': R.eventNote.weight,
                    'font-family': fontStack(style, 'eventNote'),
                    'data-event-note': index,
                    'pointer-events': 'none',
                })
            );
        }
        if (options.isEditing === true) {
            group.append(
                removeBadge({
                    cx: px,
                    cy: blockBottom + 12,
                    radius: 9,
                    fontSize: 11,
                    textOffset: 4,
                    palette,
                    attributes: { class: 'event-remove', 'data-event-remove': index },
                })
            );
        }
        svg.append(group);
    }

    // WYSIWYG "add event": a "+" at the right end of the callout band (mirrors the phase-row "+").
    if (options.isEditing === true && model.events.length < MAX_EVENTS) {
        svg.append(
            addBadge(
                geom.plotX1 + 28,
                geom.eventLabelY - 5,
                palette.badgeForeground ?? palette.eventLabel,
                {
                    class: 'event-add',
                    'data-event-add': 1,
                }
            )
        );
    }
}
