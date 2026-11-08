/**
Draftsman: a black-and-white engineering drawing. Warm drawing paper, graphite ink, sepia notes;
night mode is the same sheet under a lamp, with the ink turned cream. The pencil hues are shared with
the hatch patterns in `recipes.ts`.
*/

const paper = '#fbfaf6';
const ink = '#1c1c1a';
const notes = '#3a382f';
const darkGround = '#17181a';
const darkInk = '#f2efe6';
const darkNotes = '#c9c5b8';

// Coloured-pencil hues, shared by the fill palette and the hatch patterns.
const pencils = {
    red: '#b3455a',
    blue: '#3f6fb5',
    violet: '#7a5fae',
    ochre: '#c07a2e',
    green: '#4f8f5f',
    graphite: '#4a4a4a',
};

const canvas = {
    light: {
        background: paper,
        separator: paper,
        notes,
        // The pyramid's hint grey; the graph keeps its own and overrides it.
        hint: '#a8a49a',
        chip: paper,
        chipStroke: ink,
        chipText: ink,
        title: ink,
        ink,
        axis: ink,
        grid: '#e8e4d6',
        phaseTick: '#ddd8c8',
        phaseLabel: ink,
        eventLine: ink,
        eventLabel: ink,
        tickLabel: notes,
        axisTitle: ink,
        curveLabel: ink,
        curveLabelHalo: paper,
        legendText: ink,
        legendMuted: notes,
        legendSwatchStroke: ink,
    },
    dark: {
        background: darkGround,
        badgeForeground: darkGround,
        separator: darkGround,
        notes: darkNotes,
        hint: '#6b675e',
        chip: darkGround,
        chipStroke: darkInk,
        chipText: darkInk,
        title: darkInk,
        ink: darkInk,
        axis: darkInk,
        grid: '#2a2b2e',
        phaseTick: '#33343a',
        phaseLabel: darkInk,
        eventLine: darkInk,
        eventLabel: darkInk,
        tickLabel: darkNotes,
        axisTitle: darkInk,
        curveLabel: darkInk,
        curveLabelHalo: darkGround,
        legendText: darkInk,
        legendMuted: darkNotes,
        legendSwatchStroke: darkInk,
    },
};

export const draftsman = {
    pencils,
    fills: {
        light: [
            pencils.red,
            pencils.blue,
            pencils.green,
            pencils.violet,
            pencils.ochre,
            pencils.graphite,
        ],
        dark: ['#d4607a', '#6c8fd8', '#6fae7f', '#9a80c8', '#d99a52', '#b8b5ac'],
    },
    canvas,
};
