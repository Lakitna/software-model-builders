/**
RISK-app-tam-79 — a style or theme switch never reseeds an in-flight draft: a dirty draft and an
open picker's draft both survive the chrome change and record the new chrome signature.
*/
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createDraft } from '../../src/editor/draft';
import { createState } from '../../src/editor/state';
import { createDefaultModel } from '../../src/model';
import { getStyle, regionColor } from '../../src/styles';

const mocks = vi.hoisted(() => ({
    activeStyleId: 'classic',
    dark: false,
}));

vi.mock('@repo/theme', () => ({
    isDarkMode: () => mocks.dark,
}));

vi.mock('../../src/style-state', async () => {
    const { getStyle: resolveStyle } = await import('../../src/styles');
    return {
        getActiveStyle: () => resolveStyle(mocks.activeStyleId),
        builderStyles: {},
    };
});

describe('RISK-app-tam-79 the chrome switch leaves an in-flight draft alone', () => {
    beforeEach(() => {
        mocks.activeStyleId = 'classic';
        mocks.dark = false;
    });

    it('keeps a dirty draft in flight across a style switch', () => {
        const model = createDefaultModel();
        const state = createState();
        state.selected = { region: 'cherry-pick' };
        const draft = createDraft(state, () => model);
        draft.syncDraft();
        state.draft = { color: '#123456', colorCustom: true };
        draft.markDirty();

        mocks.activeStyleId = 'contrast';
        draft.syncChrome(false);

        expect(state.draft).toEqual({ color: '#123456', colorCustom: true });
        expect(draft.isDirty()).toBe(true);
    });

    it('keeps an open picker draft across a theme switch', () => {
        const model = createDefaultModel();
        const state = createState();
        state.selected = { region: 'cherry-pick' };
        const draft = createDraft(state, () => model);
        draft.syncDraft();
        const lightColor = regionColor(getStyle('classic'), 1, false);
        const darkColor = regionColor(getStyle('classic'), 1, true);
        expect(lightColor).not.toBe(darkColor);
        expect(state.draft === undefined ? undefined : state.draft.color).toBe(lightColor);

        mocks.dark = true;
        draft.syncChrome(true);

        expect(state.draft === undefined ? undefined : state.draft.color).toBe(lightColor);
    });
});
