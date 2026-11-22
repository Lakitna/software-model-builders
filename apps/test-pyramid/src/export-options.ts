/**
The pyramid's extra export control, in one literal.
No imports on purpose, so `tsdown.config.ts` can load it in plain Node: the build renders the
checkbox (the markup) and the manifest declares the same option (what the dialog reads), and both
must come from these fields. Structurally identical to `ExportOption` in `@repo/build-config`.
*/
export const EXPORT_OPTIONS = [
    {
        id: 'legend',
        label: 'Include legend',
    },
] as const;
