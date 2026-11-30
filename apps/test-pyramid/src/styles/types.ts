/**
 * The style contract: one `PyramidStyle` object fully describes a visual language —
 * typography, canvas colors, fills (solid or hatched), hand-drawn jitter, label treatment,
 * frame, layout geometry and the app-chrome CSS variables.
 *
 * A style is chrome, NOT data: it never changes what a pyramid *is* (layers, widths, labels,
 * notes), only how it looks. Layer fills are resolved at render time: a layer keeps its own
 * color only when `colorCustom` is set; otherwise the style's palette (or hatch pattern) wins.
 *
 * Authoring rules (accessibility, see also `../vocabulary`):
 * - No all-caps anywhere; no text-transform, tracking stays ≤ 0.01em.
 * - No acid/neon yellow as an accent; strong blues (Klein-class) are the safe accent.
 * - Text on chips/plates must reach 7:1 contrast; layer fills 3:1 against the ground.
 * - Dyslexia-friendly: generous line height, avoid wide letter-spacing and justified text.
 *
 * The domain-agnostic primitives (typography roles, fills, jitter, label treatment, frame,
 * chrome tokens, sparkles) live in `@repo/styles`; the composites stay here.
 */
import type {
    BaseStyle,
    CanvasTokens,
    MultilineTypographyRole,
    TypographyRole,
} from '@repo/styles';

/**
The pyramid's canvas: the shared sheet tokens plus the vertical separator and the notes text.
*/
export interface PyramidCanvas extends CanvasTokens {
    /**
    Line drawn between two stacked fields.
    */
    separator: string;
    /**
    Secondary text under the sheet (the pyramid's notes).
    */
    notes: string;
}

/**
The pyramid's role map: which roles exist and which of them stack lines.
*/
export interface PyramidRoles {
    title: TypographyRole;
    label: TypographyRole;
    notes: MultilineTypographyRole;
    descriptor: MultilineTypographyRole;
    attribution: TypographyRole;
}

/**
The pyramid's typography: the shared shape over its own role map.
*/

export interface StyleStroke {
    /**
    Outline drawn around every layer in `ink` (0 = none; separators then apply).
    */
    layerOutline: number;
    separatorWidth: number;
}

export interface StyleLayout {
    /**
    Pixels per relative width unit (widths range 0..100) at the reference size.
    */
    baseUnit: number;
    padding: number;
    /**
    Band reserved above the pyramid for the title.
    */
    titleSpace: number;
    /**
    The title's ink top as a share of `titleSpace`. The band, not the type, owns the optical margin:
    the baseline adds the ink ascent, 0.7, × `roles.title.size` to this share, so a size change moves
    the baseline, not the gap above the glyphs.
    */
    titleInkTop: number;
    /**
    Vertical gap between the pyramid's bottom edge and the descriptor text.
    */
    descriptorSpace: number;
    targetAspect: number;
    heightAnchor: number;
    minLayerHeight: number;
    maxLayerHeight: number;
    legendWidth: number;
    legendGap: number;
}

/**
 * The shared style contract specialized with the pyramid's canvas, stroke vocabulary, layout
 * geometry and role map, plus the pyramid-only extras.
 */
export type PyramidStyle = BaseStyle<PyramidCanvas, StyleStroke, StyleLayout, PyramidRoles> &
    PyramidExtra;

/**
The pyramid's own slots: everything a style adds over the shared shape.
*/
export interface PyramidExtra {
    /**
    Draw a vertical rule (in ink) between pyramid and legend.
    */
    legendRule: boolean;
    /**
     * Short jittered horizontal leader lines from each layer's edge to its notes block
     * (engineering-drawing callouts). Null = none. Complements or replaces legendRule.
     * Own theme-aware color so leaders can sit back from the layer outlines (ink).
     */
    legendLeaders: { width: number; color: { light: string; dark: string } } | undefined;
    layers: {
        /**
         * 'data' honors each layer's stored color (classic — keeps old shared links and
         * reorder semantics intact); 'palette' lets the style palette win positionally
         * unless the layer is marked `colorCustom`.
         */
        colorSource: 'data' | 'palette';
        palette: { light: string[]; dark: string[] };
    };
}
