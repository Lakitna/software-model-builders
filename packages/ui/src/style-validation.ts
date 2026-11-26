/**
The `?validate-styles` developer affordance, once for every builder.

Every style carries contrast promises — 3:1 for fills against the canvas ground, 7:1 for the
`contrast` style's text — and the audit that checks them lives in `@repo/styles`. What used to live
in each app's entry file was the *trigger*: read the query string, run the audit, print the result.
Both apps did that twice, with two different message formats, so a check that is supposed to be one
answer gave two. This is that trigger.

Boundaries: no style data and no audit of its own — the caller passes its own `validateAllStyles`
(bound by `requireStyleValidator(vocabulary, STYLES)` in the app's `styles/index.ts`). Console-only
on purpose: it is a developer affordance, not a UI feature (see the deliberate-exceptions list in
`agent_memory/model-builders.md`).
*/
import type { StyleIssue } from '@repo/styles';

/**
Run the app's contrast audit when the URL asks for it (`?validate-styles`), and print a pass line or
the issues. A no-op otherwise, so it is safe to call unconditionally at boot.
*/
export function runStyleValidationOnRequest(validateAllStyles: () => readonly StyleIssue[]): void {
    if (!globalThis.location.search.includes('validate-styles')) {
        return;
    }
    const issues = validateAllStyles();
    if (issues.length === 0) {
        // eslint-disable-next-line no-console -- a developer affordance: the console IS the output
        console.log('style validation: all styles pass');
        return;
    }
    // eslint-disable-next-line no-console -- a developer affordance: the console IS the output
    console.warn('style validation:', issues);
}
