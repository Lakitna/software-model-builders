/**
The `model-builders:*` keys the suites seed and assert.

Site-wide by design: a viewer's theme, style and export preferences follow them between builders, so
a suite that seeds one app's storage is describing the whole site's contract.
*/
export const STORAGE_KEYS = {
    theme: 'model-builders:theme',
    style: 'model-builders:style',
    colorModel: 'model-builders:color-model',
    pngExport: 'model-builders:png-export',
    svgExport: 'model-builders:svg-export',
} as const;
