/**
The marker's shape, measured once and consumed twice.

The renderer and the pointer's hit test both come through here, so what is drawn and what is
clickable cannot disagree. A marker is an auto-sized plate: a short label makes a compact pill, a
long one wraps to three measured lines and then ellipsises, and the plate is clamped inside the
SVG — not the plot — so it may sit over the axes or the margin but never leave the sheet.

Text is measured with the style's own `markerLabel` role, so a style with a different size or face
still fits. A gradient marker returns an inset `textPad`: the renderer paints the ramp on the plate
and the paper pad behind the words, which is what keeps contrast knowable.
*/
import { fontSpec, textWidth, wrapToWidth, type SheetBounds } from '@repo/svg';

import {
    fromScreenX,
    fromScreenY,
    roundPoint,
    toScreenX,
    toScreenY,
    type Marker,
    type MindsetsModel,
    type ModelPoint,
    type PlotBox,
} from '../model';
import type { MindsetsStyle } from '../styles';
import { markerColors, markerPaint } from './paint';

const MARKER_PAD_X = 12;
const MARKER_PAD_Y = 8;
export const MARKER_MIN_WIDTH = 48;
export const MARKER_MIN_HEIGHT = 40;
const MARKER_MAX_TEXT_WIDTH = 168;
export const MARKER_MAX_LINES = 3;
const MARKER_TEXT_PAD = 5;
const MARKER_EDGE_INSET = 4;
const MARKER_BODY_INSET = 6;
export const MARKER_GRIP_RADIUS = 12;
export const MARKER_ARROW_BUTTON_RADIUS = 10;
export const MARKER_ARROW_BUTTON_GAP = 6;

/**
The most characters an author may type into one marker. Older links may carry more; the renderer
ellipsises them rather than rejecting the payload.
*/
export const MARKER_TEXT_MAX = 120;

export interface MarkerBox {
    x: number;
    y: number;
    width: number;
    height: number;
    rx: number;
}

interface MarkerLine {
    readonly text: string;
    readonly x: number;
    readonly y: number;
}

export interface MarkerLayout {
    readonly box: MarkerBox;
    /**
    The plate's stroke width. The stroke is centred on `box`, so it paints half this width outside
    the path; `markerHit` expands the band by the same half so the painted border and the clickable
    border agree.
    */
    readonly borderWidth: number;
    readonly lines: readonly MarkerLine[];
    /**
    The plate's border colour, already contrast-guarded.
    */
    readonly accent: string;
    readonly ink: string;
    /**
    The plate's paint: a solid hex, or a `url(#…)` for a gradient.
    */
    readonly ground: string;
    /**
    The solid paper pad behind the words when the plate is a gradient.
    */
    readonly textPad?: MarkerBox;
    readonly leader?: { readonly from: ModelPoint; readonly to: ModelPoint };
    /**
    Where the selected marker's arrow control sits, measured against the same sheet bounds the plate
    is clamped to. The renderer draws exactly this disc and the hit test tests exactly this disc.
    */
    readonly arrowButton?: { readonly x: number; readonly y: number; readonly radius: number };
    readonly isGradient: boolean;
    /**
    The text is empty, so the plate is a dashed hint.
    */
    readonly placeholder: boolean;
}

export interface MarkerLayoutOptions {
    readonly marker: Marker;
    readonly model: MindsetsModel;
    readonly style: MindsetsStyle;
    readonly isDark: boolean;
    readonly plot: PlotBox;
    readonly bounds: SheetBounds;
    readonly index: number;
}

const clamp = (value: number, min: number, max: number): number =>
    Math.min(Math.max(value, min), max);

/**
Cut a line to `maxWidth` and append an ellipsis. Measured, not counted: a script or a mono face has
no useful character-width average.
*/
function ellipsize(text: string, maxWidth: number, spec: string): string {
    const suffix = '…';
    let next = text.trimEnd();
    while (next.length > 0 && textWidth(next + suffix, spec) > maxWidth) {
        next = next.slice(0, -1).trimEnd();
    }
    return `${next}${suffix}`;
}

/**
The lines a marker's text becomes, plus whether it is the empty placeholder.
*/
function measureLines(raw: string, spec: string): { lines: string[]; placeholder: boolean } {
    const text = raw.trim();
    if (text === '') {
        return { lines: ['Suite'], placeholder: true };
    }
    const wrapped = wrapToWidth(text, MARKER_MAX_TEXT_WIDTH, spec);
    if (wrapped.length <= MARKER_MAX_LINES) {
        return { lines: wrapped, placeholder: false };
    }
    const head = wrapped.slice(0, MARKER_MAX_LINES - 1);
    const rest = wrapped.slice(MARKER_MAX_LINES - 1).join(' ');
    return { lines: [...head, ellipsize(rest, MARKER_MAX_TEXT_WIDTH, spec)], placeholder: false };
}

