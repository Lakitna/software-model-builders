/**
One style, written against the shared contract (`BaseStyle` from `@repo/styles`) and spreading a
shared recipe. Add canvas/stroke/layout/roles of your own and more entries in `STYLES` as needed;
every style id is public API (share links, stored preferences) — never rename a shipped one.
*/
import { RECIPES, type BaseStyle, type ChromeTokens, type TypographyRole } from '@repo/styles';

interface SkeletonPalette {
    background: string;
    text: string;
    accent: string;
    border: string;
}

interface SkeletonStroke {
    itemBorder: number;
}

interface SkeletonLayout {
    padding: number;
    rowGap: number;
    titleSize: number;
}

interface SkeletonRoles {
    title: TypographyRole;
    label: TypographyRole;
}

export type SkeletonStyle = BaseStyle<
    SkeletonPalette,
    SkeletonStroke,
    SkeletonLayout,
    SkeletonRoles
>;

const STACK = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

const chrome = (theme: 'light' | 'dark'): ChromeTokens => ({
    '--background': theme === 'dark' ? '#14171d' : '#f5f6f8',
    '--surface': theme === 'dark' ? '#1e232b' : '#ffffff',
    '--border': theme === 'dark' ? '#3a4250' : '#dfe3e8',
    '--text': theme === 'dark' ? '#e6e9ee' : '#1c1c1c',
    '--text-muted': theme === 'dark' ? '#9aa4b2' : '#5f6b7a',
    '--accent': theme === 'dark' ? '#5b8cff' : '#2a6df4',
    '--accent-ink': '#ffffff',
    '--danger': theme === 'dark' ? '#ff7b72' : '#c0392b',
    '--hover': theme === 'dark' ? '#2a313c' : '#eef1f5',
    '--font-ui': STACK,
});

const skeletonStyle: SkeletonStyle = {
    id: 'skeleton',
    name: 'Skeleton',
    typography: {
        fallback: STACK,
        roles: {
            title: { family: '', weight: 700, size: 22 },
            label: { family: '', weight: 400, size: 15 },
        },
        fonts: [],
    },
    canvas: {
        light: { background: '#fffdf8', text: '#23201a', accent: '#1f4e79', border: '#d8d1c2' },
        dark: { background: '#14171d', text: '#e6e9ee', accent: '#9cc3e8', border: '#3a4250' },
    },
    // The recipe (fills/jitter/label/frame) comes from the shared table — the same one both
    // shipped builders use, so a new builder starts inside the house style.
    ...RECIPES.toon,
    stroke: { itemBorder: 1 },
    layout: { padding: 24, rowGap: 12, titleSize: 44 },
    chrome: { light: chrome('light'), dark: chrome('dark') },
};

export const STYLES = [skeletonStyle] as const;
export const DEFAULT_STYLE_ID = 'skeleton';

/**
Whether an id names a registered style. Guards anything read back from storage or the URL.
*/
export function isValidStyleId(id: string | null | undefined): id is string {
    return id !== null && id !== undefined && STYLES.some((style) => style.id === id);
}

export function getStyle(id: string | undefined): SkeletonStyle {
    return STYLES.find((style) => style.id === id) ?? skeletonStyle;
}
