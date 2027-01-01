import { breakingEntries, type Update } from "#breakingEntries.ts";
import { frameworkImports } from "#frameworkImports.ts";
import { type FrameworkModules, words } from "#installedFramework.ts";

interface PackageNames {
	readonly exports: ReadonlySet<string>;
	readonly words: ReadonlySet<string>;
}

type Uses = ReadonlyMap<string, ReadonlySet<string>>;

function packageOf(module: string) {
	return module.split("/").slice(0, 2).join("/");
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

function ownWords(source: string, modules: FrameworkModules) {
	const found = frameworkImports(source).flatMap(({ module, names }) => names.filter((name) => modules.get(module)?.exports.has(name) === true));
	return new Set(words(source)).difference(new Set(found));
}

function codeOf(entry: string) {
	return [...entry.matchAll(/`(?<code>[^`]+)`/gu)].map(({ groups }) => groups?.code ?? "").join(" ");
}

function filesConcerned(entry: string, owner: string, uses: Uses, wasInstalled: boolean) {
	const code = codeOf(entry);
	const modules = [...uses.keys()].filter(
		(use) => use.endsWith(".ts") && (code.includes(use) || (packageOf(use) === owner && code.includes(use.slice(owner.length + 1)))),
	);
	const named = [...uses.keys()].filter((use) => {
		const [name, word = ""] = use.split(" ");
		return (name === owner || (wasInstalled && isOurs(word))) && words(code).includes(word);
	});
	return new Set([...modules, ...named].flatMap((use) => [...(uses.get(use) ?? [])]));
}

function isOurs(word: string) {
	return /[a-z][A-Z]/u.test(word);
}

function isExported(modules: FrameworkModules, word: string) {
	return [...modules.values()].some(({ exports }) => exports.has(word));
}

function importersOfGone(entry: string, sources: ReadonlyMap<string, string>, before: FrameworkModules, after: FrameworkModules) {
	const gone = new Set(words(codeOf(entry)).filter((word) => isExported(before, word) && !isExported(after, word)));
	return [...sources]
		.filter(([, source]) => frameworkImports(source).some(({ names }) => names.some((name) => gone.has(name))))
		.map(([file]) => file);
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
	const entries = breakingEntries(updates).map(({ entry, owner }) => {
		const gone = goneNames(entry, before.get(owner), after.get(owner));
		const importing = filesConcerned(entry, owner, uses, before.has(owner));
		const importsOwner = filesConcerned(entry, owner, uses, false).size > 0;
		const goneEverywhere = gone.filter((word) => isOurs(word) && ![...after.values()].some((found) => found.words.has(word)));
		// An option names no export, and the app may pass it through a client of its own.
		const using = wordsOfFiles
			.filter(
				({ source, words: found }) =>
					(importsOwner && source.includes(`"${owner}/`) && gone.some((word) => found.has(word))) || goneEverywhere.some((word) => found.has(word)),
			)
			.map(({ file }) => file);
		const named = wordsOfDocs.filter(({ words: found }) => goneEverywhere.some((word) => found.has(word)));
		const stays = words(codeOf(entry)).some((word) => isOurs(word) && uses.has(`${owner} ${word}`) && after.get(owner)?.exports.has(word) === true);
		const goneImports = importersOfGone(entry, sources, modulesBefore, modulesAfter);
		const importers = [...sources.keys()].filter((file) => importing.has(file));
		return {
			docs: named.map(({ file }) => file),
			entry,
			gone: gone.length > 0,
			goneImports,
			importing: importers,
			stays,
			// No export says whether the app is concerned, as with a step for the owner, so the reader decides.
			unclear:
				importers.length === 0
				&& gone.length === 0
				&& [...uses.keys()].some((use) => packageOf(use) === owner)
				&& !words(codeOf(entry))
					.filter(isOurs)
					.some((word) => isExported(modulesBefore, word) || isExported(modulesAfter, word)),
			using,
		};
	});
	const concerned = entries.filter(({ importing }) => importing.length > 0);
	const toChange = entries
		.map(({ docs: named, entry, goneImports, using }) => ({
			entry,
			files: [...new Set([...using, ...goneImports, ...named])],
		}))
		.filter(({ files }) => files.length > 0);
	const changing = new Set(toChange.map(({ entry }) => entry));
	return {
		entries: entries.map(({ entry }) => entry),
		toChange,
		toRead: concerned
			.filter(({ entry, gone, stays }) => !changing.has(entry) && (stays || !gone))
			.map(({ entry, importing }) => ({ entry, files: importing })),
		total: entries.length,
		unclear: entries.filter(({ unclear }) => unclear).map(({ entry }) => entry),
	};
}
