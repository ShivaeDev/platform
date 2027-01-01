import { frameworkImports } from "#frameworkImports.ts";
import { type FrameworkModules, words } from "#installedFramework.ts";

interface PackageNames {
	readonly exports: ReadonlySet<string>;
	readonly words: ReadonlySet<string>;
}

type Uses = ReadonlyMap<string, ReadonlySet<string>>;

interface Update {
	readonly changelog: string;
	readonly from: string;
	readonly name: string;
}

const OWNER = /^- `(?<owner>@shivaedev\/[\w-]+)`: /u;
const RELEASE = /^## (?<version>\d+\.\d+\.\d+)[^\n]*\n(?<text>(?:(?!^## ).*(?:\n|$))*)/gmu;
const BREAKING = /^### Breaking\n(?<entries>(?:(?!^### ).*(?:\n|$))*)/mu;

function packageOf(module: string) {
	return module.split("/").slice(0, 2).join("/");
}

export function newer(version: string, than: string) {
	return version.localeCompare(than, "en", { numeric: true }) > 0;
}

function frameworkUses(files: ReadonlyMap<string, string>): Uses {
	const uses = new Map<string, Set<string>>();
	for (const [file, source] of files) {
		for (const { module, names } of frameworkImports(source)) {
			for (const use of [module, ...names.map((name) => `${packageOf(module)} ${name}`)]) {
				uses.set(use, (uses.get(use) ?? new Set()).add(file));
			}
		}
	}
	return uses;
}

function namesOfPackages(modules: FrameworkModules) {
	return new Map(
		[...Map.groupBy(modules, ([module]) => packageOf(module))].map(([name, found]) => [
			name,
			found.reduce<PackageNames>((all, [, module]) => ({ exports: all.exports.union(module.exports), words: all.words.union(module.words) }), {
				exports: new Set(),
				words: new Set(),
			}),
		]),
	);
}

// A name that a file imports from where it is now needs no change, whatever an entry says about its old place.
function ownWords(source: string, modules: FrameworkModules) {
	const found = frameworkImports(source).flatMap(({ module, names }) => names.filter((name) => modules.get(module)?.exports.has(name) === true));
	return new Set(words(source)).difference(new Set(found));
}

function codeOf(entry: string) {
	return [...entry.matchAll(/`(?<code>[^`]+)`/gu)].map(({ groups }) => groups?.code ?? "").join(" ");
}

function filesConcerned(entry: string, owner: string, uses: Uses) {
	const code = codeOf(entry);
	const modules = [...uses.keys()].filter(
		(use) => use.endsWith(".ts") && (code.includes(use) || (packageOf(use) === owner && code.includes(use.slice(owner.length + 1)))),
	);
	return new Set([...modules, ...words(code).map((word) => `${owner} ${word}`)].flatMap((use) => [...(uses.get(use) ?? [])]));
}

function ownerOf(entry: string, name: string) {
	return OWNER.exec(entry)?.groups?.owner ?? name;
}

function goneNames(entry: string, before: PackageNames | undefined, after: PackageNames | undefined) {
	return words(codeOf(entry)).filter(
		(word) =>
			(before?.words.has(word) === true && after?.words.has(word) !== true)
			|| (before?.exports.has(word) === true && after?.exports.has(word) !== true),
	);
}

export function breakingChanges(
	updates: readonly Update[],
	sources: ReadonlyMap<string, string>,
	modulesBefore: FrameworkModules,
	modulesAfter: FrameworkModules,
	docs: ReadonlyMap<string, string>,
) {
	const [before, after] = [namesOfPackages(modulesBefore), namesOfPackages(modulesAfter)];
	const uses = frameworkUses(sources);
	const wordsOfDocs = [...docs].map(([file, text]) => ({ file, words: new Set(words(codeOf(text))) }));
	const wordsOfFiles = [...sources].map(([file, source]) => ({ file, source, words: ownWords(source, modulesAfter) }));
	const all = updates.flatMap(({ changelog, from, name }) =>
		[...changelog.matchAll(RELEASE)]
			.filter(({ groups }) => newer(groups?.version ?? "", from))
			.flatMap(({ groups }) => (BREAKING.exec(groups?.text ?? "")?.groups?.entries ?? "").split(/\n(?=- )/u))
			.map((entry) => entry.trim())
			.filter((entry) => entry.startsWith("- "))
			.map((entry) => {
				const owner = ownerOf(entry, name);
				const gone = goneNames(entry, before.get(owner), after.get(owner));
				const using = wordsOfFiles
					.filter(({ source, words: found }) => source.includes(`"${owner}/`) && gone.some((word) => found.has(word)))
					.map(({ file }) => file);
				// Only a name such as makeAuth is surely a name of ours where a document has it, and another package may still have it.
				const goneEverywhere = gone.filter((word) => /[a-z][A-Z]/u.test(word) && ![...after.values()].some((found) => found.words.has(word)));
				const named = wordsOfDocs.filter(({ words: found }) => goneEverywhere.some((word) => found.has(word)));
				const importing = filesConcerned(entry, owner, uses);
				const importers = [...sources.keys()].filter((file) => importing.has(file));
				return {
					docs: named.map(({ file }) => file),
					entry: `- \`${owner}\`: ${entry.replace(OWNER, "").replace(/^- /u, "")}`,
					gone: gone.length > 0,
					importing: importers,
					using,
				};
			}),
	);
	const entries = [...new Map(all.map((found) => [found.entry, found])).values()];
	const concerned = entries.filter(({ importing }) => importing.length > 0);
	return {
		entries: entries.map(({ entry }) => entry),
		toChange: entries
			.map(({ docs: named, entry, importing, using }) => ({ entry, files: [...(importing.length > 0 ? using : []), ...named] }))
			.filter(({ files }) => files.length > 0),
		toRead: concerned.filter(({ gone }) => !gone).map(({ entry, importing }) => ({ entry, files: importing })),
		total: entries.length,
	};
}
