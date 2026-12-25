import { basename, dirname } from "node:path";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { MIGRATIONS_FOLDER } from "@shivaedev/sql/migration.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { type Template, templateText } from "#template.ts";

const importedByApp = Effect.fn("CreateApp.importedByApp")(function* (target: string, before: Template, path: string) {
	const specifier = `"#${path.replace(/^src\//u, "")}"`;
	const found = yield* runCommand("git", ["grep", "-l", "-z", "-F", "-e", specifier, "--", "src"], { cwd: target });
	if (found.exitCode > 1) {
		return yield* new CreateAppError({ message: `Could not read the app's imports: ${found.stderr.trim()}` });
	}
	for (const importer of found.stdout.split("\0").filter(Boolean)) {
		// The update takes an import that the starter wrote out of the file again.
		if (!(yield* templateText(before, importer)).includes(specifier)) {
			return true;
		}
	}
	return false;
});

// An app's databases have run its migrations, so their numbers stay taken after the starter has dropped them.
export const withKeptFiles = Effect.fn("CreateApp.withKeptFiles")(function* (target: string, before: Template, after: Template) {
	const shipped = new Set(after.map((entry) => entry.path));
	const dropped = before.filter(({ path }) => path.startsWith("src/") && !shipped.has(path));
	const kept = yield* Effect.filter(dropped, ({ path }) =>
		basename(dirname(path)) === MIGRATIONS_FOLDER ? Effect.succeed(true) : importedByApp(target, before, path),
	);
	return [...after, ...kept];
});
