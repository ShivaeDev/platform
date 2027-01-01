import { join } from "node:path";
import { Console, Effect } from "effect";
import { breakingChanges } from "#breakingChanges.ts";
import { catalogPins } from "#frameworkCatalog.ts";
import { type Framework, words } from "#installedFramework.ts";
import type { GoneImport } from "#moveImports.ts";
import { readIfThere } from "#readIfThere.ts";
import { docFiles, sourceFiles } from "#sourceFiles.ts";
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

interface Releases {
	readonly after: Framework;
	readonly before: Framework;
	readonly workspaceBefore: string;
}

// The catalog names the packages that the app asks for, and those bring others with changelogs of their own.
function raisedPackages(workspace: string, { after, before, workspaceBefore }: Releases) {
	const pinsBefore = catalogPins(workspaceBefore);
	const pinned = [...catalogPins(workspace)].filter(
		([name, version]) => name.startsWith("@shivaedev/") && (pinsBefore.get(name) ?? version) !== version,
	);
	const brought = before.versions.size === 0 ? [] : [...after.versions].filter(([name, version]) => before.versions.get(name) !== version);
	return new Map([...pinned, ...brought].map(([name]) => [name, before.versions.get(name) ?? pinsBefore.get(name) ?? "0"]));
}

export const reportBreaking = Effect.fn("CreateApp.reportBreaking")(function* (target: string, releases: Releases, gone: readonly GoneImport[]) {
	const { after, before } = releases;
	const updates = yield* Effect.forEach(raisedPackages(yield* appWorkspace(target), releases), ([name, from]) =>
		Effect.map(readIfThere(join(target, "node_modules", name, "CHANGELOG.md")), (changelog) => ({ changelog, from, name })),
	);
	const { entries, toChange, toRead, total, unclear } = breakingChanges(
		updates,
		yield* sourceFiles(target),
		before.modules,
		after.modules,
		yield* docFiles(target),
	);
	const unexplained = gone.filter(({ name }) => !entries.some((entry) => words(entry).includes(name)));
	if (toChange.length > 0) {
		yield* Console.log(
			`${toChange.length} of ${total} breaking changes took away a name that this app still has. Start with these:\n${listed(toChange, "Used")}\n`,
		);
	}
	if (unexplained.length > 0) {
		const imports = unexplained.map(({ file, module, name }) => `${name} from ${module}\n  Imported in ${file}`).join("\n");
		yield* Console.log(`These are gone, and no breaking change names them. Look for what took their place in the package:\n${imports}\n`);
	}
	if (unclear.length > 0) {
		yield* Console.log(
			`${unclear.length} of ${total} breaking changes name nothing that can be looked up in this app, such as a step for its owner. Read them:\n${unclear.join("\n")}\n`,
		);
	}
	if (toRead.length > 0) {
		yield* Console.log(
			`${toRead.length} of ${total} breaking changes are about something this app imports. Read them, because a typecheck does not find all:\n${listed(toRead, "Imported")}\n`,
		);
	}
});
