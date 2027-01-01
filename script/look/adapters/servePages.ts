import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join } from "node:path";

const TYPES: Readonly<Record<string, string>> = { ".css": "text/css", ".html": "text/html", ".js": "text/javascript" };
const PORT = 4199;

export function servePages(folder: string) {
	const server = createServer((request, response) => {
		const { pathname } = new URL(request.url ?? "/", "http://localhost");
		readFile(join(folder, pathname)).then(
			(file) => response.writeHead(200, { "content-type": TYPES[extname(pathname)] ?? "application/octet-stream" }).end(file),
			() => response.writeHead(404).end(),
		);
	});
	return new Promise<{ close: () => void; url: string }>((resolve) => {
		server.listen(PORT, () => resolve({ close: () => server.close(), url: `http://localhost:${PORT}` }));
	});
}
