export interface Update {
	readonly changelog: string;
	readonly from: string;
	readonly name: string;
}

const OWNER = /^- `(?<owner>@shivaedev\/[\w-]+)`: /u;
const RELEASE = /^## (?<version>\d+\.\d+\.\d+)[^\n]*\n(?<text>(?:(?!^## ).*(?:\n|$))*)/gmu;
const BREAKING = /^### Breaking\n(?<entries>(?:(?!^### ).*(?:\n|$))*)/mu;

export function newer(version: string, than: string) {
	return version.localeCompare(than, "en", { numeric: true }) > 0;
}

function ownerOf(entry: string, name: string) {
	return OWNER.exec(entry)?.groups?.owner ?? name;
}

// Platform repeats the entries of the packages it brings, so each comes once and with its owner.
export function breakingEntries(updates: readonly Update[]) {
	const found = updates.flatMap(({ changelog, from, name }) =>
		[...changelog.matchAll(RELEASE)]
			.filter(({ groups }) => newer(groups?.version ?? "", from))
			.flatMap(({ groups }) => (BREAKING.exec(groups?.text ?? "")?.groups?.entries ?? "").split(/\n(?=- )/u))
			.map((entry) => entry.trim())
			.filter((entry) => entry.startsWith("- "))
			.map((entry) => {
				const owner = ownerOf(entry, name);
				return { entry: `- \`${owner}\`: ${entry.replace(OWNER, "").replace(/^- /u, "")}`, owner };
			}),
	);
	return [...new Map(found.map((entry) => [entry.entry, entry])).values()];
}
