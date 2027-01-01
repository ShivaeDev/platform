import { posix } from "node:path";
import { Effect, PathFilter } from "effect";
import type { SourceFile as Tree } from "typescript/ast";
import { declaredEntries } from "#adapters/knip/configuration.ts";
import { Compiler } from "#compiler/service.ts";
import { gitignoreGlobs } from "#config/globs.ts";
import { isToolConfig } from "#isToolConfig.ts";
import { constantModule } from "#naming/constantModule.ts";
import { exportFits } from "#naming/exportFits.ts";
import { exportsConvention } from "#naming/exportsConvention.ts";
import { isMigrationFile } from "#naming/isMigrationFile.ts";
import { mainExport } from "#naming/mainExport.ts";
import { moduleRoot } from "#naming/moduleRoot.ts";
import { ownExports } from "#naming/ownExports.ts";
import { type PackageLayout, packageLayout } from "#naming/packageLayout.ts";
import { knownDataExports } from "#naming/plainData.ts";
import { repeatedFolder } from "#naming/repeatedFolder.ts";
import { suggestedFile } from "#naming/suggestedFile.ts";
import { CAMEL, KEBAB } from "#naming/words.ts";
import { defineRule, type Finding, type SourceFile } from "#rule.ts";
import { directServiceDefinitions } from "#serviceAssemblySyntax.ts";

const DEFAULT_TOOL_OWNED: readonly string[] = ["*.d.ts", "*.d.mts", "*.d.cts"];

const TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;

const HOOK = /^use[A-Z]/u;

const SHEBANG = "#!";

const SHAPES =
	"The file name and the names of its folders spell the export, in any order, and the file's first letter follows the export's case: listItems in items/ is items/list.ts, ItemPanel is ItemPanel.tsx or item/Panel.tsx.";

function stemOf(path: string): string {
	return posix.basename(path).replace(/\.[^.]+$/u, "");
}

function nameFinding(tree: Tree, stem: string, folders: readonly string[], advice: (name: string) => string): string | undefined {
	const exports = ownExports(tree);
	const constants = exports.filter((entry) => entry.kind === "value" && entry.constant);
	if (
		constants.length > 0
		&& exports.every((entry) => entry.constant)
		&& knownDataExports(
			tree,
			exports.map((entry) => entry.name),
		)
	) {
		return constantModule(stem, constants);
	}
	const remaining = exports.filter((entry) => entry.kind === "value" && !entry.constant);
	const main = constants.length > 0 && remaining.length === 1 ? remaining[0] : undefined;
	if (main !== undefined) {
		return exportFits(main.name, stem, folders) ? undefined : `"${stem}" does not name its export ${main.name}. ${advice(main.name)} ${SHAPES}`;
	}
	const [only] = exports;
	if (only === undefined) {
		return CAMEL.test(stem)
			? undefined
			: `"${stem}" exports nothing, so it is named in camelCase, such as setupTests.ts. A file that a package.json script or bin runs is kebab-case.`;
	}
	if (exports.some((entry) => !(entry.kind === "value" && entry.constant && remaining.length > 0) && exportFits(entry.name, stem, folders))) {
		return undefined;
	}
	const primary = mainExport(exports);
	if (primary !== undefined) {
		return `"${stem}" does not name its export ${primary.name}. ${advice(primary.name)} ${SHAPES}`;
	}
	return CAMEL.test(stem)
		? undefined
		: `"${stem}" exports several things, so it is a topic file named in camelCase, such as helpers.ts. Or split it so each file has one main export. ${SHAPES}`;
}

function findingsOf(file: SourceFile, tree: Tree, layout: PackageLayout, taken: ReadonlySet<string>): readonly Finding[] {
	if (posix.basename(file.path) === "service.ts" && directServiceDefinitions(tree).length > 0) {
		return [];
	}
	const stem = stemOf(file.path);
	const folders = layout.foldersOf(file.path);
	if (layout.scripts.has(file.path) || file.text.startsWith(SHEBANG)) {
		return KEBAB.test(stem)
			? []
			: [
					{
						file: file.path,
						message: `"${stem}" is run as a script, so it is named in kebab-case, such as build-docs.ts.`,
					},
				];
	}
	const root = moduleRoot(file.path);
	const admin = root === undefined ? undefined : /^(?:client|server)\/(?<path>admin\/.+)$/u.exec(file.path.slice(root.length + 1))?.groups?.path;
	const prefixes = admin === undefined ? folders : posix.dirname(admin).split("/");
	const folder = HOOK.test(stem) || exportsConvention(tree) ? undefined : repeatedFolder(stem, prefixes);
	function advice(name: string | undefined) {
		const suggested = name === undefined ? undefined : suggestedFile(name, { folders, path: file.path, prefixes, taken });
		return suggested === undefined ? "Rename the file or the export." : `Name the file ${suggested}.`;
	}
	const messages = [
		nameFinding(tree, stem, folders, advice),
		folder === undefined
			? undefined
			: `"${stem}" repeats its folder "${folder}". ${advice(mainExport(ownExports(tree))?.name)} The folder is the prefix: items/listItems.ts is items/list.ts.`,
	];
	return messages.flatMap((message) => (message === undefined ? [] : [{ file: file.path, message }]));
}

export const namedAfterExport = defineRule({
	check: (inputs) =>
		Effect.gen(function* () {
			const { sources } = inputs;
			const layout = yield* packageLayout(inputs);
			const entries = new Set(declaredEntries(inputs));
			const toolOwned = gitignoreGlobs(DEFAULT_TOOL_OWNED);
			const named = sources.filter(
				(file) =>
					!(
						entries.has(file.path)
						|| isToolConfig(file.path)
						|| TEST.test(file.path)
						|| isMigrationFile(file.path)
						|| PathFilter.excludes(toolOwned, file.path)
					),
			);
			const taken = new Set(sources.map((file) => file.path.toLowerCase()));
			const compiler = yield* Compiler;
			return [...(yield* compiler.sourceTrees(named))].flatMap(([file, tree]) => findingsOf(file, tree, layout, taken));
		}),
	description:
		"A file is named after its main runtime export, with its folders as the prefix. Rename the file or the export.\n\nThe name ignores private constants and plain-data constants beside the export, and the rule holds in test-support too; module client/admin and server/admin files may repeat names from above the admin folder. A file named like its own folder, ignoring case and separators, does not repeat it: notes/Notes.ts exports Notes and reading-lists/ReadingLists.ts exports ReadingLists. A file whose one export is a query or command from @shivaedev/contract/operation.ts may repeat words of the folders above it: reading-lists/server/List.ts exports List, and so may a file whose one export is a clientModule(...) from @shivaedev/react/client/module.ts: notes/client/module.tsx exports notesModule. A hook's file may repeat its folder, because a hook's name starts with use: client/useClient.ts exports useClient. defineService declarations use service.ts; tool configs and files in entries keep their names. A constants module holds only plain data and derived types, in a camelCase file named for words every constant shares (timeouts.ts), limits for max/min/limit constants, or defaults for default constants. Split unrelated constants. A file of several non-constant exports is a camelCase topic file, and a script is kebab-case. Nothing renames them for you.",
	id: "files/named-after-export",
});
