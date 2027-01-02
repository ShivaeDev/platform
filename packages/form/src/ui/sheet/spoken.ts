import { String } from "effect";
import type { Fault } from "#ui/sheet/Fault.ts";

const MOST_CELLS = 5;
const MOST_RUNS = 50;
const LONGEST_CELL = 40;

export function counted(count: number) {
	return count === 1 ? "1 line" : `${count} lines`;
}

export function listed(words: readonly string[]) {
	return words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

// Several that follow each other are said as one, such as 2 to 201.
export function spokenLines(lines: readonly number[]) {
	const firsts = lines.filter((line, place) => lines[place - 1] !== line - 1);
	const lasts = lines.filter((line, place) => lines[place + 1] !== line + 1);
	const runs = firsts.map((from, place) => [from, lasts[place] ?? from] as const);
	const words = runs.flatMap(([from, to]) => (to - from < 2 ? [...new Set([from, to])].map((line) => `${line}`) : [`${from} to ${to}`]));
	const rest = lines.length - runs.slice(0, MOST_RUNS).reduce((sum, [from, to]) => sum + to - from + 1, 0);
	return `${lines.length === 1 ? "line" : "lines"} ${listed(rest > 0 ? [...words.slice(0, MOST_RUNS), `${rest} more`] : words)}`;
}

// One repair for all lines that need the same one: whoever reads "Trainer" two hundred times looks for the one thing to change.
export function repairsIn(faults: readonly Fault[]) {
	const repairs = Map.groupBy(faults, ({ column, words }) => JSON.stringify([column, words]));
	return [...repairs.values()].map((same) => {
		const cells = [...Map.groupBy(same, ({ cell }) => cell)];
		const named = cells.length > MOST_CELLS ? [] : cells;
		const where = named.map(
			([cell, those]) =>
				`${cell === "" ? "empty" : `“${cell.length > LONGEST_CELL ? `${cell.slice(0, LONGEST_CELL)}…` : cell}”`} in ${spokenLines(those.map(({ line }) => line))}`,
		);
		const [{ column = "", words = "" } = {}] = same;
		return { column, where: named.length > 0 ? String.capitalize(where.join(", ")) : `In ${spokenLines(same.map(({ line }) => line))}`, words };
	});
}

export function readyWords({ broken, file, rows }: { readonly broken: readonly number[]; readonly file: string; readonly rows: readonly unknown[] }) {
	const ready = rows.length === 1 ? `1 row from ${file} is ready.` : `${rows.length} rows from ${file} are ready.`;
	return broken.length === 0 ? ready : `${ready} ${counted(broken.length)} ${broken.length === 1 ? "stays" : "stay"} out.`;
}
