import { Config, Effect, type Redacted } from "effect";
import type { PostgresOptions } from "@shivaedev/sql/postgresLayer.ts";
import { administer } from "#server/databases.ts";

// GitHub throws the job's server away, so its data need not survive a power cut. Every drop of a test database forces a checkpoint, and a
// checkpoint that waits for a slow disk stops all tests at once.
export const stopWaitingForDisk = Effect.fn("PostgresTest.stopWaitingForDisk")(function* (url: Redacted.Redacted<string>, options?: PostgresOptions) {
	if ((yield* Config.String("GITHUB_ACTIONS").pipe(Config.withDefault(""), Effect.orDie)) === "") {
		return;
	}
	yield* administer(
		url,
		(admin) =>
			Effect.gen(function* () {
				const [server] = yield* admin<{
					adjustable: boolean;
				}>`select current_setting('fsync')::boolean and current_setting('is_superuser')::boolean as adjustable`;
				if (server?.adjustable !== true) {
					return;
				}
				yield* admin`alter system set fsync = off`;
				yield* admin`alter system set full_page_writes = off`;
				yield* admin`alter system set synchronous_commit = off`;
				yield* admin`select pg_reload_conf()`;
			}),
		options,
	);
});
