/**
 * The component harness: ONE colour picker and nothing else.
 *
 * A package GUI suite exists to prove a *component*'s contract, so this page deliberately has no app
 * shell, no toolbar and no canvas — just the picker, a fixed style's fill data and a log of the
 * callbacks it made. Tests drive it exactly like a user (click, drag, type) and read the DOM back;
 * there are no globals and no test-only API.
 *
 * Two invariants, both learned in the app suites:
 * - the chrome custom properties must exist, because the popover's sizes, borders and track gradients
 *   come from `chrome.css` and would otherwise resolve to nothing. The apps write them per style
 *   (`applyChromeVars`); here they are the fixed theme below, which is what makes the assertions
 *   deterministic.
 * - no fonts are loaded, so nothing here (or in the spec) may assert on text width.
 *
 * The fixture's state is one object rather than a set of module-level `let`s: the suites' convention
 * (and `unicorn/no-top-level-assignment-in-function`) is that state a function reassigns lives inside
 * a factory — a fixture object keeps that spirit without a factory.
 */

import { type PatternName, type StyleFills, fillChipsFor, isPatternName } from '@repo/styles';

import { type ColorPickerFills, createColorPicker } from '../../src/index';

const CHROME_VARS: Readonly<Record<string, string>> = {
    '--surface': '#ffffff',
    '--background': '#ffffff',
    '--text': '#1a1a1a',
    '--text-muted': '#666666',
    '--border': '#d0d0d0',
    '--accent': '#002fa7',
    '--accent-ink': '#ffffff',
    '--hover': '#f0f0f0',
    '--font-ui': 'system-ui, sans-serif',
};
for (const [name, value] of Object.entries(CHROME_VARS)) {
    document.documentElement.style.setProperty(name, value);
}

/**
A style with a coloured hatch AND a gradient, so all three fill tabs have something real to show.
*/
const STYLE_FILLS: StyleFills = {
    mode: 'pattern',
    patterns: [{ name: 'diag45', color: '#b3455a' }, { name: 'cross' }],
    gradients: [{ stops: ['#ff9a9e', '#fad0c4'], angle: 90 }],
    patternSpacing: 10,
    patternStroke: 2,
    patternOpacity: 0.75,
};

interface Fixture {
    color: string;
    colorCustom?: boolean;
    fillPattern?: PatternName;
    patternColor?: string;
    patternScale?: number;
    gradientColors?: string[];
    gradientAngle?: number;
}

const shape: Fixture = { color: '#3366cc' };

/**
The fill menu's state, kept the way an app keeps it on its model — plus the two callback counters the
page shows and the spec reads.
*/
const state: {
    value: string;
    stop: number;
    input: number;
    change: number;
} = { value: '', stop: 0, input: 0, change: 0 };

const events = document.querySelector('#events');
const log = (): void => {
    if (events !== null) {
        events.textContent = `input:${String(state.input)} change:${String(state.change)}`;
    }
};

const stopsOf = (): readonly string[] =>
    shape.gradientColors ?? STYLE_FILLS.gradients?.[0]?.stops ?? [shape.color, shape.color];

const chips = () =>
    fillChipsFor({
        fills: STYLE_FILLS,
        shape,
        color: shape.color,
        index: 0,
        ink: '#000000',
    });

const fills: ColorPickerFills = {
    get value() {
        return state.value;
    },
    get chips() {
        return chips();
    },
    select(next, colour) {
        state.value = next;
        shape.color = colour;
        const patternName = next.startsWith('pat:') ? next.slice('pat:'.length) : undefined;
        if (patternName !== undefined && isPatternName(patternName)) {
            shape.fillPattern = patternName;
            shape.patternColor = colour;
            delete shape.colorCustom;
        } else if (next.startsWith('grad:')) {
            shape.gradientColors = [...stopsOf()];
            delete shape.colorCustom;
        } else if (next === '') {
            delete shape.colorCustom;
            delete shape.fillPattern;
            delete shape.gradientColors;
        } else {
            shape.colorCustom = true;
            delete shape.fillPattern;
            delete shape.gradientColors;
        }
        return chips();
    },
    selectStop(index) {
        // The picker owns "the stop being edited"; this harness keeps one gradient, so it only has to
        // remember the index (an app writes the colour onto that stop).
        state.stop = index;
    },
    pattern: {
        setScale(scale) {
            shape.patternScale = scale;
            return chips();
        },
    },
    gradient: {
        setAngle(angle) {
            shape.gradientAngle = angle;
            return chips();
        },
        addStop() {
            if (stopsOf().length < 8) {
                shape.gradientColors = [...stopsOf(), '#123456'];
            }
            return chips();
        },
        removeStop() {
            if (stopsOf().length > 2) {
                shape.gradientColors = stopsOf().slice(0, -1);
            }
            return chips();
        },
    },
};

const picker = createColorPicker({
    ariaLabel: 'Layer colour',
    value: shape.color,
    alpha: { min: 0.05, max: 1, read: () => 1 },
    presets: [{ color: '#ff9a9e', label: 'Preset one' }],
    fills,
    // The apps' own editable fields are outside this harness; one element stands in for them so the
    // "a press on an editable target closes without committing" rule can still be proven elsewhere.
    isEditableTarget: (target) => target instanceof Element && target.closest('#editable') !== null,
    onInput: () => {
        state.input += 1;
        log();
    },
    onChange: () => {
        state.change += 1;
        log();
    },
});

const host = document.querySelector('#host');
host?.append(picker.element);
log();
