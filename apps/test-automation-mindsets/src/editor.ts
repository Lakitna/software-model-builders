// The mindsets editing surface entry: wiring only (see `editor/` for the modules).
import type { EditorHandlers } from '@repo/ui';

import type { MindsetsModel } from './model';
import { createEditor as composeEditor } from './editor/compose';
import type { EditorDom, MindsetsEditor, Warn } from './editor/host';

export type { EditorDom, MindsetsEditor, Warn } from './editor/host';

/**
`createEditor`'s signature, spelled here because the re-export would otherwise lose the host types
that are only used behind it.
*/
export const createEditor: (
    handlers: EditorHandlers<MindsetsModel>,
    dom: EditorDom,
    warn: Warn
) => MindsetsEditor = composeEditor;
