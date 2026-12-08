import { Effect, FileSystem, Path } from "effect";
import { Migrator } from "effect/sql";
import * as MigratorFileSystem from "effect/sql/MigratorFileSystem";
import { MIGRATIONS_FOLDER } from "#migration.ts";

// The module names that native MigratorFileSystem imports; a .sql file here is data that a .ts migration may read.
const MIGRATION_MODULE = /^(?<id>\d+)_[^.]+\.(?:js|ts|mjs|mts)$/u;

export const loadMigrationsIn = Effect.fnUntraced(function* (directory: string) {
	const path = yield* Path.Path;
	const fs = yield* FileSystem.FileSystem;
	const folder = path.join(directory, MIGRATIONS_FOLDER);
	function unreadable(cause: unknown) {
		return new Migrator.MigrationError({
			cause,
			kind: "Failed",
			message: `Cannot read the migrations folder ${folder}: pass the folder that contains "${MIGRATIONS_FOLDER}"`,
		});
	}
	const modules = yield* Effect.mapError(MigratorFileSystem.fromFileSystem(folder), ({ cause }) => unreadable(cause));
	const files = (yield* Effect.mapError(fs.readDirectory(folder), unreadable)).toSorted();
	const numbered = files.flatMap((file) => {
		const id = MIGRATION_MODULE.exec(file)?.groups?.id;
		return id === undefined ? [] : [{ file, id: Number(id) }];
	});
	// Native Migrator reports a shared id without naming the files.
	const shared = [...new Set(numbered.map(({ id }) => id))].flatMap((id) => {
		const owners = numbered.filter((entry) => entry.id === id).map(({ file }) => file);
		return owners.length > 1 ? [`${owners.slice(0, -1).join(", ")} and ${owners.at(-1)}`] : [];
	});
	if (shared.length > 0) {
		return yield* new Migrator.MigrationError({
			kind: "Duplicates",
			message: `Migrations in ${folder} share an id: ${shared.join("; ")}. Give each migration its own number`,
		});
	}
	return modules;
});
