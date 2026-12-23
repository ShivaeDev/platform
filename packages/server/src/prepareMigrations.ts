import { Effect, Fiber, Schedule } from "effect";
import { Migrator } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { rateLimitWindows } from "@shivaedev/rate-limit/rateLimitWindows.ts";
import { assertPostgresMigrations, postgresMigrationError } from "@shivaedev/sql/assertPostgresMigrations.ts";
import { migratePostgres } from "@shivaedev/sql/migrations.ts";
import { type PendingPostgresMigrations, pendingPostgresMigrations } from "@shivaedev/sql/pendingPostgresMigrations.ts";
import type { MigrationOptions } from "#MigrationOptions.ts";

export function prepareMigrations<R, E>(options: MigrationOptions<R, E>) {
	const { release, ...schema }: MigrationOptions<R, E | SqlError> = { ...options, components: [rateLimitWindows, ...(options.components ?? [])] };
	switch (options.mode ?? "migrate") {
		case "check":
			return assertPostgresMigrations(schema);
		case "wait":
			return waitForMigrations(release === undefined ? schema : { ...schema, release });
		case "migrate":
			// migratePostgres keeps a second connection while it has components, and a host with two has lent one to its listener.
			return migratePostgres(options).pipe(Effect.andThen(rateLimitWindows.apply), Effect.asVoid);
	}
}

function waitForMigrations<R, E>(migrations: MigrationOptions<R, E>) {
	return Effect.gen(function* () {
		let pending: PendingPostgresMigrations = { components: [], migrations: [] };
		let progress: Fiber.Fiber<never> | undefined;
		function log(message: string) {
			return Effect.suspend(() =>
				Effect.logInfo(message).pipe(Effect.annotateLogs({ pendingComponents: pending.components, pendingMigrations: pending.migrations })),
			);
		}
		yield* Effect.gen(function* () {
			pending = yield* pendingPostgresMigrations(migrations);
			if (pending.migrations.length === 0 && pending.components.length === 0) {
				return;
			}
			if (progress === undefined) {
				yield* log("Waiting for database migrations");
				progress = yield* Effect.forever(Effect.sleep("30 seconds").pipe(Effect.andThen(log("Still waiting for database migrations")))).pipe(
					Effect.forkScoped,
				);
			}
			return yield* Effect.fail(postgresMigrationError(pending));
		}).pipe(
			Effect.retry({
				schedule: Schedule.max([Schedule.spaced(migrations.pollInterval ?? "1 second"), Schedule.during("5 minutes")]),
				while: (error) => error instanceof Migrator.MigrationError && error.kind === "BadState",
			}),
			Effect.tapError((error) =>
				error instanceof Migrator.MigrationError && error.kind === "BadState" ? log("Timed out waiting for database migrations") : Effect.void,
			),
		);
		if (progress !== undefined) {
			yield* Fiber.interrupt(progress);
			yield* Effect.logInfo("Database migrations current");
		}
	}).pipe(Effect.scoped);
}
