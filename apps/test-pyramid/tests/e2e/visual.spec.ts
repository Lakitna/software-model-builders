/**
 * RISK-app-pyr-35 — visual regression baseline.
 *
 * Characterization only: these snapshots describe today's build, not a statement of desired
 * behaviour. Re-seed them deliberately (`npm run test:e2e:update`) in a commit whose message says
 * the visual change is intentional — never as part of a refactor step.
 *
 * ONE TEST PER STYLE, with both themes inside it: the theme toggle only swaps CSS custom properties
 * and re-renders, so a second boot per theme bought nothing but a page load. Each style still gets
 * its own test — and its own baseline files — so a red names the style that moved.
 *
 * The snapshots live per engine:
 * `__screenshots__/chromium|firefox/visual.spec.ts/`. Chromium and Firefox rasterise text and shape
 * edges differently, so each engine is compared with its own committed baseline.
 */
import { describeStyleBaselines } from '@repo/e2e-support';

import { STYLES } from '../../src/styles';
import { gotoApp } from './helpers';

const CANVAS = '#pyramid-container svg';

describeStyleBaselines({ gotoApp, canvas: CANVAS, styles: STYLES });
