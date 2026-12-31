import { join } from "node:path";
import { Console, Effect } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { breakingChanges } from "#breakingChanges.ts";
import { catalogPins } from "#frameworkCatalog.ts";
import { packageWords } from "#packageWords.ts";
import { readIfThere } from "#readIfThere.ts";
import { appWorkspace } from "#updatePins.ts";

const SHOWN_FILES = 3;

function listed(changes: ReadonlyArray<{ readonly entry: string; readonly files: readonly string[] }>, how: string) {
	return changes
		.map(({ entry, files }) => {
			const more = files.length > SHOWN_FILES ? ` and ${files.length - SHOWN_FILES} more` : "";
			return `${entry}\n  ${how} in ${files.slice(0, SHOWN_FILES).join(", ")}${more}`;
		})
		.join("\n");
}

export const reportBreaking = Effect.fn("CreateApp.reportBreaking")(function* (
	target: string,
	workspaceBefore: string,
	wordsBefore: Effect.Success<ReturnType<typeof packageWords>>,
) {
	const before = catalogPins(workspaceBefore);
	const raised = [...catalogPins(yield* appWorkspace(target))].filter(
		([name, version]) => name.startsWith("@shivaedev/") && (before.get(name) ?? version) !== version,
	);
	const updates = yield* Effect.forEach(raised, ([name]) =>
		Effect.map(readIfThere(join(target, "node_modules", name, "CHANGELOG.md")), (changelog) => ({ changelog, from: before.get(name) ?? "", name })),
	);
	const paths = (yield* commandOutput("git", ["ls-files", "-z", "--", "*.ts", "*.tsx"], { cwd: target })).split("\0").filter(Boolean);
	const sources = yield* Effect.forEach(paths, (path) => Effect.map(readIfThere(join(target, path)), (source) => [path, source] as const));
	const { toChange, toRead, total } = breakingChanges(updates, new Map(sources), wordsBefore, yield* packageWords(target));
	if (toChange.length > 0) {
		yield* Console.log(
			`${toChange.length} of ${total} breaking changes took away a name that this app still has. Start with these:\n${listed(toChange, "Used")}\n`,
		);
	}
	if (toRead.length > 0) {
		yield* Console.log(
			`${toRead.length} of ${total} breaking changes are about something this app imports. Read them, because a typecheck does not find all:\n${listed(toRead, "Imported")}\n`,
		);
	}
});
