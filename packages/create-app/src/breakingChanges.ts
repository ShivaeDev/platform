type Uses = ReadonlyMap<string, ReadonlySet<string>>;

interface Update {
	readonly changelog: string;
	readonly from: string;
	readonly name: string;
}

const IMPORT = /\b(?:import|export)\s+(?<names>[^;"]*?)\s*from\s*"(?<module>@shivaedev\/[^"]+)"/gu;
const RELEASE = /^## (?<version>\d+\.\d+\.\d+)[^\n]*\n(?<text>(?:(?!^## ).*(?:\n|$))*)/gmu;
const BREAKING = /^### Breaking\n(?<entries>(?:(?!^### ).*(?:\n|$))*)/mu;

function words(text: string) {
	return text.match(/[A-Za-z_]\w*/gu) ?? [];
}

function packageOf(module: string) {
	return module.split("/").slice(0, 2).join("/");
}

function newer(version: string, than: string) {
	return version.localeCompare(than, "en", { numeric: true }) > 0;
}

// Maps each module and each of its imported names, as `package name`, to the files that import it.
export function frameworkUses(files: ReadonlyMap<string, string>): Uses {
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

function filesConcerned(entry: string, name: string, uses: Uses) {
	const code = [...entry.matchAll(/`(?<code>[^`]+)`/gu)].map(({ groups }) => groups?.code ?? "").join(" ");
	const owner = /^- `(?<owner>@shivaedev\/[\w-]+)`:/u.exec(entry)?.groups?.owner ?? name;
	const modules = [...uses.keys()].filter(
		(use) => use.endsWith(".ts") && (code.includes(use) || (packageOf(use) === owner && code.includes(use.slice(owner.length + 1)))),
	);
	return new Set([...modules, ...words(code).map((word) => `${owner} ${word}`)].flatMap((use) => [...(uses.get(use) ?? [])]));
}

export function breakingChanges(updates: readonly Update[], uses: Uses) {
	const entries = updates.flatMap(({ changelog, from, name }) =>
		[...changelog.matchAll(RELEASE)]
			.filter(({ groups }) => newer(groups?.version ?? "", from))
			.flatMap(({ groups }) => (BREAKING.exec(groups?.text ?? "")?.groups?.entries ?? "").split(/\n(?=- )/u))
			.map((entry) => entry.trim())
			.filter((entry) => entry.startsWith("- "))
			.map((entry) => ({ entry, files: [...filesConcerned(entry, name, uses)].toSorted((one, other) => (one < other ? -1 : 1)) })),
	);
	return { concerned: entries.filter(({ files }) => files.length > 0), total: entries.length };
}
