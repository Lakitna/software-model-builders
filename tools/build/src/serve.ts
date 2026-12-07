/**
Zero-dependency static file server for the built site — and, with a directory argument, for a
single app's `dist/web` (that is how the e2e suites run).

Usage: `pnpm serve [rootDir] [port]` — the root resolves against the cwd, so an app's `dist/web`
and the site's `dist` both work. Defaults: `dist/` on 8080. A lone numeric argument is read as the
port. Directory URLs (`/`, `/test-pyramid/`) serve their `index.html`.
*/
import { readFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createServer } from 'node:http';
import path from 'node:path';

export interface ServeArguments {
    readonly root: string;
    readonly port: number;
}

const isPort = (value: string | undefined): value is string =>
    typeof value === 'string' && /^\d+$/u.test(value);

/**
 * The CLI's two arguments: a lone number is a port, not a directory; otherwise the first argument
 * (if any) is the root and the last is the port. Exported so the unit tier can exercise the branch
 * a gate run never does — every suite and `pnpm serve` either pass both arguments or none.
 */
export function parseServeArguments(cliArguments: readonly string[]): ServeArguments {
    const portArgument = cliArguments.at(-1);
    const hasPort = isPort(portArgument);
    const port = hasPort ? Number(portArgument) : 8080;
    const rootArgument = hasPort && cliArguments.length === 1 ? undefined : cliArguments[0];
    return { root: path.resolve(rootArgument ?? 'dist'), port };
}

const contentTypes: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.json': 'application/json',
    '.woff2': 'font/woff2',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8',
};

const startServer = (): void => {
    const { root, port } = parseServeArguments(process.argv.slice(2));

    const server = createServer((request, response) => {
        void handleRequest(request, response, root);
    });

    // A listen failure (most often EADDRINUSE) is otherwise an uncaught 'error' event: name the port
    // and root on stderr, where both Playwright webServer blocks and a human read it, and exit
    // non-zero.
    server.on('error', (error) => {
        const code = error instanceof Error && 'code' in error ? String(error.code) : 'ERROR';
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Cannot serve ${root} on port ${port}: ${code} (${message})`);
        process.exitCode = 1;
    });

    server.listen(port, () => {
        console.log(`Serving ${root} on http://localhost:${port}`);
    });
};

async function handleRequest(
    request: IncomingMessage,
    response: ServerResponse,
    root: string
): Promise<void> {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const isDirectoryUrl = url.pathname.endsWith('/');
    const requested = (isDirectoryUrl ? `${url.pathname}index.html` : url.pathname).slice(1);
    const filePath = path.join(root, requested);

    // Prevent path traversal outside the served folder
    if (filePath !== root && !filePath.startsWith(root + path.sep)) {
        response.writeHead(403).end('Forbidden');
        return;
    }

    try {
        const data = await readFile(filePath);
        const type = contentTypes[path.extname(filePath)] ?? 'application/octet-stream';
        const isHashedFont = /(?:^|\/)fonts\//u.test(requested);
        const cache = isHashedFont ? 'public, max-age=31536000, immutable' : 'no-store';
        response.writeHead(200, { 'content-type': type, 'cache-control': cache }).end(data);
    } catch {
        // Mirror a production host that serves the site's own 404 page when it exists.
        let page = 'Not found';
        try {
            page = await readFile(path.join(root, '404.html'), 'utf8');
        } catch {
            // No 404 page in this root (single-app runs) — the plain text body stays.
        }
        response.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(page);
    }
}

// A module import must not start listening: the unit tier imports `parseServeArguments`. The entry
// file's name is what says this bundle is the server (tsdown emits a stable `serve.js`).
const SERVE_ENTRIES = new Set(['serve.js', 'serve.ts']);
const entry = process.argv.at(1);
if (entry !== undefined && SERVE_ENTRIES.has(path.basename(entry))) {
    startServer();
}
