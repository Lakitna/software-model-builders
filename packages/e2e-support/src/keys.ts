/**
The `model-builders:*` keys the suites seed and assert.

Site-wide by design: a viewer's theme, style and export preferences follow them between builders, so
a suite that seeds one app's storage is describing the whole site's contract.
*/
import { DEFAULT_THEME_STORAGE_KEY } from '@repo/theme';
import { MODEL_STORAGE_KEY, PNG_SETTINGS_KEY, STYLE_STORAGE_KEY, SVG_SETTINGS_KEY } from '@repo/ui';

export const STORAGE_KEYS = {
    theme: DEFAULT_THEME_STORAGE_KEY,
    style: STYLE_STORAGE_KEY,
    colorModel: MODEL_STORAGE_KEY,
    pngExport: PNG_SETTINGS_KEY,
    svgExport: SVG_SETTINGS_KEY,
} as const;
