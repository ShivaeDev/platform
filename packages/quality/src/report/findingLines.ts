import { groupBy, type Violation } from "#engine/violation.ts";

// The first sentence of a message says what is wrong in one place. The repair after it is often the same everywhere.
function repairOf({ message }: Violation): string {
	return /(?<=\.)\s(?<repair>\S.*)$/su.exec(message)?.groups?.repair ?? "";
}

function ranges(lines: readonly number[]): string {
	const starts = lines.filter((line) => !lines.includes(line - 1));
	const ends = lines.filter((line) => !lines.includes(line + 1));
	return starts.map((start, index) => (ends[index] === start ? String(start) : `${start}-${ends[index]}`)).join(", ");
}

// Findings that say the same about one file are one entry.
function places(violations: readonly Violation[], said: (violation: Violation) => string): readonly string[] {
	return [...groupBy(violations, (violation) => `${violation.file}\u0000${said(violation)}`).values()].flatMap((same) => {
		const [first] = same;
		if (first === undefined) {
			return [];
		}
		const lines = [...new Set(same.flatMap(({ line }) => (line === undefined ? [] : [line])))];
		const where = lines.length === 0 ? first.file : `${first.file}:${ranges(lines)}`;
		return [[where, said(first)].filter((part) => part !== "").join("  ")];
	});
}

export function findingLines(violations: readonly Violation[]): readonly string[] {
	return [...groupBy(violations, repairOf).entries()].flatMap(([repair, alike]) => {
		const messages = new Set(alike.map(({ message }) => message));
		const [shared] = messages;
		if (alike.length === 1 || (repair === "" && messages.size > 1)) {
			return places(alike, (violation) => violation.message).map((line) => `  ${line}`);
		}
		if (messages.size === 1) {
			return [`  ${shared}`, ...places(alike, () => "").map((line) => `    ${line}`)];
		}
		return [`  ${repair}`, ...places(alike, (violation) => violation.message.slice(0, -repair.length).trimEnd()).map((line) => `    ${line}`)];
	});
}
