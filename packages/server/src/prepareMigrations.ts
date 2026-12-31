import { Effect, type Schema } from "effect";
import type { SqlError } from "effect/sql/SqlError";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { assertPostgresMigrations, postgresMigrationError } from "@shivaedev/sql/assertPostgresMigrations.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { pendingPostgresMigrations } from "@shivaedev/sql/pendingPostgresMigrations.ts";
import { workerTable } from "@shivaedev/sql/workerTable.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

export function prepareMigrations<R, E>(options: MigrationOptions<R, E>) {
	const workers = workerTable(options.table);
	const schema: MigrationOptions<R, E | SqlError | Schema.SchemaError> = {
		...options,
		components: [rateLimitWindows, ...(options.release === undefined ? [] : [workers]), ...(options.components ?? [])],
	};
	switch (options.mode ?? "migrate") {
		case "check":
			return assertPostgresMigrations(schema);
		case "wait":
			return waitForMigrations(schema);
		case "migrate":
			// migratePostgres keeps a second connection while it has components, and a host with two has lent one to its listener.
			return migratePostgres(options).pipe(Effect.andThen(rateLimitWindows.apply), Effect.andThen(workers.apply), Effect.asVoid);
	}
}

const waitForMigrations = Effect.fnUntraced(function* <R, E>(migrations: MigrationOptions<R, E>) {
	let pending = yield* pendingPostgresMigrations(migrations);
	function isCurrent() {
		return pending.migrations.length === 0 && pending.components.length === 0;
	}
	function say(message: string) {
		return Effect.suspend(() =>
			Effect.logInfo(message).pipe(Effect.annotateLogs({ pendingComponents: pending.components, pendingMigrations: pending.migrations })),
		);
	}
	if (isCurrent()) {
		return;
	}
	yield* say("Waiting for database migrations");
	const caughtUp = Effect.gen(function* () {
		while (!isCurrent()) {
			yield* Effect.sleep(migrations.pollInterval ?? "1 second");
			pending = yield* pendingPostgresMigrations(migrations);
		}
	});
	const reminders = Effect.forever(Effect.andThen(Effect.sleep("30 seconds"), say("Still waiting for database migrations")));
	yield* Effect.raceFirst(caughtUp, reminders).pipe(
		Effect.timeoutOrElse({
			duration: "5 minutes",
			orElse: () =>
				Effect.andThen(
					say("Timed out waiting for database migrations"),
					Effect.suspend(() => Effect.fail(postgresMigrationError(pending))),
				),
		}),
	);
	yield* Effect.logInfo("Database migrations current");
});
