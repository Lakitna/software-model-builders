/**
High contrast: WCAG AAA. Pure black/white grounds, ink all the way up, one Klein-blue accent for
events. The mid grey carries hint text (7:1 on white, 8.5:1 on black), and every fill reaches ≥ 3:1.
*/
import { BLACK, WHITE } from './neutrals';

const blue = '#002fa7';
const blueBright = '#6c8cff';
// 7:1 on white.
const midLight = '#595959';
// 8.5:1 on black.
const midDark = '#a6a6a6';

const canvas = {
    light: {
        background: WHITE,
        separator: WHITE,
        notes: BLACK,
        hint: midLight,
        chip: WHITE,
        chipStroke: BLACK,
        chipText: BLACK,
        title: BLACK,
        ink: BLACK,
        axis: BLACK,
        grid: midLight,
        phaseTick: midLight,
        phaseLabel: BLACK,
        eventLine: blue,
        eventLabel: blue,
        tickLabel: BLACK,
        axisTitle: BLACK,
        curveLabel: BLACK,
        curveLabelHalo: WHITE,
        legendText: BLACK,
        legendMuted: BLACK,
        legendSwatchStroke: BLACK,
    },
    dark: {
        background: BLACK,
        badgeForeground: BLACK,
        separator: BLACK,
        notes: WHITE,
        hint: midDark,
        chip: BLACK,
        chipStroke: WHITE,
        chipText: WHITE,
        title: WHITE,
        ink: WHITE,
        axis: WHITE,
        grid: midDark,
        phaseTick: midDark,
        phaseLabel: WHITE,
        eventLine: blueBright,
        eventLabel: blueBright,
        tickLabel: WHITE,
        axisTitle: WHITE,
        curveLabel: WHITE,
        curveLabelHalo: BLACK,
        legendText: WHITE,
        legendMuted: WHITE,
        legendSwatchStroke: WHITE,
    },
};

export const contrast = {
    blue,
    blueBright,
    black: BLACK,
    white: WHITE,
    midLight,
    midDark,
    // All ≥ 3:1 against white (light) / black (dark).
    fills: {
        light: [blue, '#b1000f', '#005e2e', '#5e0092', '#00676e', '#8a4b00'],
        dark: [blueBright, '#ff6b6b', '#58d68d', '#bb86fc', '#4dd0e1', '#ffb74d'],
    },
    canvas,
};
