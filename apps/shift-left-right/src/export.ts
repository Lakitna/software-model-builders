/**
 * Image export. Both formats render a FRESH SVG from the model (never the editing overlays), so
 * selection UI never leaks into files. Exports are WYSIWYG for the ACTIVE style: the same
 * `renderGraphSvg` path runs, and the style's bundled fonts are inlined so SVG/PNG leave the page
 * with the real typefaces, offline and untainted.
 *
 * `createSheetExporter` owns the string/download/preview plumbing; this file only says how a graph
 * sheet is built, how its size is measured and what its ground colour is.
 */

import { createSheetExporter } from '@repo/ui';

import type { GraphModel } from './model';
import { computeLayout, renderGraphSvg } from './render';
import { getActiveStyle } from './style-state';

export const exporter = createSheetExporter<GraphModel>({
    render(model, request) {
        const { svg, geom } = renderGraphSvg(model, {
            style: getActiveStyle(),
            isDark: request.isDark,
            shouldDrawAttribution: true,
            isTransparentBackground: request.isTransparent,
            shouldIncludeLegend: request.shouldIncludeLegend,
        });
        return { svg, width: geom.width, height: geom.height };
    },
    measure(model, request) {
        const geom = computeLayout(model, {
            style: getActiveStyle(),
            isDark: request.isDark,
            isTransparentBackground: request.isTransparent,
            shouldIncludeLegend: request.shouldIncludeLegend,
            // The export always draws the attribution strip, which grows the sheet — measure with
            // the same option or the size hint promises a shorter image than the download delivers.
            shouldDrawAttribution: true,
        });
        return { width: geom.width, height: geom.height };
    },
    fontFaces: () => getActiveStyle().typography.fonts,
    groundColor: (isDark) => {
        const { canvas } = getActiveStyle();
        return isDark ? canvas.dark.background : canvas.light.background;
    },
    subject: 'graph',
});
