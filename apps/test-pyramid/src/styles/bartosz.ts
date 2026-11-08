import { CHROME_BASE, RECIPES, STYLE_COLORS, withFontUi } from '@repo/styles';
import type { PyramidStyle } from './types';

const MONTSERRAT = "'Montserrat'";
const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

/**
 * Bartosz: the corporate look of bartosz.nl â€” brand purple (#5A2CBC) used as INK on
 * white paper (their blog literally sets body text in purple). Their marketing
 * diagrams run on shades of purple alone, so both modes do too: every layer fill is
 * a purple (night â†’ brand â†’ lilac), chips are white pills outlined in purple, and
 * the brand's mint (#92E8E3) survives only as an accent â€” a pale mint wash behind
 * the light-mode app chrome and the attribution hint in dark mode. Montserrat type
 * (ARS Maquette's open-source cousin). Flat color blocks, no jitter, no decoration:
 * precision-tested software, grensverleggend. Every fill reaches â‰¥ 3:1 against its
 * ground; chips hit â‰¥ 7:1.
 */
export const bartoszStyle: PyramidStyle = {
    id: 'bartosz',
    name: 'Bartosz',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: MONTSERRAT, weight: 700, size: 22 },
            label: { family: MONTSERRAT, weight: 600, size: 15 },
            notes: { family: MONTSERRAT, weight: 400, size: 13, lineHeight: 18 },
            descriptor: { family: MONTSERRAT, weight: 400, size: 13, lineHeight: 18 },
            attribution: { family: MONTSERRAT, weight: 400, size: 10 },
        },
        fonts: [
            ['Montserrat', 400],
            ['Montserrat', 600],
            ['Montserrat', 700],
        ],
    },
    canvas: STYLE_COLORS.bartosz.canvas,
    ...RECIPES.bartosz,
    // Flat blocks separated by ground-colored gaps â€” the site's clean color-band look.
    stroke: { layerOutline: 0, separatorWidth: 4 },
    legendRule: false,
    legendLeaders: undefined,
    layers: {
        colorSource: 'palette',
        palette: {
            // Shades of purple only â€” like their marketing diagrams. All â‰¥ 3:1 on white.
            light: STYLE_COLORS.bartosz.fills.light,
            // Shades of purple only. All â‰¥ 3:1 against the night-purple ground.
            dark: STYLE_COLORS.bartosz.fills.dark,
        },
    },
    layout: {
        baseUnit: 6,
        padding: 12,
        titleSpace: 60,
        descriptorSpace: 20,
        targetAspect: 1.4,
        heightAnchor: 430,
        minLayerHeight: 50,
        maxLayerHeight: 300,
        legendWidth: 400,
        legendGap: 24,
    },
    chrome: withFontUi(CHROME_BASE.bartosz, `${MONTSERRAT}, ${STACK}`),
};
