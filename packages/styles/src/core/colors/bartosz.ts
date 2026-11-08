/**
Bartosz (bartosz.nl brand): shades of purple only, like the brand's marketing diagrams. White paper
with purple ink in light mode; night purple with lilac ink in the dark, where the brand's mint
survives as the accent. Every fill reaches ≥ 3:1 against its ground.
*/
import { WHITE } from './neutrals';

const purple = '#5a2cbc';
const night = '#150c2e';
const lilac = '#9f7bea';
const mint = '#92e8e3';
// Chip text on the lilac outline in dark mode.
const deep = '#3b1e78';
// Secondary night-mode text (notes, tick labels).
const softText = '#e6dcfa';
// Primary night-mode text (phase labels, legend text).
const paleText = '#efeafb';

/**
Brand purple as ink on white paper; every plot rule is that same purple, and the pills are the
site's outline style: white ground, purple border, purple text.
*/
const canvas = {
    light: {
        background: WHITE,
        separator: WHITE,
        notes: purple,
        hint: purple,
        chip: WHITE,
        chipStroke: purple,
        chipText: purple,
        title: purple,
        ink: purple,
        axis: purple,
        grid: '#eee9fa',
        phaseTick: '#e2d9f6',
        phaseLabel: purple,
        eventLine: purple,
        eventLabel: purple,
        tickLabel: purple,
        axisTitle: purple,
        curveLabel: purple,
        curveLabelHalo: WHITE,
        legendText: purple,
        legendMuted: purple,
        legendSwatchStroke: purple,
    },
    dark: {
        background: night,
        separator: night,
        notes: softText,
        hint: mint,
        chip: WHITE,
        chipStroke: lilac,
        chipText: deep,
        title: WHITE,
        ink: lilac,
        axis: lilac,
        grid: '#241645',
        phaseTick: '#2f2058',
        phaseLabel: paleText,
        eventLine: lilac,
        eventLabel: lilac,
        tickLabel: softText,
        axisTitle: WHITE,
        curveLabel: deep,
        curveLabelHalo: WHITE,
        legendText: paleText,
        legendMuted: softText,
        legendSwatchStroke: lilac,
    },
};

export const bartosz = {
    purple,
    night,
    lilac,
    mint,
    deep,
    softText,
    paleText,
    // Shades of purple only — like the brand's marketing diagrams. All ≥ 3:1 on their ground.
    fills: {
        light: [purple, '#24124d', '#7a4fd0', deep, '#9b6fe0', '#4a148c'],
        dark: [lilac, '#c9b3f5', '#7a52cc', '#b79cf0', '#e2d7fa', '#8a63e0'],
    },
    canvas,
};
