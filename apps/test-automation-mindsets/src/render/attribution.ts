/**
The builder's URL, drawn only in an export — a caption in the strip below the framed sheet.

The faces every other text node in the sheet names, so this one must too: a file with no page to
inherit from would otherwise fall back to the reader's serif.
*/
import { textElement } from '@repo/svg';

import type { MindsetsStyle } from '../styles';
import type { SheetLayout } from './layout';

const ATTRIBUTION_URL = 'https://share.lakitna.nl/test-automation-mindsets-builder';

export function appendAttribution(
    svg: SVGSVGElement,
    layout: SheetLayout,
    style: MindsetsStyle,
    palette: MindsetsStyle['canvas']['light']
): void {
    svg.append(
        textElement(ATTRIBUTION_URL, {
            x: layout.width,
            y: layout.frameHeight + 12,
            'text-anchor': 'end',
            fill: palette.hint,
            'font-size': 10,
            'font-weight': 400,
            'font-family': style.typography.fallback,
        })
    );
}
