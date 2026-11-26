/**
The pyramid's extra export controls, in one literal.
No imports on purpose, so `tsdown.config.ts` can load it in plain Node: the build renders the
checkboxes (the markup) and the manifest declares the same options (what the dialogs read), and
both must come from these fields. Structurally identical to `ExportOption` in `@repo/build-config`.
*/
export const EXPORT_OPTIONS = [
    {
        id: 'title',
        label: 'Include title',
    },
    {
        id: 'description',
        label: 'Include description',
    },
    {
        id: 'legend',
        label: 'Include legend',
    },
] as const;
