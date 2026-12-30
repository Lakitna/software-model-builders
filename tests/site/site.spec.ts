/**
 * Site-level e2e: the seams the monorepo merge created — the landing page, the builders' subpaths,
 * deep links, and the site-wide `model-builders:*` preference keys. Each builder's own suite remains
 * the contract for its behaviour; nothing here re-derives it.
 *
 * The builder set is discovered from the assembled landing page's cards, not typed as a literal: a
 * new builder that ships a card is exercised without editing this spec, and one that is missing its
 * canvas entry fails naming the builder instead of being skipped.
 *
 * Deliberately no `page.evaluate` with browser globals: preferences are exercised through the UI
 * and the URL, the way a visitor does it.
 */
import { readFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { declaredStyleIds } from '../workspace/helpers';

/**
 * The canvas selector is the one app-specific fact a landing card does not carry. Keyed by builder
 * path; a discovered card with no entry fails rather than being skipped (`builder coverage`).
 */
const CANVAS_SELECTOR = new Map<string, string>([
    ['test-pyramid', '#pyramid-container svg'],
    ['shift-left-right', '#graph-container svg'],
    ['test-automation-mindsets', '#test-automation-mindsets-container svg'],
]);

interface LandingCard {
    path: string;
    card: string;
}

interface Builder extends LandingCard {
    canvas: string;
    styles: readonly string[];
}

/**
 * Every builder card on the assembled landing page, in the page's own order. The card's accessible
 * name is its call-to-action (`Open the …`), which the link role matches as a substring.
 */
function landingCards(): LandingCard[] {
    const landing = readFileSync(new URL('../../dist/index.html', import.meta.url), 'utf8');
    const cards: LandingCard[] = [];

    for (const match of landing.matchAll(/<a\b(?<attributes>[^>]*)>(?<body>[\s\S]*?)<\/a>/gu)) {
        const { groups } = match;
        const attributes =
            groups === undefined || groups.attributes === undefined ? '' : groups.attributes;
        if (!attributes.includes('class="card"')) {
            continue;
        }
        const pathMatch = /href="\.\/(?<path>[^"/]+)\/"/u.exec(attributes);
        const path =
            pathMatch === null || pathMatch.groups === undefined
                ? undefined
                : pathMatch.groups.path;
        const body = groups === undefined || groups.body === undefined ? '' : groups.body;
        const cardMatch = /<span class="go">(?<text>[^<]+)<\/span>/u.exec(body);
        const card =
            cardMatch === null || cardMatch.groups === undefined
                ? undefined
                : cardMatch.groups.text;
        if (path === undefined || card === undefined) {
            throw new Error(
                `the assembled landing page has a card without an href or "Open the …" action: ${match[0]}`
            );
        }
        cards.push({ path, card });
    }

    if (cards.length === 0) {
        throw new Error('the assembled landing page lists no builder cards');
    }

    return cards;
}

/**
 * The landing cards resolved through the canvas table. A card with no table entry throws here, with
 * the builder named, so no case silently skips it.
 */
function builders(): Builder[] {
    return landingCards().map(({ path, card }) => {
        const canvas = CANVAS_SELECTOR.get(path);
        if (canvas === undefined) {
            throw new Error(
                `the landing page lists "${path}" but CANVAS_SELECTOR has no canvas selector for it — add its entry to tests/site/site.spec.ts`
            );
        }

        const styles = declaredStyleIds(path);
        if (styles.length === 0) {
            throw new Error(
                `the landing page lists "${path}" but its app declares no styles in apps/${path}/src/styles/index.ts or apps/${path}/src/style.ts`
            );
        }

        return { path, card, canvas, styles };
    });
}

