/**
 * Reading a named capture group out of the first regex match
 *
 * Export fixtures and canvas-column tests parse text they did not produce, and every caller used to
 * repeat the same "no match, no groups, no group" dance around `exec`. One helper keeps the answer
 * (`string | undefined`) identical across suites.
 */

/**
 * The named capture group `name` of the first match of `pattern` in `text`, or `undefined` when
 * the pattern does not match or carries no such group.
 */
export function groupOf(text: string, pattern: RegExp, name: string): string | undefined {
    const match = pattern.exec(text);
    if (match === null) {
        return undefined;
    }
    const { groups } = match;
    return groups === undefined ? undefined : groups[name];
}
