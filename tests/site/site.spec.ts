/**
 * Site-level e2e: the seams the monorepo merge created — the landing page, the builders' subpaths,
 * deep links, and the site-wide `model-builders:*` preference keys. Each builder's own suite remains
 * the contract for its behaviour; nothing here re-derives it.
 *
 * Deliberately no `page.evaluate` with browser globals: preferences are exercised through the UI
 * and the URL, the way a visitor does it.
 */
import { expect, test } from '@playwright/test';

const BUILDERS = [
    {
        path: 'test-pyramid',
        card: 'Open the pyramid builder',
        canvas: '#pyramid-container svg',
    },
    {
        path: 'shift-left-right',
        card: 'Open the graph builder',
        canvas: '#graph-container svg',
    },
    {
        path: 'test-automation-mindsets',
        card: 'Open the mindsets builder',
        canvas: '#test-automation-mindsets-container svg',
    },
] as const;

test.describe('landing page', () => {
    test('links to every builder and the links resolve', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { level: 1, name: 'Model Builders' })).toBeVisible();

        for (const builder of BUILDERS) {
            await page.getByRole('link', { name: builder.card }).click();
            await expect(page).toHaveURL(new RegExp(`/${builder.path}/$`, 'u'));
            await expect(page.locator(builder.canvas)).toBeVisible();
            await page.goBack();
            await expect(page).toHaveURL(/\/$/u);
        }
    });

    test('each builder has one way back to the landing page', async ({ page }) => {
        for (const builder of BUILDERS) {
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
        for (const builder of BUILDERS) {
            await page.goto(`/${builder.path}/#s=toon`);
            await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
        }
    });
});

test.describe('site-wide preferences', () => {
    test('the theme choice carries across every builder', async ({ page }) => {
        await page.goto(`/${BUILDERS[0].path}/`);
        const themeButton = page.getByRole('button', { name: /mode$/u });
        await expect(themeButton).toBeVisible();
        const before = await page.locator('html').getAttribute('data-theme');
        await themeButton.click();
        const toggled = before === 'dark' ? 'light' : 'dark';
        await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);

        for (const builder of BUILDERS) {
            await page.goto(`/${builder.path}/`);
            await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);
        }
    });

    test('the style choice carries across every builder', async ({ page }) => {
        // A style chosen through the menu is the viewer's preference and persists (a style in the
        // URL deliberately does not overwrite it — that is the documented precedence).
        await page.goto(`/${BUILDERS[0].path}/`);
        await page.locator('#btn-style').click();
        await page.locator('#style-menu button', { hasText: /unicorn/iu }).click();
        await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');

        for (const builder of BUILDERS) {
            await page.goto(`/${builder.path}/`);
            await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
        }
    });
});

test.describe('hosting contract', () => {
    test('unknown paths serve the site 404 page with a 404 status', async ({ page }) => {
        const response = await page.goto('/no-such-page');
        expect(response?.status()).toBe(404);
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
