/**
The builder descriptor: the one place that names what this app is. `defineBuilder` type-checks it
against the shared `Builder<TModel>` contract, so the shell, the scaffolding and the tests can
discover this builder without guessing at its modules.
*/
import { defineBuilder } from '@repo/builder';

import { APP_META } from './app-meta';
import { PRESETS, type PyramidModel, cloneModel, parseModel } from './model';
import { renderPyramidSvg } from './render';
import { getActiveStyle } from './style-state';
import { decodeModel, encodeModel } from './url-state';

export const builder = defineBuilder<PyramidModel>({
    id: APP_META.id,
    title: APP_META.title,
    createDefaultModel: () => cloneModel(PRESETS[2].data),
    cloneModel,
    parseModel,
    encodeModel,
    decodeModel,
    render(model, options) {
        const svg = renderPyramidSvg(model, { style: getActiveStyle(), isDark: options.isDark });
        const { width, height } = svg.viewBox.baseVal;
        return { svg, width, height };
    },
});
