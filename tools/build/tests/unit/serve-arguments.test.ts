/**
 * RISK-tool-build-03 — the `serve` CLI reads its arguments as the wrong root or port.
 *
 * A gate run always passes both arguments (`dist/web <port>`) or neither (the site's `dist` on
 * 8080), so the lone-number branch is the one a browser suite never reaches; this tier is its proof.
 */
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { parseServeArguments } from '../../src/serve';

describe('RISK-tool-build-03 serve CLI arguments', () => {
    it('reads a lone numeric argument as the port, not a directory', () => {
        expect(parseServeArguments(['8080'])).toEqual({ root: path.resolve('dist'), port: 8080 });
    });

    it('reads the first of two arguments as the root and the last as the port', () => {
        expect(parseServeArguments(['dist/web', '9000'])).toEqual({
            root: path.resolve('dist/web'),
            port: 9000,
        });
    });

    it('defaults to dist on 8080', () => {
        expect(parseServeArguments([])).toEqual({ root: path.resolve('dist'), port: 8080 });
    });
});
