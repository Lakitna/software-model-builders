/**
Shared shapes for the pyramid renderer: what a render call takes, and the measured edge geometry

`sketchGeometry` and the shape paths both build on.
*/

import type { PyramidStyle } from '../styles/types';

export interface EdgeGeometry {
    y: number;
    leftX: number;
    rightX: number;
    centerX: number;
}

/**
Equal layer height for the current model, so total height scales with layer count.
*/

export interface RenderOptions {
    /**
    Add WYSIWYG affordances (placeholders, hover classes). Exports render without them.
    */
    isEditing?: boolean;
    /**
    Render with the dark canvas palette. Matches the app's current theme.
    */
    isDark?: boolean;
    /**
    Draw the subtle builder attribution as a caption below the sheet. Set by exports.
    */
    shouldDrawAttribution?: boolean;
    /**
    The visual language to render in. Defaults to classic.
    */
    style?: PyramidStyle;
    /**
    Omit the canvas background rect so the sheet stays transparent (PNG exports).
    */
    isTransparentBackground?: boolean;
    /**
    Drop the title band from an export. The editing canvas always shows it.
    */
    shouldIncludeTitle?: boolean;
    /**
    Drop the descriptor block from an export. The editing canvas always shows it.
    */
    shouldIncludeDescription?: boolean;
    /**
    Drop the right-hand legend/notes column from an export. The editing canvas always shows it.
    */
    shouldIncludeLegend?: boolean;
}

/**
 * Render the complete view representation (pyramid + legend) as a single standalone SVG element.
 */
