/**
Coloured-pencil hatching inside an engineering frame. The regions are hatched rather than filled, so
the ramp is the muted pencil set the recipe cycles.
*/
import { createStyle } from './style-kit';

export const draftsmanStyle = createStyle({
    id: 'draftsman',
    name: 'Draftsman',
    recipe: 'draftsman',
    paper: { light: '#fbf9f4', dark: '#15181d' },
    ink: { light: '#2b2b2b', dark: '#dfe3e8' },
    muted: { light: '#a8a293', dark: '#4a5361' },
    accent: { light: '#1f4e79', dark: '#9cc3e8' },
    danger: { light: '#b3455a', dark: '#ff8a9c' },
    regions: {
        light: ['#b3455a', '#3f6fb5', '#7a5fae', '#c07a2e', '#4f8f5f'],
        dark: ['#c9647a', '#5c8bd1', '#9b82cc', '#d99b52', '#6fae80'],
    },
});
