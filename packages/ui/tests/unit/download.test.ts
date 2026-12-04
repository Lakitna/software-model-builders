/**
 * Pins the one measured number behind `triggerDownload`: the object URL stays alive for 60 seconds
 * after the anchor click.
 *
 * The app export specs read the blob immediately through `downloadTriggered`, so they pass before
 * any revoke and cannot observe the delay. Fake timers are the only tier that can prove a
 * 60-second timer without waiting for it; the anchor/blob transport itself is browser-proven, so
 * `document` is stubbed to the minimum the function touches.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { triggerDownload } from '../../src/index';

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('RISK-pkg-ui-17 triggerDownload', () => {
    it('keeps the object URL alive for a full 60 seconds after the click', () => {
        vi.useFakeTimers();
        const anchor = { href: '', download: '', click: vi.fn(), remove: vi.fn() };
        const append = vi.fn();
        vi.stubGlobal('document', { createElement: () => anchor, body: { append } });
        const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL');

        triggerDownload('blob:test', 'x.png');

        expect(anchor.download).toBe('x.png');
        expect(anchor.click).toHaveBeenCalledOnce();
        expect(append).toHaveBeenCalledWith(anchor);
        expect(revokeObjectURL).not.toHaveBeenCalled();

        // One millisecond short of the measured delay must not revoke: a caller reading the blob
        // after 59.999 s still finds it live.
        vi.advanceTimersByTime(59_999);
        expect(revokeObjectURL).not.toHaveBeenCalled();

        vi.advanceTimersByTime(1);
        expect(revokeObjectURL).toHaveBeenCalledOnce();
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
    });
});
