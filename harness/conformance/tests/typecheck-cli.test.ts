/**
`RISK-harness-conformance-12` - the workspace typechecks with one compiler pair.

Every typecheck script in the root and every workspace member, plus the scaffold template, invokes
`tsrs` and never `tsc`, and the installed `typescript` version equals the `typescriptVersion` the
installed `tsrs` targets. The manifests and template are read as source, and the compiler pins come
from the installed package metadata, so the gate never shells out to a compiler.
*/
import { describe, expect, it } from 'vitest';

import { appNames, harnessNames, nonEmpty, packageNames, read, toolNames } from '../helpers';

const TEMPLATE_MANIFEST = 'tools/builder-scaffold/template-builder/package.json.tmpl';
const TSRS_INVOCATION = /\btsrs\b/u;
const TSC_INVOCATION = /\btsc\b/u;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

function parseManifest(file: string): Record<string, unknown> {
    const parsed: unknown = JSON.parse(read(file));
    if (!isRecord(parsed)) {
        throw new Error(`${file} is not a JSON object`);
    }

    return parsed;
}

function workspaceManifests(): string[] {
    const members = [
        ...appNames().map((name) => `apps/${name}/package.json`),
        ...harnessNames().map((name) => `harness/${name}/package.json`),
        ...packageNames().map((name) => `packages/${name}/package.json`),
        ...toolNames().map((name) => `tools/${name}/package.json`),
    ];
    return ['package.json', ...nonEmpty(members, 'workspace member manifests')];
}

function typecheckScripts(manifest: Record<string, unknown>, file: string): [string, string][] {
    if (!isRecord(manifest.scripts)) {
        throw new Error(`${file} has no scripts object`);
    }

    return Object.entries(manifest.scripts).filter(
        (entry): entry is [string, string] =>
            typeof entry[1] === 'string' &&
            (entry[0] === 'typecheck' || entry[0].startsWith('typecheck:'))
    );
}

/**
A script that does not carry `tsrs` itself must be a chain of `npm run <typecheck script>` calls
whose targets do, so the composite `typecheck` script stays a pure dispatcher and every leaf
invokes the compiler.
*/
function invokesTsrs(command: string, scripts: Record<string, unknown>): boolean {
    if (TSRS_INVOCATION.test(command)) {
        return true;
    }
    const segments = command.split('&&').map((segment) => segment.trim());
    return (
        segments.length > 0 &&
        segments.every((segment) => {
            const match = /^npm run (?<name>[A-Za-z0-9:_-]+)$/u.exec(segment);
            const name =
                match === null || match.groups === undefined ? undefined : match.groups.name;
            const target = name === undefined ? undefined : scripts[name];
            return typeof target === 'string' && TSRS_INVOCATION.test(target);
        })
    );
}

describe('RISK-harness-conformance-12 the workspace typechecks with one compiler pair', () => {
    it('every typecheck script and the scaffold template invokes tsrs and never tsc', () => {
        for (const file of [...workspaceManifests(), TEMPLATE_MANIFEST]) {
            const manifest = parseManifest(file);
            const scripts = isRecord(manifest.scripts) ? manifest.scripts : {};
            const typechecks = typecheckScripts(manifest, file);

            expect(typechecks.length, `${file} declares no typecheck script`).toBeGreaterThan(0);
            for (const [name, command] of typechecks) {
                expect(command, `${file} script "${name}" invokes tsc`).not.toMatch(TSC_INVOCATION);
                expect(
                    invokesTsrs(command, scripts),
                    `${file} script "${name}" does not invoke tsrs`
                ).toBe(true);
            }
        }
    });

    it('the installed typescript version matches the typescriptVersion reported by tsrs', () => {
        const typescript = parseManifest('node_modules/typescript/package.json');
        const tsrs = parseManifest('node_modules/tsrs/package.json');
        const reported = isRecord(tsrs.tsrs) ? tsrs.tsrs.typescriptVersion : undefined;

        expect(typeof typescript.version, 'installed typescript has no version').toBe('string');
        expect(typeof reported, 'installed tsrs reports no typescriptVersion').toBe('string');
        expect(
            reported,
            `installed tsrs targets ${String(reported)}, but installed typescript is ${String(typescript.version)}`
        ).toBe(typescript.version);
    });
});
