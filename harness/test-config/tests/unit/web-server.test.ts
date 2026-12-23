/**
 * RISK-harness-test-config-06 / RISK-harness-test-config-07 / RISK-harness-test-config-08 — the
 * component GUI factory's web server builds before it serves, collects from `tests/e2e` and runs
 * tests in parallel.
 *
 * The factory returns Playwright's config as plain data, so the command is read directly: no
 * browser. The build-then-serve contract itself is `agent_memory/tests.md` ("Playwright plumbing");
 * this case keeps it from silently losing its build step.
 */
import type { PlaywrightTestConfig } from '@playwright/test';

import { describe, expect, it } from 'vitest';

import { defineComponentTestConfig } from '../../src/index';

/**
 * The one command a config's `webServer` runs, refusing anything but a single server object.
 */
function webServerCommand(config: PlaywrightTestConfig): string {
    const server = config.webServer;
    if (server === undefined || Array.isArray(server)) {
        throw new TypeError('Expected the config to declare a single webServer object');
    }

    return server.command;
}

/**
 * Where `command` starts `step`, failing with the command text when the step is absent.
 */
function stepIndex(command: string, step: string): number {
    const index = command.indexOf(step);
    expect(index, `webServer.command does not run "${step}": ${command}`).toBeGreaterThanOrEqual(0);

    return index;
}

describe('RISK-harness-test-config-06 the component web server builds before it serves', () => {
    it('defineComponentTestConfig runs build:e2e before the serve helper', () => {
        const command = webServerCommand(defineComponentTestConfig({ port: 4321 }));

        expect(stepIndex(command, 'npm run build:e2e && ')).toBeLessThan(
            stepIndex(command, 'harness/dist/serve.js')
        );
        expect(command).toContain('dist/e2e 4321');
    });
});

describe('RISK-harness-test-config-07 the component GUI factory collects from tests/e2e', () => {
    it('keeps testDir at tests/e2e', () => {
        // A drift here moves every consumer suite's spec root, and Playwright's no-tests error only
        // names it when the new directory holds no specs at all.
        expect(defineComponentTestConfig({ port: 1 }).testDir).toBe('./tests/e2e');
    });
});

describe('RISK-harness-test-config-08 the component GUI factory runs tests in parallel', () => {
    it('reports fullyParallel true', () => {
        // With `false`, tests in one spec file run serially in a single worker, so an order-coupled
        // spec passes unseen while every consumer suite stays green.
        expect(defineComponentTestConfig({ port: 1 }).fullyParallel).toBe(true);
        expect(defineComponentTestConfig({ port: 1, webServer: false }).fullyParallel).toBe(true);
    });
});
