/**
Image export for this builder. The sheet is rendered FRESH from the model — never the editing canvas —
so a selection ring or an inline editor cannot leak into a file, and the active style's bundled fonts
are inlined so the SVG/PNG renders the same offline.

`createSheetExporter` owns the string/download/preview plumbing; this file only says how a sheet is
built and what its ground colour is.
*/
import { createSheetExporter } from '@repo/ui';

import type { MindsetsModel } from './model';
import { renderSheet } from './render';
import { getActiveStyle } from './style-state';

export const exporter = createSheetExporter<MindsetsModel>({
    render(model, request) {
        const { svg, width, height } = renderSheet(model, {
            style: getActiveStyle(),
            isDark: request.isDark,
            isTransparent: request.isTransparent,
        });
        return { svg, width, height };
    },
    fontFaces: () => getActiveStyle().typography.fonts,
    groundColor: (isDark) => {
        const { canvas } = getActiveStyle();
        return isDark ? canvas.dark.background : canvas.light.background;
    },
    subject: 'test automation mindsets',
});
