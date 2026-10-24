/**
 * The debounced URL write both builder shells use: live drags schedule a write that a later change
 * replaces, while copy-link flushes immediately so the URL it reads back is current.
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
}): UrlSync {
    // `options.write` is called through the object: detaching it would trip `unbound-method`.
    const delayMs = options.delayMs ?? DEFAULT_DELAY_MS;
    // ReturnType, not `number`: the browser projects type the global as `number`, node-typed code
    // sees `NodeJS.Timeout`; both must compile against the same source.
    let timer: ReturnType<typeof globalThis.setTimeout> | undefined;

    const cancel = (): void => {
        if (timer === undefined) return;
        globalThis.clearTimeout(timer);
        timer = undefined;
    };

    return {
        schedule(): void {
            cancel();
            timer = globalThis.setTimeout(() => {
                timer = undefined;
                void options.write();
            }, delayMs);
        },
        async flush(): Promise<void> {
            cancel();
            await options.write();
        },
    };
}
