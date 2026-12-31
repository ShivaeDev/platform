type PackageWords = ReadonlySet<string>;
type Uses = ReadonlyMap<string, ReadonlySet<string>>;

interface Update {
	readonly changelog: string;
	readonly from: string;
	readonly name: string;
}

const IMPORT = /\b(?:import|export)\s+(?<names>[^;"]*?)\s*from\s*"(?<module>@shivaedev\/[^"]+)"/gu;
const RELEASE = /^## (?<version>\d+\.\d+\.\d+)[^\n]*\n(?<text>(?:(?!^## ).*(?:\n|$))*)/gmu;
const BREAKING = /^### Breaking\n(?<entries>(?:(?!^### ).*(?:\n|$))*)/mu;

export function words(text: string) {
	return text.match(/[A-Za-z_]\w*/gu) ?? [];
}

function packageOf(module: string) {
	return module.split("/").slice(0, 2).join("/");
}

function newer(version: string, than: string) {
	return version.localeCompare(than, "en", { numeric: true }) > 0;
}

// Maps each module and each of its imported names, as `package name`, to the files that import it.
function frameworkUses(files: ReadonlyMap<string, string>): Uses {
	const uses = new Map<string, Set<string>>();
	for (const [file, source] of files) {
		for (const { groups } of source.matchAll(IMPORT)) {
			const module = groups?.module ?? "";
			for (const use of [module, ...words(groups?.names ?? "").map((name) => `${packageOf(module)} ${name}`)]) {
				uses.set(use, (uses.get(use) ?? new Set()).add(file));
			}
		}
	}
	return uses;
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
	return /^- `(?<owner>@shivaedev\/[\w-]+)`:/u.exec(entry)?.groups?.owner ?? name;
}

function goneNames(entry: string, before: PackageWords | undefined, after: PackageWords | undefined) {
	return words(codeOf(entry)).filter((word) => before?.has(word) === true && after?.has(word) !== true);
}

// An entry that only takes away names is nothing to an app that uses none of them.
export function breakingChanges(
	updates: readonly Update[],
	sources: ReadonlyMap<string, string>,
	before: ReadonlyMap<string, PackageWords>,
	after: ReadonlyMap<string, PackageWords>,
) {
	const uses = frameworkUses(sources);
	const wordsOfFiles = [...sources].map(([file, source]) => ({ file, source, words: new Set(words(source)) }));
	const entries = updates.flatMap(({ changelog, from, name }) =>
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
				const importing = filesConcerned(entry, owner, uses);
				return { entry, gone: gone.length > 0, importing: [...sources.keys()].filter((file) => importing.has(file)), using };
			}),
	);
	const concerned = entries.filter(({ importing }) => importing.length > 0);
	return {
		toChange: concerned.filter(({ using }) => using.length > 0).map(({ entry, using }) => ({ entry, files: using })),
		toRead: concerned.filter(({ gone }) => !gone).map(({ entry, importing }) => ({ entry, files: importing })),
		total: entries.length,
	};
}