/**
Keep the whole plate inside the sheet. The plot box is deliberately not the boundary: a marker may
sit over an axis or the margin, which is what "clamp to the SVG" means.
*/
function clampBox(box: MarkerBox, bounds: SheetBounds): MarkerBox {
    const maxX = Math.max(MARKER_EDGE_INSET, bounds.width - box.width - MARKER_EDGE_INSET);
    const maxY = Math.max(MARKER_EDGE_INSET, bounds.height - box.height - MARKER_EDGE_INSET);
    return {
        ...box,
        x: clamp(box.x, MARKER_EDGE_INSET, maxX),
        y: clamp(box.y, MARKER_EDGE_INSET, maxY),
    };
}

/**
Where a selected marker's arrow control sits: vertically centred on the plate, just to the right of
it, mirrored to the left when the right side would leave the sheet, and clamped inside it when the
plate already fills both edges. Pure (no DOM) so the unit test can call it, and placed through the
same `SheetBounds` the plate is clamped to, so the control never leaves the sheet.
*/
export function arrowButtonOf(
    box: MarkerBox,
    bounds: SheetBounds
): { x: number; y: number; radius: number } {
    const radius = MARKER_ARROW_BUTTON_RADIUS;
    const y = box.y + box.height / 2;
    const minX = radius + 2;
    const maxX = bounds.width - radius - 2;
    const right = box.x + box.width + MARKER_ARROW_BUTTON_GAP + radius;
    const left = box.x - MARKER_ARROW_BUTTON_GAP - radius;
    const isRoomRight = right <= maxX;
    const isRoomLeft = left >= minX;
    const preferred = isRoomRight ? right : left;
    const x = isRoomRight || isRoomLeft ? preferred : clamp(right, minX, maxX);
    return { x, y, radius };
}

/**
Measure one marker against the sheet it will be drawn on.
*/
export function measureMarker(options: MarkerLayoutOptions): MarkerLayout {
    const { marker, model, style, isDark, plot, bounds, index } = options;
    const role = style.typography.roles.markerLabel;
    const spec = fontSpec(role, style.typography.fallback);
    const { lines, placeholder } = measureLines(marker.text, spec);

    const contentWidth = Math.max(0, ...lines.map((line) => textWidth(line, spec)));
    const contentHeight = lines.length * role.lineHeight;
    const width = clamp(
        contentWidth + MARKER_PAD_X * 2,
        MARKER_MIN_WIDTH,
        MARKER_MAX_TEXT_WIDTH + MARKER_PAD_X * 2
    );
    const height = Math.max(MARKER_MIN_HEIGHT, contentHeight + MARKER_PAD_Y * 2);

    const center = {
        x: toScreenX(marker.at.x, plot),
        y: toScreenY(marker.at.y, plot),
    };
    const box = clampBox(
        {
            x: center.x - width / 2,
            y: center.y - height / 2,
            width,
            height,
            rx: Math.max(6, style.label.rx),
        },
        bounds
    );

    // Centre the text block in the plate: a one-line label sits in the middle, three lines fill it.
    const contentTop = box.y + (box.height - contentHeight) / 2;
    const textLines = lines.map((text, lineIndex) => ({
        text,
        x: box.x + box.width / 2,
        y: contentTop + lineIndex * role.lineHeight + role.lineHeight / 2 + role.size * 0.35,
    }));

    const colors = markerColors(model, style, marker, isDark);
    const ground = markerPaint(model, style, marker, index, isDark);
    const textPad = colors.isGradient
        ? {
              x: box.x + MARKER_TEXT_PAD,
              y: box.y + MARKER_TEXT_PAD,
              width: box.width - MARKER_TEXT_PAD * 2,
              height: box.height - MARKER_TEXT_PAD * 2,
              rx: Math.max(0, box.rx - MARKER_TEXT_PAD),
          }
        : undefined;

    const leader =
        marker.target === undefined
            ? undefined
            : {
                  from: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
                  to: {
                      x: toScreenX(marker.target.x, plot),
                      y: toScreenY(marker.target.y, plot),
                  },
              };
    const arrowButton = arrowButtonOf(box, bounds);

    return {
        box,
        borderWidth: style.stroke.markerRing,
        lines: textLines,
        accent: colors.accent,
        ink: colors.ink,
        ground,
        ...(textPad !== undefined && { textPad }),
        ...(leader !== undefined && { leader }),
        arrowButton,
        isGradient: colors.isGradient,
        placeholder,
    };
}

