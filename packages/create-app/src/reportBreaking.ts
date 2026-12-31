import { join } from "node:path";
import { Console, Effect, FileSystem } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { breakingChanges, frameworkUses } from "#breakingChanges.ts";
import { catalogPins } from "#frameworkCatalog.ts";
import { appWorkspace } from "#updatePins.ts";

const SHOWN_FILES = 3;

const readIfThere = Effect.fn("CreateApp.readIfThere")(function* (path: string) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(path)) ? yield* fs.readFileString(path) : "";
});

export const reportBreaking = Effect.fn("CreateApp.reportBreaking")(function* (target: string, workspaceBefore: string) {
	const before = catalogPins(workspaceBefore);
	const raised = [...catalogPins(yield* appWorkspace(target))].filter(
		([name, version]) => name.startsWith("@shivaedev/") && (before.get(name) ?? version) !== version,
	);
	const updates = yield* Effect.forEach(raised, ([name]) =>
		Effect.map(readIfThere(join(target, "node_modules", name, "CHANGELOG.md")), (changelog) => ({ changelog, from: before.get(name) ?? "", name })),
	);
	const paths = (yield* commandOutput("git", ["ls-files", "-z", "--", "*.ts", "*.tsx"], { cwd: target })).split("\0").filter(Boolean);
	const sources = yield* Effect.forEach(paths, (path) => Effect.map(readIfThere(join(target, path)), (source) => [path, source] as const));
	const { concerned, total } = breakingChanges(updates, frameworkUses(new Map(sources)));
	if (concerned.length === 0) {
		return;
	}
	const entries = concerned.map(({ entry, files }) => {
		const more = files.length > SHOWN_FILES ? ` and ${files.length - SHOWN_FILES} more` : "";
		return `${entry}\n  Imported in ${files.slice(0, SHOWN_FILES).join(", ")}${more}`;
	});
	yield* Console.log(
		`${concerned.length} of ${total} breaking changes name something this app imports. Read them, because a typecheck does not find all:\n${entries.join("\n")}\n`,
	);
});
