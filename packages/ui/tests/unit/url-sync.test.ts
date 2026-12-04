/**
 * Contract tests for the shared debounced URL writer.
 *
 * The rule it encodes is "a later change replaces a pending write, never queues behind it", which is
 * what keeps a drag from spraying history-sized URL writes and what makes a copy-link flush read a
 * current URL. Both apps used to rely on the GUI suite for this, which could only observe that *a*
 * hash appeared eventually.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createUrlSync } from '../../src/index';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('RISK-pkg-ui-23 createUrlSync', () => {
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
        const writeHeld = Promise.withResolvers<undefined>();
        let isFlushResolved = false;
        const sync = createUrlSync({
            write: async () => {
                order.push('write start');
                await writeHeld.promise;
                order.push('write end');
            },
            delayMs: 10,
        });

        // Copy-link reads the URL back straight after awaiting the flush, so the write must have
        // completed by then — not merely started. Hold the write open past a microtask turn: a flush
        // that does not await it settles here, before `write end`.
        const flush = (async () => {
            await sync.flush();
            isFlushResolved = true;
            order.push('flush resolved');
        })();

        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
        expect(isFlushResolved).toBe(false);
        expect(order).toEqual(['write start']);

        writeHeld.resolve(undefined);
        await flush;

        expect(order).toEqual(['write start', 'write end', 'flush resolved']);
    });
});

/**
The GUI suite needs the fact, not a window: "the hash changed" cannot distinguish a write that is
still coming from one that never happened. `isPending` is that fact, reported as transitions.
*/
describe('RISK-pkg-ui-05 createUrlSync pending signal', () => {
    it('reports pending when a write is scheduled, and current once it lands', async () => {
        const write = vi.fn<() => void>();
        const states: boolean[] = [];
        const sync = createUrlSync({
            write,
            delayMs: 250,
            onPendingChange: (isPending) => {
                states.push(isPending);
            },
        });

        sync.schedule();
        expect(states).toEqual([true]);

        await vi.advanceTimersByTimeAsync(250);
        expect(states).toEqual([true, false]);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('reports one transition however many changes land inside the debounce', async () => {
        const write = vi.fn<() => void>();
        const states: boolean[] = [];
        const sync = createUrlSync({
            write,
            delayMs: 100,
            onPendingChange: (isPending) => {
                states.push(isPending);
            },
        });

        // A drag: each change reschedules, and none of them is a second transition.
        sync.schedule();
        await vi.advanceTimersByTimeAsync(50);
        sync.schedule();
        await vi.advanceTimersByTimeAsync(50);
        sync.schedule();
        expect(states).toEqual([true]);

        await vi.advanceTimersByTimeAsync(100);
        expect(states).toEqual([true, false]);
        expect(write).toHaveBeenCalledTimes(1);
    });

    it('stays pending when a newer write is scheduled while one is in flight', async () => {
        const finishes: (() => void)[] = [];
        const states: boolean[] = [];
        const sync = createUrlSync({
            write: async () =>
                new Promise<void>((resolve) => {
                    finishes.push(resolve);
                }),
            delayMs: 10,
            onPendingChange: (isPending) => {
                states.push(isPending);
            },
        });

        sync.schedule();
        await vi.advanceTimersByTimeAsync(10);
        // The write is running and unresolved; the next change arrives behind it.
        sync.schedule();
        finishes.shift()?.();
        await vi.advanceTimersByTimeAsync(0);

        // The URL still holds the previous model, so the newer write is not "done".
        expect(states).toEqual([true]);

        await vi.advanceTimersByTimeAsync(10);
        finishes.shift()?.();
        await vi.advanceTimersByTimeAsync(0);
        expect(states).toEqual([true, false]);
    });

    it('reports the flush as pending until its write resolves', async () => {
        const states: boolean[] = [];
        const sync = createUrlSync({
            write: async () => {
                await Promise.resolve();
            },
            delayMs: 250,
            onPendingChange: (isPending) => {
                states.push(isPending);
            },
        });

        await sync.flush();
        expect(states).toEqual([true, false]);
    });
});
