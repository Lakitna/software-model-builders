/**
The builder descriptor: the one place that names what this app is.
`defineBuilder` type-checks it against the shared `Builder<TModel>` contract, and the entry file boots
from it — so a scanner, the shell or a test can discover this builder without guessing.
*/
import { defineBuilder, type Builder } from '@repo/builder';

import { APP_META } from './app-meta';
import { cloneModel, createDefaultModel, parseModel, type MindsetsModel } from './model';
import { renderSheet } from './render';
import { DEFAULT_STYLE_ID, getStyle } from './styles';
import { decodeModel, encodeModel } from './url-state';

export const builder: Builder<MindsetsModel> = defineBuilder({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel,
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render: (model, options) =>
        renderSheet(model, {
            style: getStyle(DEFAULT_STYLE_ID),
            isDark: options.isDark,
        }),
});