test.describe('builder coverage', () => {
    test('every landing card has a canvas entry and every canvas entry a landing card', () => {
        const cardPaths = landingCards().map((landing) => landing.path);
        const tablePaths = CANVAS_SELECTOR.keys().toArray();

        const withoutEntry = cardPaths.filter((path) => !CANVAS_SELECTOR.has(path));
        expect(
            withoutEntry,
            `landing cards with no CANVAS_SELECTOR entry: ${withoutEntry.join(', ')}`
        ).toEqual([]);

        const withoutCard = tablePaths.filter((path) => !cardPaths.includes(path));
        expect(
            withoutCard,
            `CANVAS_SELECTOR entries with no landing card: ${withoutCard.join(', ')}`
        ).toEqual([]);
    });
});

test.describe('landing page', () => {
    test('links to every builder and the links resolve', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { level: 1, name: 'Model Builders' })).toBeVisible();

        for (const builder of builders()) {
            await page.getByRole('link', { name: builder.card }).click();
            await expect(page).toHaveURL(new RegExp(`/${builder.path}/$`, 'u'));
            await expect(page.locator(builder.canvas)).toBeVisible();
            await page.goBack();
            await expect(page).toHaveURL(/\/$/u);
        }
    });

    test('each builder has one way back to the landing page', async ({ page }) => {
        for (const builder of builders()) {
            await page.goto(`/${builder.path}/`);
            await expect(page.locator(builder.canvas)).toBeVisible();
            // One back arrow beside the builder's name replaced the cross-builder nav bar.
            await expect(page.getByRole('navigation', { name: 'Model builders' })).toHaveCount(0);
            const back = page.getByRole('link', { name: 'Back to all builders' });
            await expect(back).toHaveAttribute('title', 'Back to all builders');
            await back.click();
            await expect(page).toHaveURL(/\/$/u);
        }
    });

    test('the footer links to the license acknowledgements page', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('link', { name: 'License acknowledgements' }).click();
        await expect(page).toHaveURL(/\/licenses\.html$/u);
        await expect(
            page.getByRole('heading', { level: 1, name: 'License acknowledgements' })
        ).toBeVisible();
        await expect(page).toHaveTitle('License acknowledgements');
        await expect(page.getByText('SIL Open Font License, Version 1.1')).toBeVisible();
    });

    test('a builder footer carries the CC BY 4.0 statement and links to the license acknowledgements page', async ({
        page,
    }) => {
        await page.goto('/test-pyramid/');
        const footer = page.locator('footer');
        await expect(footer).toContainText('This work is licensed under');
        await expect(footer).toContainText('CC BY 4.0');
        await footer.getByRole('link', { name: 'License acknowledgements' }).click();
        await expect(page).toHaveURL(/\/licenses\.html$/u);
        await expect(
            page.getByRole('heading', { level: 1, name: 'License acknowledgements' })
        ).toBeVisible();
        await expect(page.getByText('SIL Open Font License, Version 1.1')).toBeVisible();
    });
});

