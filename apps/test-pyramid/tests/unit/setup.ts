/**
 * Runs before every component spec.
 *
 * The canvas stub itself lives in `@repo/test-config` (`installCanvasStub`), with its reason: `node`
 * has no DOM, and `@repo/svg`'s text measurement needs a canvas whose context is null. This file has
 * to exist per app because `setupFiles` resolves relative to the app root.
 */
import { installCanvasStub } from '@repo/test-config';

if (typeof document === 'undefined') {
    installCanvasStub();
}
