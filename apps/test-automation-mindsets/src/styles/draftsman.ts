/**
Coloured-pencil hatching inside an engineering frame. The regions are hatched rather than filled, so
the ramp is the muted pencil set the recipe cycles.
*/
import { STYLE_COLORS } from '@repo/styles';

import { createStyle } from './style-kit';

const { pencils } = STYLE_COLORS.draftsman;

export const draftsmanStyle = createStyle({
    id: 'draftsman',
    name: 'Draftsman',
    recipe: 'draftsman',
    paper: { light: '#fbf9f4', dark: '#15181d' },
    ink: { light: '#2b2b2b', dark: '#dfe3e8' },
    muted: { light: '#a8a293', dark: '#4a5361' },
    accent: { light: '#1f4e79', dark: '#9cc3e8' },
    danger: { light: pencils.red, dark: '#ff8a9c' },
    // The pencil tin, in the order the five mindsets sit on the sheet.
    regions: {
        light: [pencils.red, pencils.blue, pencils.violet, pencils.ochre, pencils.green],
        dark: ['#c9647a', '#5c8bd1', '#9b82cc', '#d99b52', '#6fae80'],
    },
});
