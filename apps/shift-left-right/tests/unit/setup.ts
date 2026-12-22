/**
 * Runs before every component spec.
 *
 * The canvas stub itself lives in `@repo/app-test-config` (`installCanvasStub`), with its reason:
 * `node` has no DOM, and `@repo/svg`'s `wrapToWidth` needs a canvas whose context is null (it then
 * falls back to `length * 8`). This file has to exist per app because `setupFiles` resolves relative
 * to the app root.
 */
import { installCanvasStub } from '@repo/app-test-config';

if (typeof document === 'undefined') {
    installCanvasStub();
}
