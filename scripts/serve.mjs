/**
Zero-dependency static file server for the built site — and, with a directory argument, for a
single app's `dist/web` (that is how the e2e suites run).

Usage: node scripts/serve.mjs [rootDir] [port]
Defaults: `dist/` on 8080. A lone numeric argument is read as the port. Directory URLs (`/`,
`/test-pyramid/`) serve their `index.html`.
*/
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const cliArguments = process.argv.slice(2);
const isPort = (value) => typeof value === 'string' && /^\d+$/u.test(value);
const hasPort = isPort(cliArguments.at(-1));
const port = hasPort ? Number(cliArguments.at(-1)) : 8080;
// A lone number is a port, not a directory; otherwise the first argument (if any) is the root.
const rootArgument = hasPort && cliArguments.length === 1 ? undefined : cliArguments[0];
const root = path.resolve(rootArgument ?? 'dist');

const contentTypes = {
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

const server = createServer(async (request, response) => {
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
});

// A listen failure (most often EADDRINUSE) is otherwise an uncaught 'error' event: name the port
// and root on stderr, where both Playwright webServer blocks and a human read it, and exit non-zero.
server.on('error', (error) => {
    const code = error instanceof Error && 'code' in error ? String(error.code) : 'ERROR';
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Cannot serve ${root} on port ${port}: ${code} (${message})`);
    process.exitCode = 1;
});

server.listen(port, () => {
    console.log(`Serving ${root} on http://localhost:${port}`);
});
