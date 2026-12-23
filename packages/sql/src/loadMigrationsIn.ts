import { Effect, Path } from "effect";
import { Migrator } from "effect/sql";
import * as MigratorFileSystem from "effect/sql/MigratorFileSystem";
import { MIGRATIONS_FOLDER } from "#migration.ts";

export const loadMigrationsIn = Effect.fnUntraced(function* (directory: string) {
	const path = yield* Path.Path;
	const folder = path.join(directory, MIGRATIONS_FOLDER);
	return yield* Effect.mapError(
		MigratorFileSystem.fromFileSystem(folder),
		({ cause }) =>
			new Migrator.MigrationError({
				cause,
				kind: "Failed",
				message: `Cannot read the migrations folder ${folder}: pass the folder that contains "${MIGRATIONS_FOLDER}"`,
			}),
	);
});
