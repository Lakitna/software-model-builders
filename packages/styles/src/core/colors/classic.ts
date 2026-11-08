/**
Classic: the look every builder shipped before the style system existed, kept as close to verbatim
as convergence allows so `classic` — and every link made before styles existed — still reads as the
original. One canvas serves all three apps: the pyramid's page tokens and the graph's plot tokens
live in the same table, exactly like the other six styles, and the originals' drift (the graph's
navy ink) is gone.
*/
import { WHITE } from './neutrals';

// The shared ground: the pyramid's white / blue-slate.
const ground = { light: WHITE, dark: '#1e232b' };

const ink = '#1c1c1c';
const inkDark = '#e6e9ee';
// Secondary text: 7:1 or better on its own ground, so every label on the sheet clears AAA.
const notes = '#555555';
const notesDark = '#a9b3c0';

// The link/primary colour; the shared `CHROME_BASE.classic` uses a mid blue instead.
const accent = '#002fa7';
const accentBright = '#6c8cff';

const canvas = {
    light: {
        // Page tokens (the pyramid) — tied to the ink family.
        background: ground.light,
        separator: ground.light,
        notes,
        hint: '#5f6b7a',
        chip: WHITE,
        chipStroke: '#00000022',
        chipText: ink,
        title: ink,
        ink,
        // Plot tokens (the graph) — the same ink, and the accent reserved for events.
        axis: ink,
        grid: '#e7ebf0',
        phaseTick: '#dfe3e8',
        phaseLabel: ink,
        eventLine: accent,
        eventLabel: accent,
        tickLabel: notes,
        axisTitle: ink,
        curveLabel: ink,
        curveLabelHalo: WHITE,
        legendText: ink,
        legendMuted: notes,
        legendSwatchStroke: '#00000022',
    },
    dark: {
        background: ground.dark,
        separator: ground.dark,
        notes: notesDark,
        hint: notesDark,
        chip: '#2a313c',
        chipStroke: '#ffffff33',
        chipText: inkDark,
        title: inkDark,
        ink: inkDark,
        axis: inkDark,
        grid: '#2a313c',
        phaseTick: '#2a313c',
        phaseLabel: inkDark,
        eventLine: accentBright,
        eventLabel: accentBright,
        tickLabel: notesDark,
        axisTitle: inkDark,
        curveLabel: inkDark,
        curveLabelHalo: ground.dark,
        legendText: inkDark,
        legendMuted: notesDark,
        legendSwatchStroke: '#ffffff33',
    },
};

export const classic = {
    accent,
    accentBright,
    accentInk: WHITE,
    canvas,
    // The mindsets plane's classic: the shared ground with its own warm ink and five-field ramp.
    mindsets: {
        paper: ground,
        ink: { light: '#23201a', dark: '#e6e9ee' },
        muted: { light: '#a9a294', dark: '#4a5361' },
        accent: { light: '#1f4e79', dark: '#9cc3e8' },
        danger: { light: '#c0392b', dark: '#ff7b72' },
        regions: {
            light: ['#b26a00', '#c0392b', '#96356b', '#4a4380', '#003f5c'],
            dark: ['#ffb84d', '#ff8a88', '#d174a8', '#7d76b5', '#3a7ca5'],
        },
    },
};
