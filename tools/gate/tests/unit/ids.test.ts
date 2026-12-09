/**
The one `RISK`/`REQ` id grammar (`tools/gate/src/ids.ts`). `verify:risks` scans citations and
`Requirements` rows with `MARKER`; `check-result` scans a Result with the same token set, so both
readers accept a namespaced and a flat id and a future shape is one edit, not two regexes that drift.

Every fixture id is built from parts, because this file is a citation surface too: a contiguous id
would be read as a citation and fail `verify:risks` (the same reason `verify-risks.test.ts` is
excluded, but here the ids under test are the point).

The source-shape case pins the literal to one declaration under `tools/gate/src`. RISK-tool-gate-18.
*/
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { extractIdentifiers } from '../../src/check-result/parse';
import { isRequirementId, isRiskId, MARKER } from '../../src/ids';

const SRC = fileURLToPath(new URL('../../src/', import.meta.url));

const RISK_NAMESPACED = ['RISK', 'app', 'test-automation-mindsets', '02'].join('-');
const RISK_FLAT = ['RISK', '58'].join('-');
const REQ_NAMESPACED = ['REQ', 'pkg', 'ui', '10'].join('-');
const REQ_FLAT = ['REQ', '04'].join('-');
const REQ_TOOL = ['REQ', 'tool', 'gate', '01'].join('-');
const RISK_TOOL = ['RISK', 'tool', 'build', '02'].join('-');
const SINGLE_DIGIT_TOOL = ['REQ', 'tool', 'gate', '1'].join('-');
const UNKNOWN_NAMESPACE = ['RISK', 'team', 'gate', '02'].join('-');

const sourceFiles = (directory: string): string[] => {
    const files: string[] = [];
    const entries = readdirSync(directory, { withFileTypes: true });
    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            files.push(...sourceFiles(entryPath));
        } else if (entry.name.endsWith('.ts')) {
            files.push(entryPath);
        }
    }
    return files;
};

describe('RISK/REQ id grammar (RISK-tool-gate-18)', () => {
    it('accepts a namespaced and a flat id in both readers', () => {
        const text = `${RISK_NAMESPACED} and ${RISK_FLAT} and ${REQ_NAMESPACED} and ${REQ_FLAT}`;
        const expected = [RISK_NAMESPACED, RISK_FLAT, REQ_NAMESPACED, REQ_FLAT];

        expect(Array.from(text.matchAll(MARKER), (match) => match[0])).toEqual(expected);
        expect([...extractIdentifiers(text)]).toEqual(expected);
    });

    it('accepts a tool-namespaced id in both readers', () => {
        const text = `${REQ_TOOL} and ${RISK_TOOL}`;
        const expected = [REQ_TOOL, RISK_TOOL];

        expect(Array.from(text.matchAll(MARKER), (match) => match[0])).toEqual(expected);
        expect([...extractIdentifiers(text)]).toEqual(expected);
    });

    it('rejects a single-digit suffix and an unknown namespace', () => {
        const text = `${SINGLE_DIGIT_TOOL} and ${UNKNOWN_NAMESPACE}`;

        expect(Array.from(text.matchAll(MARKER), (match) => match[0])).toEqual([]);
        expect([...extractIdentifiers(text)]).toEqual([]);
    });

    it('classifies each matched prefix', () => {
        expect(isRequirementId(REQ_NAMESPACED)).toBe(true);
        expect(isRiskId(RISK_NAMESPACED)).toBe(true);
        expect(isRequirementId(RISK_FLAT)).toBe(false);
        expect(isRiskId(REQ_FLAT)).toBe(false);
    });

    it('declares the marker literal once under tools/gate/src', () => {
        const declarers = sourceFiles(SRC)
            .filter((file) => readFileSync(file, 'utf8').includes('(?:REQ|RISK)'))
            .map((file) => path.basename(file));

        expect(declarers).toEqual(['ids.ts']);
    });
});
