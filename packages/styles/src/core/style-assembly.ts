/**
 * Assemble a `BaseStyle` from its parts.
 *
 * A style is the same shape in every builder: id, name, typography, canvas, the recipe's
 * fills/jitter/label/frame, stroke, layout, chrome and optional sparkles. Each builder wrote that
 * assembly by hand in every style file; this is the one place it happens, so a new look is a seed
 * plus the parts that are genuinely its own.
 */

import type { StyleRecipe } from './recipes';
import type { BaseStyle, ChromeTokens, StyleSparkles } from './types';

export interface AssembleStyleOptions<TCanvas, TStroke, TLayout, TRoles> {
    readonly id: string;
    readonly name: string;
    readonly roles: TRoles;
    readonly fonts: [string, number][];
    /**
    System stack used when a bundled family is unavailable.
    */
    readonly fallback: string;
    readonly canvas: { light: TCanvas; dark: TCanvas };
    /**
    Fills, jitter, label treatment and frame — the look's shared behaviour.
    */
    readonly treatment: StyleRecipe;
    readonly stroke: TStroke;
    readonly layout: TLayout;
    readonly chrome: { light: ChromeTokens; dark: ChromeTokens };
    readonly sparkles?: StyleSparkles;
}

export function assembleStyle<TCanvas, TStroke, TLayout, TRoles>(
    options: AssembleStyleOptions<TCanvas, TStroke, TLayout, TRoles>
): BaseStyle<TCanvas, TStroke, TLayout, TRoles> {
    const style: BaseStyle<TCanvas, TStroke, TLayout, TRoles> = {
        id: options.id,
        name: options.name,
        typography: { fallback: options.fallback, roles: options.roles, fonts: options.fonts },
        canvas: options.canvas,
        fills: options.treatment.fills,
        jitter: options.treatment.jitter,
        label: options.treatment.label,
        frame: options.treatment.frame,
        stroke: options.stroke,
        layout: options.layout,
        chrome: options.chrome,
    };
    if (options.sparkles !== undefined) {
        style.sparkles = options.sparkles;
    }
    return style;
}
