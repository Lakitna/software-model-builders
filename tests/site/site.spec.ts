/**
 * Site-level e2e (PLAN.md Phase 4, step 4): the seams the monorepo merge created — the landing
 * page, the `/test-pyramid/` and `/shift-left-right/` subpaths, deep links, and the site-wide
 * `model-builders:*` preference keys (D8). Each builder's own suite remains the contract for its
 * behaviour; nothing here re-derives it.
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
] as const;

test.describe('landing page', () => {
    test('links to both builders and the links resolve', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('heading', { level: 1, name: 'Model Builders' })).toBeVisible();

        for (const builder of BUILDERS) {
            await page.getByRole('link', { name: builder.card }).click();
            await expect(page).toHaveURL(new RegExp(`/${builder.path}/$`));
            await expect(page.locator(builder.canvas)).toBeVisible();
            await page.goBack();
            await expect(page).toHaveURL(/\/$/);
        }
    });

    test('each builder links back to the landing page and its sibling', async ({ page }) => {
        for (const builder of BUILDERS) {
            await page.goto(`/${builder.path}/`);
            await expect(page.locator(builder.canvas)).toBeVisible();
            await expect(page.getByRole('navigation', { name: 'Model builders' })).toBeVisible();
            await page.getByRole('link', { name: 'All builders' }).click();
            await expect(page).toHaveURL(/\/$/);

            await page.goto(`/${builder.path}/`);
            const sibling = builder.path === 'test-pyramid' ? 'shift-left-right' : 'test-pyramid';
            await page.getByRole('link', { name: /^Switch to / }).click();
            await expect(page).toHaveURL(new RegExp(`/${sibling}/$`));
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
        await expect(page).toHaveURL(/#p=/);
        const deepLink = page.url();

        await page.goto('/');
        await page.goto(deepLink);
        await expect(page.locator('#pyramid-container svg')).toBeVisible();
        await expect(page.locator('#pyramid-container svg text').first()).toHaveText(
            'A Better Test Pyramid'
        );
    });

    test('a style in the URL wins on a cold load in either builder', async ({ page }) => {
        await page.goto('/test-pyramid/#s=toon');
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');

        await page.goto('/shift-left-right/#s=toon');
        await expect(page.locator('html')).toHaveAttribute('data-style', 'toon');
    });
});

test.describe('site-wide preferences (D8)', () => {
    test('the theme choice carries across both builders', async ({ page }) => {
        await page.goto('/test-pyramid/');
        const themeButton = page.getByRole('button', { name: /mode$/ });
        await expect(themeButton).toBeVisible();
        const before = await page.locator('html').getAttribute('data-theme');
        await themeButton.click();
        const toggled = before === 'dark' ? 'light' : 'dark';
        await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);

        await page.goto('/shift-left-right/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', toggled);
    });

    test('the style choice carries across both builders', async ({ page }) => {
        // A style chosen through the menu is the viewer's preference and persists (a style in the
        // URL deliberately does not overwrite it — that is the documented precedence).
        await page.goto('/test-pyramid/');
        await page.locator('#btn-style').click();
        await page.locator('#style-menu button', { hasText: /unicorn/i }).click();
        await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');

        await page.goto('/shift-left-right/');
        await expect(page.locator('html')).toHaveAttribute('data-style', 'unicorn');
    });
});

test.describe('hosting contract', () => {
    test('unknown paths serve the site 404 page with a 404 status', async ({ page }) => {
        const response = await page.goto('/no-such-page');
        expect(response?.status()).toBe(404);
        await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    });

    test('a builder loads every asset from its own directory (subpath-safe)', async ({
        page,
        baseURL,
    }) => {
        // Playwright rejects destructuring defaults, so the config's baseURL is asserted instead.
        if (baseURL === undefined) throw new Error('playwright.config.ts must set use.baseURL');
        const siteOrigin = new URL(baseURL).origin;
        const requested: string[] = [];
        page.on('request', (request) => {
            const target = new URL(request.url());
            // Same-origin only: the footers deliberately hotlink the CC licence icons, which live
            // on mirrors.creativecommons.org (a third-party request per page view — relevant to
            // CSP and offline use, and the 3-file output contract blocks self-hosting them).
            if (target.origin === siteOrigin) requested.push(target.pathname);
        });

        await page.goto('/test-pyramid/');
        await expect(page.locator('#pyramid-container svg')).toBeVisible();
        // The node-tooling project types this suite: no DOM lib, so no `document.fonts` here.
        // Network idle means the CSS, bundle and the active style's font files have all been asked for.
        await page.waitForLoadState('networkidle');

        const assets = requested.filter((pathname) => !pathname.endsWith('/'));
        expect(assets.length).toBeGreaterThan(0);
        for (const pathname of assets) {
            expect(pathname.startsWith('/test-pyramid/'), pathname).toBe(true);
        }
    });
});
