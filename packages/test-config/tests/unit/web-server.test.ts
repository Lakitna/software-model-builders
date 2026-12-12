/**
 * RISK-pkg-testcfg-03 — the GUI factory's web server builds before it serves.
 *
 * Both factories return Playwright's config as plain data, so the command is read directly: no
 * browser, and no app config import (`no-package-to-app` in `.dependency-cruiser.mjs` is why a
 * package test reads an app's config as text elsewhere). The build-then-serve contract itself is
 * `agent_memory/tests.md` ("Playwright plumbing"); this case is what keeps it from silently losing
 * its build step, which only a missing or stale `dist/` can hide.
 */
import type { PlaywrightTestConfig } from '@playwright/test';

import { describe, expect, it } from 'vitest';

import { defineBrowserTestConfig, defineComponentTestConfig } from '../../src/index';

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

describe('RISK-pkg-testcfg-03 the web server builds before it serves', () => {
    it('defineBrowserTestConfig runs the app build before the serve helper', () => {
        const command = webServerCommand(defineBrowserTestConfig({ port: 4321 }));

        // The ` && ` is the boundary: `npm run build` is a prefix of `npm run build:e2e`, so a
        // plain substring would accept the component factory's command in the app slot.
        expect(stepIndex(command, 'npm run build && ')).toBeLessThan(
            stepIndex(command, 'tools/build/dist/serve.js')
        );
        // The tail pins the literal port this factory interpolated here. It does not prove the
        // `port` option is read: a hardcoded `4321`, or `port || 4321` with a truthy port, would
        // still pass (only a falsy `port` would expose the fallback). `toContain` tolerates a serve
        // flag or other suffix after the port.
        expect(command).toContain('dist/web 4321');
    });

    it('defineComponentTestConfig runs build:e2e before the serve helper', () => {
        const command = webServerCommand(defineComponentTestConfig({ port: 4321 }));

        expect(stepIndex(command, 'npm run build:e2e && ')).toBeLessThan(
            stepIndex(command, 'tools/build/dist/serve.js')
        );
        expect(command).toContain('dist/e2e 4321');
    });
});

describe('RISK-pkg-testcfg-16 both GUI factories collect from tests/e2e', () => {
    it('keeps testDir at tests/e2e', () => {
        // A drift here moves every consumer suite's spec root, and Playwright's no-tests error only
        // names it when the new directory holds no specs at all.
        expect(defineBrowserTestConfig({ port: 1 }).testDir).toBe('./tests/e2e');
        expect(defineComponentTestConfig({ port: 1 }).testDir).toBe('./tests/e2e');
    });
});
