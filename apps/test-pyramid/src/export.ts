/**
Image export for the pyramid. The sheet is rendered FRESH from the model (never the editing
overlays), so selection UI cannot leak into a file, and the active style's bundled fonts are inlined
so the SVG/PNG renders the same offline.
 *
 * `createSheetExporter` owns the string/download/preview plumbing; this file only says how a pyramid
 * sheet is built and what its ground colour is.
 */

import { createSheetExporter } from '@repo/ui';

import type { PyramidModel } from './model';
import { renderPyramidSvg } from './render';
import { getActiveStyle } from './style-state';

export const exporter = createSheetExporter<PyramidModel>({
    render(model, request) {
        const svg = renderPyramidSvg(model, {
            style: getActiveStyle(),
            isDark: request.isDark,
            shouldDrawAttribution: true,
            isTransparentBackground: request.isTransparent,
        });
        const { width, height } = svg.viewBox.baseVal;
        return { svg, width, height };
    },
    fontFaces: () => getActiveStyle().typography.fonts,
    groundColor: (isDark) => {
        const { canvas } = getActiveStyle();
        return isDark ? canvas.dark.background : canvas.light.background;
    },
    subject: 'pyramid',
});
