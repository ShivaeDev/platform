import { Effect, Option, Path } from "effect";
import { adminScreens } from "#adminScreens.ts";
import { byText } from "#byText.ts";
import { clientModulesIn } from "#clientModules.ts";
import type { SourceTree } from "#compiler/sourceTrees.ts";
import { emitList } from "#emitList.ts";
import { importOf } from "#importOf.ts";
import { manifestsOf } from "#packageScope.ts";
import type { Project } from "#project.ts";
import type { RegistrationParts } from "#registrationParts.ts";
import { type FileRegistrations, mayRegister, registrationsIn } from "#registrations.ts";
import { specifierFor } from "#specifiers.ts";

export interface ListSource {
	readonly find: (relative: string, source: SourceTree["tree"], parts: readonly string[]) => Omit<FileRegistrations, "file">;
	readonly holds: string;
	readonly list: "client/adminScreens" | "client/modules" | "server/modules";
	readonly name: "adminScreens" | "modules";
	readonly readsParts: boolean;
}

export interface ListEntry {
	readonly file: string;
	readonly name: string;
}

export interface ModuleList {
	readonly content: Option.Option<string>;
	readonly manifests: readonly string[];
	readonly output: string;
	readonly refusals: readonly string[];
}

export function inPathOrder(found: readonly FileRegistrations[]): readonly ListEntry[] {
	return [...found]
		.sort((left, right) => byText(left.file, right.file))
		.flatMap(({ file, registrations }) => registrations.map((name) => ({ file, name })));
}

const LIST_SOURCES: readonly ListSource[] = [
	{
		find: registrationsIn,
		holds: "the server's module list, every exported registration written `satisfies AppModule` in path order",
		list: "server/modules",
		name: "modules",
		readsParts: true,
	},
	{
		find: clientModulesIn,
		holds: "the client's module list, every exported `clientModule(...)` outside server code in path order",
		list: "client/modules",
		name: "modules",
		readsParts: false,
	},
	{
		find: adminScreens,
		holds: "the admin area's screens, every exported `adminScreen(...)` outside server code in path order",
		list: "client/adminScreens",
		name: "adminScreens",
		readsParts: false,
	},
];

// A project with nothing to list gets the list only when its sources import it, so a library that serves nothing carries none.
const moduleList = Effect.fn("Build.moduleList")(function* (
	{ generated, root }: Project,
	source: ListSource,
	parts: RegistrationParts,
	trees: readonly SourceTree[],
) {
	const path = yield* Path.Path;
	const output = path.join(generated, `${source.list}.ts`);
	const found = trees
		.map(({ file, tree }): FileRegistrations => ({ file, ...source.find(path.relative(root, file), tree, parts.names) }))
		.filter((file) => file.registrations.length + file.refusals.length > 0);
	const refusals = [
		...(source.readsParts ? parts.unreadable : []),
		...found.flatMap(({ file, refusals: refused }) => refused.map((refusal) => `${path.relative(root, file)}: ${refusal}`)),
	];
	const list: ModuleList = { content: Option.none(), manifests: yield* manifestsOf(found.map(({ file }) => file)), output, refusals };
	if (refusals.length > 0) {
		return [list];
	}
	if (found.length === 0 && !trees.some(({ text }) => text.includes(`generated/${source.list}`))) {
		return [];
	}
	const items = yield* Effect.forEach(inPathOrder(found), ({ file, name }) =>
		Effect.map(specifierFor(root, output, file), (specifier) => importOf(specifier ?? file, name)),
	);
	return [{ ...list, content: Option.some(emitList({ holds: source.holds, items, name: source.name })) }];
});

// Written from syntax alone, so it needs no program.
export const moduleLists = Effect.fn("Build.moduleLists")(function* (project: Project, parts: RegistrationParts, trees: readonly SourceTree[]) {
	const path = yield* Path.Path;
	const candidates = trees.filter(({ file }) => mayRegister(path.relative(project.root, file)));
	const lists = yield* Effect.forEach(LIST_SOURCES, (source) => moduleList(project, source, parts, candidates));
	return lists.flat();
});