test.describe('deep links on the assembled site', () => {
    test('a pyramid share link renders its model on a cold load', async ({ page }) => {
        await page.goto('/test-pyramid/');
        await expect(page.locator('#pyramid-container svg')).toBeVisible();
        // The share action syncs the model into the hash; reuse that real payload for a cold load.
        await page.locator('#btn-share').click();
        await page.locator('#btn-copy-link').click();
        await expect(page).toHaveURL(/#p=/u);
        const deepLink = page.url();

        await page.goto('/');
        await page.goto(deepLink);
        await expect(page.locator('#pyramid-container svg')).toBeVisible();
        await expect(page.locator('#pyramid-container svg text').first()).toHaveText(
            'A Better Test Pyramid'
        );
    });

    test('a style in the URL wins on a cold load in every builder', async ({ page }) => {
        for (const builder of builders()) {
            const style = builder.styles.find((id) => id !== 'classic') ?? 'classic';
            await page.goto(`/${builder.path}/#s=${style}`);
            await expect(page.locator('html')).toHaveAttribute('data-style', style);
        }
    });
});

test.describe('site-wide preferences', () => {
    test('the theme choice carries across every builder', async ({ page }) => {
        await page.goto(`/${builders()[0].path}/`);
        const themeButton = page.getByRole('button', { name: /mode$/u });
        await expect(themeButton).toBeVisible();
        const before = await page.locator('html').getAttribute('data-theme');
        await themeButton.click();
        const toggled = before === 'dark' ? 'light' : 'dark';
        await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);

        for (const builder of builders()) {
            await page.goto(`/${builder.path}/`);
            await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);
        }
    });

    test('the style choice carries across every builder', async ({ page }) => {
        // A style chosen through the menu is the viewer's preference and persists (a style in the
        // URL deliberately does not overwrite it — that is the documented precedence).
        const source = builders().find((builder) => builder.styles.some((id) => id !== 'classic'));
        if (source === undefined) {
            throw new Error(
                'no builder on the assembled landing page ships a non-default style, so the stored-style carry case cannot run'
            );
        }
        const style = source.styles.find((id) => id !== 'classic');
        if (style === undefined) {
            throw new Error(`the source builder "${source.path}" ships no non-default style`);
        }
        const index = source.styles.indexOf(style);
        await page.goto(`/${source.path}/`);
        await page.locator('#btn-style').click();
        await page.locator('#style-menu button').nth(index).click();
        await expect(page.locator('html')).toHaveAttribute('data-style', style);

        for (const builder of builders()) {
            await page.goto(`/${builder.path}/`);
            // A stored style the builder does not ship is dropped by `readStoredStyleId`, so it falls back to `classic`.
            await expect(page.locator('html')).toHaveAttribute(
                'data-style',
                builder.styles.includes(style) ? style : 'classic'
            );
        }
    });
});

test.describe('hosting contract', () => {
    test('unknown paths serve the site 404 page with a 404 status', async ({ page }) => {
        const response = await page.goto('/no-such-page');
        if (response === null) {
            throw new Error('the 404 navigation returned no response');
        }
        expect(response.status()).toBe(404);
        await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    });

    test('a builder loads its own assets and the one shared font folder (subpath-safe)', async ({
        browser,
        baseURL,
    }) => {
        // Playwright rejects destructuring defaults, so the config's baseURL is asserted instead.
        if (baseURL === undefined) {
            throw new Error('playwright.config.ts must set use.baseURL');
        }
        const siteOrigin = new URL(baseURL).origin;
        const requested: string[] = [];
        // A private context, not the suite's reused one: woff2 files are served `immutable`, so a
        // warm cache would hide exactly the font requests this test is about.
        const context = await browser.newContext({ baseURL });
        try {
            const page = await context.newPage();
            page.on('request', (request) => {
                const target = new URL(request.url());
                // Same-origin only: the footers deliberately hotlink the CC licence icons, which
                // live on mirrors.creativecommons.org (a third-party request per page view —
                // relevant to CSP and offline use, and the 3-file output contract blocks
                // self-hosting them).
                if (target.origin === siteOrigin) {
                    requested.push(target.pathname);
                }
            });

            // A style that actually uses bundled faces: the default `classic` is system-font only
            // (`fonts: []`), so it would prove nothing about where the woff2 files are served from.
            await page.goto('/test-pyramid/#s=draftsman');
            await expect(page.locator('#pyramid-container svg')).toBeVisible();
            // The node-tooling project types this suite: no DOM lib, so no `document.fonts` here.
            // Network idle means the CSS, bundle and the active style's fonts have all arrived.
            await page.waitForLoadState('networkidle');

            const assets = requested.filter((pathname) => !pathname.endsWith('/'));
            expect(assets.length).toBeGreaterThan(0);
            for (const pathname of assets) {
                // Its own files come from the builder's directory; the bundled faces come from the
                // one shared `/fonts/` folder, because the page asks for `../fonts/` — a relative
                // URL, so the layout still works at any base path.
                expect(
                    pathname.startsWith('/test-pyramid/') || pathname.startsWith('/fonts/'),
                    pathname
                ).toBe(true);
            }
            // Fetched from the shared folder, never from a per-builder copy of it.
            expect(assets.some((pathname) => pathname.startsWith('/fonts/'))).toBe(true);
        } finally {
            await context.close();
        }
    });
});
