import type { Endpoint } from "#imports/Endpoint.ts";

const ENGINES: ReadonlyArray<readonly [string, readonly string[]]> = [
	["an Effect test runner", ["@shivaedev/test/it.ts", "@shivaedev/test/adapters/makeEffectIt.ts"]],
	["the file system", ["node:fs"]],
	[
		"the network",
		[
			"node:dgram",
			"node:dns",
			"node:http",
			"node:http2",
			"node:https",
			"node:net",
			"node:tls",
			"effect/http",
			"effect/socket",
			"@effect/platform-browser",
			"@effect/platform-bun",
			"@effect/platform-node",
			"@effect/platform-node-shared",
			"@trpc/client",
			"@trpc/server",
			"express",
			"fastify",
			"hono",
			"undici",
			"ws",
		],
	],
	["a process", ["node:child_process", "node:cluster", "node:process", "node:readline", "effect/process", "claude-code"]],
	["a worker", ["node:worker_threads", "effect/workers"]],
	[
		"a database",
		[
			"node:sqlite",
			"effect/persistence",
			"effect/sql",
			"@effect/sql",
			"@effect/sql-pg",
			"@effect/sql-sqlite-node",
			"@electric-sql/pglite",
			"@prisma/client",
			"@prisma-next/",
			"better-auth",
			"better-sqlite3",
			"mysql2",
			"pg",
			"pg-boss",
			"postgres",
		],
	],
	["the DOM", ["@happy-dom/", "@playwright/test", "@testing-library/", "happy-dom", "jsdom", "playwright", "react-dom"]],
	["a story engine", ["@shivaedev/test-sql", "@shivaedev/local-postgres", "@shivaedev/test-story"]],
];

function names(prefix: string, specifier: string): boolean {
	return prefix.endsWith("/") ? specifier.startsWith(prefix) : specifier === prefix || specifier.startsWith(`${prefix}/`);
}

// The modules of effect/http that send, serve or store; the others only describe requests, responses and their parts.
export const HTTP_ENGINES = new Set([
	"FetchHttpClient",
	"HttpClient",
	"HttpEffect",
	"HttpMiddleware",
	"HttpPlatform",
	"HttpRouter",
	"HttpServer",
	"HttpStaticServer",
	"Multipart",
]);

function pureHttp(specifier: string): boolean {
	const [, module] = specifier.split("effect/http/");
	return module !== undefined && !HTTP_ENGINES.has(module);
}

export function engineOf(endpoint: Endpoint): string | undefined {
	if (endpoint.kind === "file" || pureHttp(endpoint.specifier)) {
		return undefined;
	}
	return ENGINES.find(([, prefixes]) => prefixes.some((prefix) => names(prefix, endpoint.specifier) || names(prefix, endpoint.package)))?.[0];
}
