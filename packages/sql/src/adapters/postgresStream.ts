import { createConnection } from "node:net";
import type { PgPoolConfig } from "@effect/sql-pg/PgClient";
import { Effect, Redacted } from "effect";

export const postgresStream = Effect.fn("Sql.postgresStream")(function* (
	url: Redacted.Redacted<string>,
	address: Pick<PgPoolConfig, "host" | "port">,
) {
	const disconnected = new Set<Promise<void>>();
	// Native pool shutdown destroys each socket once its Terminate flushes, after release has returned, so closing waits for that.
	yield* Effect.addFinalizer(() => Effect.promise(() => Promise.all(disconnected)));
	return () => {
		const target = new URL(Redacted.value(url));
		const host = address.host ?? target.searchParams.getAll("host").at(-1) ?? (decodeURIComponent(target.hostname) || "localhost");
		const port = address.port ?? 5432;
		const socket = createConnection(
			host.startsWith("/") ? { path: `${host}/.s.PGSQL.${port}` } : { host, keepAlive: true, keepAliveInitialDelay: 60_000, noDelay: true, port },
		);
		const { promise: closed, resolve } = Promise.withResolvers<void>();
		socket.once("close", () => {
			disconnected.delete(closed);
			resolve();
		});
		disconnected.add(closed);
		return socket;
	};
});
