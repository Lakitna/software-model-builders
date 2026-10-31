/**
The picker's edit cadence: one `onInput` per animation frame, one `onChange` per interaction.

A drag fires hundreds of pointer events and every one of them would repaint a sheet, so live reports
are coalesced onto the next frame. A commit must not wait for that frame — it flushes whatever is
pending first, so the app persists the colour the user is looking at rather than the one before it.
*/

export interface LiveEdit {
    /**
    Report the current value on the next animation frame (no-op when one is already queued).
    */
    schedule(): void;
    /**
    Report the current value now, cancelling the queued frame — the last thing before a commit.
    */
    flush(): void;
}

/**
`report` reads the live value when it is called, never when this factory is built.
*/
export function createLiveEdit(report: () => void): LiveEdit {
    let frame: number | undefined;

    return {
        schedule(): void {
            if (frame !== undefined) {
                return;
            }
            frame = globalThis.requestAnimationFrame(() => {
                frame = undefined;
                report();
            });
        },
        flush(): void {
            if (frame === undefined) {
                return;
            }
            globalThis.cancelAnimationFrame(frame);
            frame = undefined;
            report();
        },
    };
}
