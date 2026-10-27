/**
 * Small pure helpers shared by the editor's modules.
 */

/**
The item at `index`, or undefined when the index is out of range.

Selection and hit-test data come from the DOM (dataset strings, pointer positions), so indexes are
untrusted; every lookup in the editor goes through this instead of a bare `list[i]`.
*/
export function itemAt<T>(list: readonly T[], index: number): T | undefined {
    return list[index];
}

/**
Selection is stored as a curve INDEX, but list mutations (remove, reorder) shift indices. These two
pure helpers are the only place that arithmetic lives, so every mutation site stays a one-liner and
the fixup rules cannot drift apart.
 */

/**
The index `sel` takes after the item at `removed` leaves the list (undefined when it was removed).
*/
export function afterRemove(sel: number | undefined, removed: number): number | undefined {
    if (sel === undefined || sel === removed) {
        return undefined;
    }
    return sel > removed ? sel - 1 : sel;
}

/**
The index `sel` takes after the item at `from` is re-inserted at `to` (splice semantics).
*/
export function afterMove(sel: number | undefined, from: number, to: number): number | undefined {
    if (sel === undefined) {
        return undefined;
    }
    if (sel === from) {
        return to;
    }
    if (from < to && sel > from && sel <= to) {
        return sel - 1;
    }
    return from > to && sel >= to && sel < from ? sel + 1 : sel;
}
