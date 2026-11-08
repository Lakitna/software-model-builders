/**
The builder descriptor: the one place that names what this app is. `defineBuilder` type-checks it
against the shared `Builder<TModel>` contract, so the shell, the scaffolding and the tests can
discover this builder without guessing at its modules.
*/
import { defineBuilder } from '@repo/builder';

import { APP_META } from './app-meta';
import { type GraphModel, cloneModel, parseModel } from './model';
import { PRESETS } from './presets';
import { renderGraphSvg } from './render';
import { getActiveStyle } from './style-state';
import { decodeModel, encodeModel } from './url-state';

export const builder = defineBuilder<GraphModel>({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel: () => cloneModel(PRESETS[0].data),
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render(model, options) {
        const { svg, geom } = renderGraphSvg(model, {
            style: getActiveStyle(),
            isDark: options.isDark,
        });
        return { svg, width: geom.width, height: geom.height };
    },
});
