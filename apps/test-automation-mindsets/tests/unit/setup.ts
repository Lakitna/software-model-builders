/**
The unit tier's one stub. A `node` test has no `document`, and the renderer measures text through a
canvas 2D context (`@repo/svg`'s `textWidth`), which already falls back to `length * 8` when the
context is null — so installing exactly that keeps geometry assertions exact and font-independent.
Every other element throws on purpose: a module that starts needing real DOM belongs in the GUI tier.
*/
import { installCanvasStub } from '@repo/app-test-config';

installCanvasStub();
