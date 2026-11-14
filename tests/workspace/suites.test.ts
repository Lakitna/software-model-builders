/**
Every builder registers the shared suites, or a change to `@repo/e2e-support` reaches two thirds of
the apps. The style matrix is the same seven looks everywhere (the style-menu gate proves the
registry), so the suites that prove a look must be wired everywhere too.

`describeShellFrame` is the only genuinely shared behaviour suite; a builder that drops it loses the
frame check silently. `describeStyleBaselines` is conditional: the template ships no visual spec, so
a freshly scaffolded builder simply has nothing to register yet — but if it has one, it must use the
shared loop rather than a hand-typed style list.
*/
import { describe, expect, it } from 'vitest';

import { appNames, listFiles, read } from './helpers';

const SHELL_REGISTRATION = 'describeShellFrame(';
const STYLE_REGISTRATION = 'describeStyleBaselines(';

/**
Every spec file of one app, root-relative.
*/
function specFiles(app: string): string[] {
    return listFiles(`apps/${app}/tests/e2e`).filter((file) => file.endsWith('.spec.ts'));
}

describe('every builder registers the shared suites', () => {
    it.each(appNames())('%s registers the shared shell frame', (app) => {
        const registering = specFiles(app).filter((file) =>
            read(file).includes(SHELL_REGISTRATION)
        );

        expect(registering, `${app} does not call describeShellFrame`).not.toEqual([]);
    });

    it.each(appNames())('%s feeds its visual spec from the shared style loop', (app) => {
        const visual = specFiles(app).filter((file) => file.endsWith('/visual.spec.ts'));
        if (visual.length === 0) {
            // The template ships no visual spec: nothing to register, and nothing to check.
            return;
        }

        const registering = visual.filter((file) => read(file).includes(STYLE_REGISTRATION));

        expect(registering, `${app} visual spec does not call describeStyleBaselines`).toEqual(
            visual
        );
    });
});
