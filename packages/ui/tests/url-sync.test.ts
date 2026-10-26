/**
 * Contract tests for the shared debounced URL writer.
 *
 * The rule it encodes is "a later change replaces a pending write, never queues behind it", which is
 * what keeps a drag from spraying history-sized URL writes and what makes a copy-link flush read a
 * current URL. Both apps used to rely on the GUI suite for this, which could only observe that *a*
 * hash appeared eventually.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createUrlSync } from '../src/index';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('createUrlSync', () => {
    it('writes once, after the delay', async () => {
        const write = vi.fn<() => void>();
        const sync = createUrlSync({ write, delayMs: 250 });

        sync.schedule();
        await vi.advanceTimersByTimeAsync(249);
        expect(write).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('defaults to a quarter second', async () => {
        const write = vi.fn<() => void>();
        const sync = createUrlSync({ write });

        sync.schedule();
        await vi.advanceTimersByTimeAsync(249);
        expect(write).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('replaces a pending write instead of queueing one per change', async () => {
        const write = vi.fn<() => void>();
        const sync = createUrlSync({ write, delayMs: 100 });

        // A drag fires this dozens of times; only the last one may reach the URL.
        sync.schedule();
        await vi.advanceTimersByTimeAsync(50);
        sync.schedule();
        await vi.advanceTimersByTimeAsync(50);
        sync.schedule();
        await vi.advanceTimersByTimeAsync(99);
        expect(write).not.toHaveBeenCalled();

        await vi.advanceTimersByTimeAsync(1);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('writes immediately on flush and cancels the pending write', async () => {
        const write = vi.fn<() => void>();
        const sync = createUrlSync({ write, delayMs: 250 });

        sync.schedule();
        await sync.flush();
        expect(write).toHaveBeenCalledTimes(1);

        // The scheduled write was replaced, not deferred behind the flush.
        await vi.advanceTimersByTimeAsync(250);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('resolves the flush only once an async write has finished', async () => {
        const order: string[] = [];
        const sync = createUrlSync({
            write: async () => {
                order.push('write start');
                await Promise.resolve();
                order.push('write end');
            },
            delayMs: 10,
        });

        // Copy-link reads the URL back straight after awaiting the flush, so the write must have
        // completed by then — not merely started.
        await sync.flush();
        order.push('flush resolved');

        expect(order).toEqual(['write start', 'write end', 'flush resolved']);
    });
});
