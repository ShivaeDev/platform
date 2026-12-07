import { Effect, FileSystem, Path } from "effect";
import { Migrator } from "effect/sql";
import * as MigratorFileSystem from "effect/sql/MigratorFileSystem";
import { MIGRATIONS_FOLDER } from "#migration.ts";
import { sqlScript } from "#sqlScript.ts";

const MIGRATION_FILE = /^(?<id>\d+)_(?<name>[^.]+)\.(?:js|ts|mjs|mts|sql)$/u;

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
	const named = files.flatMap((file) => {
		const groups = MIGRATION_FILE.exec(file)?.groups;
		return groups?.id === undefined || groups.name === undefined ? [] : [{ file, id: Number(groups.id), name: groups.name }];
	});
	// Native Migrator reports a shared id without naming the files, and a .ts beside a .sql is the likely mistake here.
	const shared = [...new Set(named.map(({ id }) => id))].flatMap((id) => {
		const owners = named.filter((entry) => entry.id === id);
		return owners.length > 1 ? [`${id}: ${owners.map(({ file }) => file).join(", ")}`] : [];
	});
	if (shared.length > 0) {
		return yield* new Migrator.MigrationError({ kind: "Duplicates", message: `Migrations in ${folder} share an id: ${shared.join("; ")}` });
	}
	// A migration body runs with only SqlClient, so a .sql file is read here, while the loader still has FileSystem.
	const scripts = yield* Effect.forEach(
		named.filter(({ file }) => file.endsWith(".sql")),
		({ file, id, name }) =>
			Effect.map(
				Effect.mapError(
					fs.readFileString(path.join(folder, file)),
					(cause) => new Migrator.MigrationError({ cause, kind: "Failed", message: `Cannot read the migration ${path.join(folder, file)}` }),
				),
				(text) => [id, name, Effect.succeed(sqlScript(text))] as const,
			),
	);
	return [...modules, ...scripts].toSorted(([left], [right]) => left - right);
});
