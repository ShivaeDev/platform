import { codeSpans, type MarkdownLine } from "#docs/markdownLines.ts";

export interface DocumentedImport {
	readonly line: number;
	readonly name?: string;
	readonly specifier: string;
}

const MODULE = /^(?:@[\w.-]+\/)?[\w.-]+\/[\w./-]+\.[cm]?[jt]sx?$/u;

const OWN_MODULE = /^[\w-]+(?:\/[\w.-]+)*\.ts$/u;

const NAMED = /`(?<name>\w+)` from `(?<specifier>[^`]+)`/gu;

const HEADING = /^(?<level>#{1,6})\s+(?<title>.+)$/u;

function apiLevel(text: string, current: number | undefined): number | undefined {
	const heading = HEADING.exec(text);
	if (heading === null) {
		return current;
	}
	const level = heading.groups?.level?.length ?? 0;
	if (/^API\b/u.test(heading.groups?.title ?? "")) {
		return level;
	}
	return current !== undefined && level <= current ? undefined : current;
}

function firstCell(text: string): string {
	return text.startsWith("|") ? (text.split("|")[1] ?? "") : "";
}

export function proseImports(lines: readonly MarkdownLine[], owner: string | undefined): readonly DocumentedImport[] {
	const found: DocumentedImport[] = [];
	let api: number | undefined;
	for (const { number: line, text } of lines.filter((entry) => entry.kind === "prose")) {
		api = apiLevel(text, api);
		found.push(...codeSpans(text).flatMap((span) => (MODULE.test(span) ? [{ line, specifier: span }] : [])));
		found.push(...[...text.matchAll(NAMED)].map((match) => ({ line, name: match.groups?.name ?? "", specifier: match.groups?.specifier ?? "" })));
		if (owner === undefined) {
			continue;
		}
		const listed = api === undefined ? firstCell(text) : text;
		found.push(...codeSpans(listed).flatMap((span) => (OWN_MODULE.test(span) ? [{ line, specifier: `${owner}/${span}` }] : [])));
	}
	return found;
}
