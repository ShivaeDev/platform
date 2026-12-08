import { Socket } from "node:net";
import * as PgClient from "@effect/sql-pg/PgClient";
import { Config, Effect } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { postgresTestUrl } from "#server/adapters/postgresTestUrl.ts";

// The parent opens a two-way channel on descriptor 3; it keeps this process alive until the lock is taken.
const parent = new Socket({ fd: 3, readable: true, writable: true });

await Effect.runPromise(
	Effect.gen(function* () {
		const sql = yield* PgClient.makeClient({ url: postgresTestUrl("DATABASE_URL").url });
		const key = yield* Config.String("LOCK_KEY");
		const [session] = yield* sql<{ pid: number }>`select pg_backend_pid() as pid`;
		parent.write(`${session?.pid}\n`);
		yield* Effect.callback<void>((resume) => {
			parent.once("data", () => resume(Effect.void));
		});
		yield* sql`select pg_advisory_lock(hashtextextended(${key}, 0))`;
		yield* Effect.never;
	}).pipe(Effect.scoped, Effect.provide(Reactivity.layer)),
);
