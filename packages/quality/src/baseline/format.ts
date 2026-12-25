import { Schema } from "effect";
import { type Decoded, decodeWith } from "#decoded.ts";
import { keyOf } from "#engine/violation.ts";

const Line = Schema.Struct({
	count: Schema.Int.check(Schema.isGreaterThan(0)),
	// Older versions recorded a share of the count here, which the next write of the file drops.
	deep: Schema.optionalKey(Schema.Int),
	path: Schema.NonEmptyString,
	rule: Schema.NonEmptyString,
});

const BaselineLine = Schema.fromJsonString(Line);

export interface BaselineEntry {
	readonly count: number;
	readonly file: string;
	readonly rule: string;
}

function codepoints(left: string, right: string): number {
	return left < right ? -1 : Number(left > right);
}

function byPathAndRule(left: BaselineEntry, right: BaselineEntry): number {
	return codepoints(left.file, right.file) || codepoints(left.rule, right.rule);
}

export function decodeBaseline(raw: string | undefined): Decoded<readonly BaselineEntry[]> {
	const issues: string[] = [];
	const entries: BaselineEntry[] = [];
	const seen = new Set<string>();
	for (const [index, text] of (raw ?? "").split("\n").entries()) {
		if (text.trim() === "") {
			continue;
		}
		const decoded = decodeWith(BaselineLine, text);
		if (decoded._tag === "Invalid") {
			issues.push(...decoded.issues.map((issue) => `line ${index + 1}: ${issue}`));
			continue;
		}
		const { count, path, rule } = decoded.value;
		if (seen.has(keyOf(rule, path))) {
			issues.push(`line ${index + 1}: repeats the entry for ${rule} in ${path}`);
		}
		seen.add(keyOf(rule, path));
		entries.push({ count, file: path, rule });
	}
	return issues.length === 0 ? { _tag: "Valid", value: entries } : { _tag: "Invalid", issues };
}

const LINE_KEYS = ["path", "rule", "count"];

export function encodeBaseline(entries: readonly BaselineEntry[]): string {
	return [...entries]
		.sort(byPathAndRule)
		.map(({ count, file, rule }) => `${JSON.stringify({ count, path: file, rule }, LINE_KEYS)}\n`)
		.join("");
}
