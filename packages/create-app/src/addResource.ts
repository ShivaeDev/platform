import { Console, Effect, FileSystem, Path, Schema } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { MIGRATION_FILE_PATTERN, MIGRATIONS_FOLDER } from "@shivaedev/sql/migration.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { GENERATION_FILE, Generation } from "#generation.ts";
import { REACT_ENTRY } from "#reactApp.ts";
import { resourceFiles } from "#resource/files.ts";
import { resourceNames } from "#resource/names.ts";

export const addResource = Effect.fn("CreateApp.addResource")(function* (folder: string, name: string, version: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const root = path.resolve(folder);
	const names = yield* resourceNames(name);
	if (!(yield* fs.exists(path.join(root, GENERATION_FILE)))) {
		return yield* new CreateAppError({ message: `Run create-app resource from a generated app (${GENERATION_FILE} is missing).` });
	}
	const app = yield* Schema.decodeUnknownEffect(Schema.fromJsonString(Generation))(yield* fs.readFileString(path.join(root, GENERATION_FILE)));
	if (app.version !== version) {
		// Only the release that made the app writes files that its packages can compile.
		const { exitCode } = yield* runCommand("pnpm", ["dlx", `@shivaedev/create-app@${app.version}`, "resource", name], { cwd: root, inherit: true });
		if (exitCode !== 0) {
			return yield* new CreateAppError({ message: `create-app ${app.version}, which this app is from, could not add ${name}.` });
		}
		return;
	}
	if (yield* fs.exists(path.join(root, REACT_ENTRY))) {
		return yield* new CreateAppError({
			message: `This app draws with React, and create-app resource writes pages for Effect UI. Start ${name} from a copy of a module that you have, without its migrations.`,
		});
	}
	const files = yield* fs.readDirectory(path.join(root, "src"), { recursive: true });
	const ids = files
		.filter((file) => path.basename(path.dirname(file)) === MIGRATIONS_FOLDER && MIGRATION_FILE_PATTERN.test(path.basename(file)))
		.map((file) => Number(path.basename(file).slice(0, 4)));
	const migration = String(Math.max(0, ...ids) + 1).padStart(4, "0");
	const generated = resourceFiles(names, migration);
	const existing: string[] = [];
	for (const file of Object.keys(generated)) {
		if (yield* fs.exists(path.join(root, file))) {
			existing.push(file);
		}
	}
	if (existing.length > 0) {
		return yield* new CreateAppError({ message: `Refusing to overwrite existing files:\n${existing.join("\n")}` });
	}
	for (const [file, content] of Object.entries(generated)) {
		yield* fs.makeDirectory(path.dirname(path.join(root, file)), { recursive: true });
		yield* fs.writeFileString(path.join(root, file), content, { flag: "wx", mode: 0o644 });
	}
	yield* Console.log(
		`Added ${name}.\n\nNext steps:\n  Shape the table in src/modules/${name}/server/${MIGRATIONS_FOLDER} first, because pnpm dev applies it at once.\n  If pnpm dev is running, the table is there already: change it with another migration, and leave this one as it is.\n  pnpm format\n  pnpm dev\n  Its page is at /${name}. Put a link into src/client/MainMenu.ts: pageLink(h, AppRoute.${names.pascal}Page).class(LINK).children("${names.title}")`,
	);
});
