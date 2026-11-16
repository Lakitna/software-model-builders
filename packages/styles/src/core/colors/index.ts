/**
 * The literal colours each visual language is built from, defined once — one module per style.
 *
 * Two tables live on each style entry:
 *
 * - `fills` — the light/dark fill palette (and the draftsman's pencil hues). These were previously
 *   typed out in full in every builder's `styles/<id>.ts` — the same hex arrays copied between the
 *   pyramid and the graph, and again in `recipes.ts`. That is a drift vector: a brand colour change
 *   meant finding every copy.
 * - `canvas` — the light/dark canvas token palette. The pyramid and the graph describe the same
 *   visual language on the same ground, so they share one table: the pyramid reads the page tokens
 *   (`background`, `separator`, `notes`, `chip*`, `title`, `ink`, `hint`), the graph the plot tokens
 *   (`axis`, `grid`, `phase*`, `event*`, `tick*`, `curve*`, `legend*`) plus the ones both use. A
 *   builder references the table and overrides only a value that genuinely differs in that app.
 *
 * `classic` carries no `fills`: the pyramid and the graph both paint it from their stored model
 * `PALETTE` (`colorSource: 'data'`), so there is no style-owned fill cycle to keep. Its `canvas` is
 * the one shared table every app's classic reads, plus the graph's `accent`/`accentBright`/
 * `accentInk` chrome overrides. It holds no app-named member: a plane's own palette belongs to the
 * app that paints it.
 */
import { bartosz } from './bartosz';
import { classic } from './classic';
import { contrast } from './contrast';
import { deStijl } from './de-stijl';
import { draftsman } from './draftsman';
import { toon } from './toon';
import { unicorn } from './unicorn';

export const STYLE_COLORS = {
    classic,
    bartosz,
    contrast,
    'de-stijl': deStijl,
    draftsman,
    toon,
    unicorn,
};