export type MarkerHit = 'body' | 'leader' | 'arrow-arm';

/**
Whether a point is inside a rounded rectangle. `radius` is the plate's `rx` plus half its stroke
when the rectangle is the painted bounds, so the corner arc includes the painted outer half too.
*/
function isInsideRoundedRect(
    point: { readonly x: number; readonly y: number },
    rect: {
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    },
    radius: number
): boolean {
    const cx = clamp(point.x, rect.x + radius, rect.x + rect.width - radius);
    const cy = clamp(point.y, rect.y + radius, rect.y + rect.height - radius);
    return Math.hypot(point.x - cx, point.y - cy) <= radius;
}

/**
Which part of a marker a screen point lands on. A selected marker's arrow control is tested first —
it sits outside the plate, so it cannot shadow a body or border press — then the plate's inner area
moves the marker and its border band — the old ring — pulls a leader, and so does the arrowhead.

The band is the **painted** border, not the plate path: the stroke is centred on `box`, so its outer
half (`borderWidth / 2`) is part of the marker even though it lies outside `box`. The corners are
clipped at `rx + borderWidth / 2`, so the band stops at the painted arc instead of claiming the
unpainted sheet in the rounded corner's square.
*/
export function markerHit(
    layout: MarkerLayout,
    point: { readonly x: number; readonly y: number },
    isSelected = false
): MarkerHit | undefined {
    const button = layout.arrowButton;
    if (
        isSelected &&
        button !== undefined &&
        Math.hypot(point.x - button.x, point.y - button.y) <= button.radius
    ) {
        return 'arrow-arm';
    }
    const { box, borderWidth } = layout;
    const half = borderWidth / 2;
    const painted = {
        x: box.x - half,
        y: box.y - half,
        width: box.width + borderWidth,
        height: box.height + borderWidth,
    };
    const isInside = isInsideRoundedRect(point, painted, box.rx + half);

    if (isInside) {
        const inner = {
            x: box.x + MARKER_BODY_INSET,
            y: box.y + MARKER_BODY_INSET,
            width: box.width - MARKER_BODY_INSET * 2,
            height: box.height - MARKER_BODY_INSET * 2,
        };
        const isInInner =
            point.x >= inner.x &&
            point.x <= inner.x + inner.width &&
            point.y >= inner.y &&
            point.y <= inner.y + inner.height;
        return isInInner ? 'body' : 'leader';
    }

    if (layout.leader !== undefined) {
        const distance = Math.hypot(point.x - layout.leader.to.x, point.y - layout.leader.to.y);
        if (distance <= MARKER_GRIP_RADIUS) {
            return 'leader';
        }
    }
    return undefined;
}

/**
Which selection-only affordance a screen point hovers, if any. The two nodes are drawn
`pointer-events: none` and hit-tested geometrically, so a CSS `cursor` on them never reaches the
element under the pointer; the editor asks this predicate instead and paints the container's cursor.
Only a selected marker draws the affordances, so an unselected one answers `undefined`.
*/
export function arrowAffordanceAt(
    layout: MarkerLayout,
    point: { readonly x: number; readonly y: number },
    isSelected = false
): 'arrow-arm' | 'leader-grip' | undefined {
    if (!isSelected) {
        return undefined;
    }
    const button = layout.arrowButton;
    if (
        button !== undefined &&
        Math.hypot(point.x - button.x, point.y - button.y) <= button.radius
    ) {
        return 'arrow-arm';
    }
    if (layout.leader !== undefined) {
        const distance = Math.hypot(point.x - layout.leader.to.x, point.y - layout.leader.to.y);
        if (distance <= MARKER_GRIP_RADIUS) {
            return 'leader-grip';
        }
    }
    return undefined;
}

/**
Move a marker to `point`, but no further than its measured plate can fit inside the **sheet** — not
the plot. `measureMarker` already clamps the plate through `clampBox`, so the point this returns is
that clamped plate's centre, in model units: a marker over an axis or the margin keeps its own point
(a plate may sit there), and a repeated nudge past the sheet's edge does not drift, because the
centre comes from the clamped box rather than the requested point. The y axis is logarithmic, so the
reverse mapping is not a ratio.
*/
export function clampMarkerAt(
    point: ModelPoint,
    marker: Marker,
    options: Omit<MarkerLayoutOptions, 'marker'>
): ModelPoint {
    const layout = measureMarker({ ...options, marker: { ...marker, at: point } });
    const center = {
        x: layout.box.x + layout.box.width / 2,
        y: layout.box.y + layout.box.height / 2,
    };
    return roundPoint({
        x: fromScreenX(center.x, options.plot),
        y: fromScreenY(center.y, options.plot),
    });
}
