/**
 * REQ-07 — the shared shell frame is applied.
 *
 * The page frame, not the canvas: the canvas baseline cannot see the shell around it, so this
 * proves the shared chrome is applied. The check itself lives in `@repo/e2e-support`
 * (`describeShellFrame`), shared by every builder.
 */
import { describeShellFrame } from '@repo/e2e-support';

import { gotoApp } from './helpers';

describeShellFrame({ gotoApp });
