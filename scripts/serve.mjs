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
const isPort = (value) => typeof value === 'string' && /^\d+$/.test(value);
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

createServer(async (request, response) => {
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
        const isHashedFont = /(^|\/)fonts\//.test(requested);
        const cache = isHashedFont ? 'public, max-age=31536000, immutable' : 'no-store';
        response.writeHead(200, { 'content-type': type, 'cache-control': cache }).end(data);
    } catch {
        response.writeHead(404).end('Not found');
    }
}).listen(port, () => {
    console.log(`Serving ${root} on http://localhost:${port}`);
});
