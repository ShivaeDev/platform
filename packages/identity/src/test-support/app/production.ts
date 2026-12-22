import { createServer } from "node:http";
import process from "node:process";
import { NodeHttpServer } from "@effect/platform-node";
import { memoryAdapter } from "better-auth/adapters/memory";
import { ConfigProvider, Effect, Layer, Logger } from "effect";
import { HttpRouter, HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { memoryStore } from "@shivaedev/rate-limit/memoryStore.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { hostRequestLimit } from "#test/hostRequestLimit.ts";

// Better Auth reads NODE_ENV once, when it is imported, so only a process of its own shows how it behaves in production.
const visited = Effect.gen(function* () {
	const warnings: string[] = [];
	const { routes } = yield* betterAuthMount({
		options: {
			database: memoryAdapter({ account: [], session: [], user: [], verification: [] }),
			emailAndPassword: { enabled: true },
			logger: { log: (_level, message) => warnings.push(message) },
		},
	});
	const context = yield* Layer.build(
		HttpRouter.serve(Layer.merge(routes, hostRequestLimit), { disableLogger: true }).pipe(
			Layer.provideMerge(NodeHttpServer.layer(createServer, { host: "127.0.0.1", port: 0 })),
		),
	);
	const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
	const port = NetAddress.isInetAddress(address) ? address.port : 0;
	const { status } = yield* Effect.promise(() =>
		fetch(`http://127.0.0.1:${port}/api/auth/sign-up/email`, {
			body: JSON.stringify({ email: "alice@example.test", name: "alice", password: "story-password-123" }),
			headers: { "content-type": "application/json", origin: "https://app.example" },
			method: "POST",
		}),
	);
	return { status, warnings };
});

await Effect.runPromise(
	Effect.scoped(visited).pipe(
		Effect.tap((answer) => Effect.sync(() => process.stdout.write(JSON.stringify(answer)))),
		Effect.provide([memoryStore, Logger.layer([]), ConfigProvider.layer(ConfigProvider.fromEnv())]),
	),
);
