/**
Every builder registers the shared suites, or a change to `@repo/e2e-support` reaches two thirds of
the apps. The style matrix is the same seven looks everywhere (the style-menu gate proves the
registry), so the suites that prove a look must be wired everywhere too.

`describeShellFrame` is the only genuinely shared behaviour suite; a builder that drops it loses the
frame check silently. `describeStyleBaselines` is conditional: the template ships no visual spec, so
a freshly scaffolded builder simply has nothing to register yet — but if it has one, it must use the
shared loop rather than a hand-typed style list, and the ids every registration in that file feeds
that loop must be the app's whole registry. Otherwise a builder could screenshot one look, keep
`baselines.test.ts` green on the PNGs the full registry left on disk, and still claim the matrix
proves every look.
*/
import { describe, expect, it } from 'vitest';

import { appNames, listFiles, nonEmpty, read } from '../../harness/conformance/helpers';
import { declaredStyleIds, isShellFrameRegistered, visualStyleIds } from './helpers';

const STYLE_REGISTRATION = 'describeStyleBaselines(';

/**
Every spec file of one app, root-relative.
*/
function specFiles(app: string): string[] {
    return listFiles(`apps/${app}/tests/e2e`).filter((file) => file.endsWith('.spec.ts'));
}

describe('every builder registers the shared suites', () => {
    it.each(nonEmpty(appNames(), 'apps'))('%s registers the shared shell frame', (app) => {
        const registering = specFiles(app).filter((file) => isShellFrameRegistered(read(file)));

        expect(registering, `${app} does not call describeShellFrame`).not.toEqual([]);
    });

    it.each(nonEmpty(appNames(), 'apps'))(
        '%s feeds its visual spec from the shared style loop',
        (app) => {
            const visual = specFiles(app).filter((file) => file.endsWith('/visual.spec.ts'));
            if (visual.length === 0) {
                // The template ships no visual spec: nothing to register, and nothing to check.
                return;
            }

            const registering = visual.filter((file) => read(file).includes(STYLE_REGISTRATION));

            expect(registering, `${app} visual spec does not call describeStyleBaselines`).toEqual(
                visual
            );
        }
    );

    it('rejects a spec whose only shell registration is commented out', () => {
        const file = 'apps/test-pyramid/tests/e2e/shell.spec.ts';
        const source = read(file);

        expect(isShellFrameRegistered(source), `${file} does not register the shell frame`).toBe(
            true
        );

        const commented = source.replace(/^describeShellFrame\(/mu, '// describeShellFrame(');

        expect(commented, `cannot find the describeShellFrame call in ${file}`).not.toBe(source);
        expect(
            isShellFrameRegistered(commented),
            `${file} still registers with the call commented`
        ).toBe(false);
    });

    it.each(nonEmpty(appNames(), 'apps'))('%s proves every style its own registry ships', (app) => {
        const shipped = declaredStyleIds(app);
        const visual = specFiles(app).filter((file) => file.endsWith('/visual.spec.ts'));

        if (visual.length > 0) {
            // An empty registry compared with an empty registration is a vacuous pass: a builder
            // with a visual spec must ship looks for it to prove.
            expect(
                shipped,
                `${app}: ships ${visual.join(', ')} but declares no styles, so the matrix proves nothing`
            ).not.toEqual([]);
        }

        for (const file of visual) {
            const registrations = visualStyleIds(app, file);

            expect(
                registrations,
                `${app}: cannot read the styles argument of every describeStyleBaselines call in ${file} — pass \`STYLES\` or a literal list of \`{ id }\` entries`
            ).toBeDefined();

            const reads = registrations ?? [];

            for (const ids of reads) {
                const missing = shipped.filter((id) => !ids.includes(id));

                expect(
                    missing,
                    `${app}: a describeStyleBaselines call in ${file} registers ${ids.join(', ') || 'no styles'}, so no baseline proves ${missing.join(', ')}`
                ).toEqual([]);

                const unknown = ids.filter((id) => !shipped.includes(id));

                expect(
                    unknown,
                    `${app}: a describeStyleBaselines call in ${file} registers ${unknown.join(', ')}, which ${app} does not ship`
                ).toEqual([]);
            }
        }
    });
});
