/**
 * Domain-agnostic style primitives shared by every builder (PLAN.md §6.4). The style *data* and
 * the domain-shaped composites (`CanvasPalette`, `StyleTypography`, the per-builder `*Style` with
 * its palette/geometry) stay in each app — only these reusable pieces live here, because both
 * source repos shipped them identical in shape before the merge.
 */

export interface TypographyRole {
    /**
    Primary family; appended with the style's fallback stack. '' = fallback only.
    */
    family: string;
    weight: number;
    /**
    Font size in px.
    */
    size: number;
}

/**
 * Roles that can stack multiple lines carry the line height they stack by. Single-line
 * roles take their vertical metrics from layout bands instead — no dead lineHeight on those.
 */
export interface MultilineTypographyRole extends TypographyRole {
    lineHeight: number;
}

export type PatternName = 'none' | 'diag45' | 'diag-45' | 'cross' | 'dots' | 'horizontal';

export interface StyleGradient {
    /**
    Evenly spaced color stops, drawn along the shape's diagonal (the barf angle).
    */
    stops: string[];
}

export interface PatternDefinition {
    name: PatternName;
    /**
    Default color for this pattern — e.g. a colored-pencil hue. Falls back to ink.
    */
    color?: string;
}

export interface StyleFills {
    /**
    'pattern' cycles `patterns` per shape; 'gradient' cycles `gradients` per shape.
    */
    mode: 'solid' | 'pattern' | 'gradient';
    patterns: PatternDefinition[];
    /**
    Cycled per shape when mode='gradient' (each shape gets its own rainbow).
    */
    gradients?: StyleGradient[];
    patternSpacing: number;
    patternStroke: number;
    patternOpacity: number;
}

export interface StyleJitter {
    /**
    Perpendicular wobble amplitude in px; 0 = straight edges.
    */
    amplitude: number;
    /**
    Distance between wobble control points.
    */
    segmentLength: number;
    /**
    Seed salt so different styles wobble differently but deterministically.
    */
    salt: number;
}

export type LabelMode = 'chip' | 'plain-halo' | 'plate' | 'bubble';

export interface StyleLabelTreatment {
    mode: LabelMode;
    /**
    Corner radius of the label box (plate = 0).
    */
    rx: number;
    padX: number;
    /**
    Box height in px; the baseline sits 7px below the vertical center.
    */
    height: number;
    borderWidth: number;
    /**
    Sticker shadow offset for 'bubble' (0 = none).
    */
    shadowOffset: number;
    /**
    Halo stroke width for 'plain-halo'.
    */
    haloWidth: number;
}

export type FrameMode = 'none' | 'single' | 'double';

export interface ChromeTokens {
    '--background': string;
    '--surface': string;
    '--border': string;
    '--text': string;
    '--text-muted': string;
    '--accent': string;
    /**
     * Readable text color ON accent-filled surfaces (primary buttons). Optional: styles
     * with saturated/dark accents can rely on the stylesheet default (white); styles whose
     * accent is a light paper color (draftsman dark) must set a dark ink here.
     */
    '--accent-ink'?: string;
    '--danger': string;
    '--hover': string;
    '--font-ui': string;
}

/**
Glitter scattered deterministically across the canvas, under all content.
*/
export interface StyleSparkles {
    count: number;
    colors: string[];
    opacity: number;
    minSize: number;
    maxSize: number;
}
