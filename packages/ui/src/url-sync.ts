/**
 * The debounced URL write both builder shells use: live drags schedule a write that a later change
 * replaces, while copy-link flushes immediately so the URL it reads back is current.
 *
 * It also answers "is the URL current?", which no amount of waiting on `location.hash` can: the
 * debounce *and* the write are async (a DEFLATE of the whole model), so a hash that has not moved
 * yet is equally consistent with "the write is still coming" and "the write never happened".
 * `onPendingChange` reports the transition, and the shell mirrors it onto `<html data-url-state>`
 * so the GUI suite can await the fact instead of a timing window.
 *
 * The timer lives inside the factory on purpose — a module-level `let` reassigned from a function
 * trips `unicorn/no-top-level-assignment-in-function`, which is why both apps wrapped the same
 * closure by hand before this existed.
 */

export interface UrlSync {
    /**
    Write after the delay; a pending write is replaced, not queued.
    */
    schedule(): void;
    /**
    Write now, cancelling any scheduled write, and resolve once the URL is current.
    */
    flush(): Promise<void>;
}

const DEFAULT_DELAY_MS = 250;

export function createUrlSync(options: {
    write(): Promise<void> | void;
    delayMs?: number;
    /**
    Called with `true` when the URL stops being current — a write was scheduled or has started —
    and with `false` once every write scheduled so far has finished. Only transitions are reported:
    a second `schedule()` while one is already pending reports nothing.
    */
    onPendingChange?(isPending: boolean): void;
}): UrlSync {
    // `options.write` is called through the object: detaching it would trip `unbound-method`.
    const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
    // ReturnType, not `number`: the browser projects type the global as `number`, node-typed code
    // sees `NodeJS.Timeout`; both must compile against the same source.
    let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
    let isScheduled = false;
    // Counted, not a boolean: a write already running when the next one is scheduled must not
    // report `current` when it finishes, because the newer write has not landed yet.
    let inFlight = 0;
    let isPending = false;

    const update = (): void => {
        // A scheduled write counts as pending before it starts, and an in-flight one keeps the URL
        // stale until it resolves — so `current` only when both are done.
        const shouldReportPending = isScheduled || inFlight > 0;
        if (shouldReportPending === isPending) {
            return;
        }
        isPending = shouldReportPending;
        if (options.onPendingChange !== undefined) {
            options.onPendingChange(shouldReportPending);
        }
    };

    // Clears the timer only. The caller decides what that means for the reported state: `schedule`
    // immediately schedules again (still pending), `flush` immediately writes (still pending).
    const cancel = (): void => {
        if (timer === undefined) {
            return;
        }
        globalThis.clearTimeout(timer);
        timer = undefined;
        isScheduled = false;
    };

    const runWrite = async (): Promise<void> => {
        inFlight += 1;
        update();
        try {
            await options.write();
        } finally {
            inFlight -= 1;
            update();
        }
    };

    return {
        schedule(): void {
            cancel();
            isScheduled = true;
            update();
            timer = globalThis.setTimeout(() => {
                timer = undefined;
                isScheduled = false;
                void runWrite();
            }, delayMs);
        },
        async flush(): Promise<void> {
            cancel();
            await runWrite();
        },
    };
}
