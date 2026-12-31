import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import { loadMigrationsIn } from "#loadMigrationsIn.ts";
import { MIGRATIONS_FOLDER } from "#migration.ts";
import { migratePostgres } from "#migrations.ts";
import { attempt } from "#test/outcome.ts";

const SQL_SCRIPT = `import { sqlScript } from ${JSON.stringify(new URL("../sqlScript.ts", import.meta.url).href)};`;

// A migration that runs the .sql file with its own name, as an application's does.
export const RUNS_ITS_SQL_FILE = `import { readFileSync } from "node:fs";
${SQL_SCRIPT}
export default sqlScript(readFileSync(import.meta.filename.replace(/\\.ts$/u, ".sql"), "utf8"));`;

export function migrationThatRuns(text: string) {
	return `${SQL_SCRIPT}\nexport default sqlScript(${JSON.stringify(text)});`;
}

// An application's directory with these files in its migrations folder, or without the folder.
export const deployFiles = Effect.fnUntraced(function* (files: Readonly<Record<string, string>> | undefined) {
	const fs = yield* FileSystem.FileSystem;
	const directory = yield* fs.makeTempDirectoryScoped({ prefix: "migration-files-" });
	if (files !== undefined) {
		yield* fs.makeDirectory(`${directory}/${MIGRATIONS_FOLDER}`);
		for (const [name, text] of Object.entries(files)) {
			yield* fs.writeFileString(`${directory}/${MIGRATIONS_FOLDER}/${name}`, text);
		}
	}
	const outcome = yield* attempt(migratePostgres({ loader: loadMigrationsIn(directory) }));
	return typeof outcome === "string" ? outcome.replaceAll(directory, "<directory>") : outcome;
}, Effect.provide(NodeServices.layer));
