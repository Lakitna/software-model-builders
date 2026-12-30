/**
 * RISK-113 — every bundled font family appears on the license page.
 *
 * `site/licenses.html` is the site's slim acknowledgements page: it names the three licence
 * regimes, links the OFL, and carries one short copyright notice per bundled family. A family
 * added to the font pipeline but missing from the page ships its woff2 files without the OFL
 * attribution, and no browser test would notice.
 */
import { describe, expect, it } from 'vitest';

import { nonEmpty, read } from '../../../harness/conformance/helpers';

const LICENSE_PAGE = read('site/licenses.html');
const FONT_FACES = read('packages/fonts/src/fonts.generated.ts');
const BUILD_FONT = read('packages/fonts/scripts/build-font.ts');

/** Every unique `family: '<name>'` literal in `FONT_FACES`, in first-seen order. */
function bundledFamilies(): string[] {
    const families = new Set<string>();
    for (const match of FONT_FACES.matchAll(/family:\s*'(?<family>[^']+)'/gu)) {
        const { groups } = match;
        const family = groups === undefined ? undefined : groups.family;
        if (family !== undefined) {
            families.add(family);
        }
    }
    return nonEmpty([...families], 'bundled font families');
}

/** Each bundled family with the short copyright line the slim license page carries. */
function bundledNotices(): { family: string; notice: string }[] {
    const packageByFamily = new Map<string, string>();
    for (const match of BUILD_FONT.matchAll(
        /\{ pkg: '(?<pkg>[^']+)', family: '(?<family>[^']+)'/gu,
    )) {
        const { groups } = match;
        if (groups === undefined) {
            continue;
        }
        const { pkg, family } = groups;
        if (pkg !== undefined && family !== undefined) {
            packageByFamily.set(family, pkg);
        }
    }
    return nonEmpty(bundledFamilies(), 'bundled font families').map(
        (family) => {
            const pkg = packageByFamily.get(family);
            if (pkg === undefined) {
                throw new Error(
                    `no MANIFEST package for bundled family ${family}`,
                );
            }
            const [firstLine] = read(
                `packages/fonts/node_modules/@fontsource/${pkg}/LICENSE`,
            ).split(/\r?\n/u);
            const [notice] = (firstLine ?? '').split(/\s+\S+\.ttf:/u);
            return { family, notice: notice ?? '' };
        },
    );
}

describe('RISK-113 a bundled font family is missing from the license page', () => {
    it('names every bundled font family and its copyright notice', () => {
        for (const { family, notice } of bundledNotices()) {
            expect(
                LICENSE_PAGE,
                `${family} is missing from site/licenses.html`,
            ).toContain(family);
            expect(
                LICENSE_PAGE,
                `${family}'s copyright notice is missing from site/licenses.html`,
            ).toContain(notice);
        }
    });

    it('links the OFL licence', () => {
        expect(LICENSE_PAGE).toContain('openfontlicense.org');
    });

    it('carries the back link and the landing footer link', () => {
        expect(LICENSE_PAGE).toContain('href="./"');
        expect(LICENSE_PAGE).toContain('← Back');
        expect(read('site/index.html')).toContain(
            'href="./licenses.html">License acknowledgements</a>',
        );
    });
});
