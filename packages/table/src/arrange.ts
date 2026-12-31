import { DateTime, Duration } from "effect";
import { choicesOf } from "#choicesOf.ts";
import type { ReadColumn } from "#ReadColumn.ts";
import type { Line } from "#readRows.ts";
import { type Sort, type TableState, wordsPicked } from "#TableState.ts";

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

function rankOf(value: unknown) {
	if (DateTime.isDateTime(value)) {
		return DateTime.toEpochMillis(value);
	}
	if (Duration.isDuration(value)) {
		return Duration.toMillis(value);
	}
	if (typeof value === "string") {
		return value.trim() === "" || Number.isNaN(Number(value)) ? value : Number(value);
	}
	if (typeof value === "number") {
		return value;
	}
	return typeof value === "boolean" || typeof value === "bigint" || (value instanceof Date && !Number.isNaN(value.getTime()))
		? Number(value)
		: undefined;
}

function compare(left: number | string, right: number | string) {
	if (typeof left === "number") {
		return typeof right === "number" ? left - right : -1;
	}
	return typeof right === "number" ? 1 : collator.compare(left, right);
}

function sortedBy<M>(lines: readonly Line<M>[], place: number, way: "down" | "up") {
	const sign = way === "down" ? -1 : 1;
	const ranked = lines.map((line) => ({ line, rank: rankOf(line.cells[place]?.value) }));
	const known = ranked.flatMap(({ line, rank }) => (rank === undefined ? [] : [{ line, rank }]));
	known.sort((left, right) => sign * compare(left.rank, right.rank));
	return [...known, ...ranked.filter(({ rank }) => rank === undefined)].map(({ line }) => line);
}

export function hasOrder<M>(lines: readonly Line<M>[], place: number) {
	return lines.some(({ cells }) => rankOf(cells[place]?.value) !== undefined);
}

function plain(words: string) {
	// Only Latin accents: in Japanese or Hindi such a mark makes another letter. A formatted time has a narrow space in it.
	return words
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/gu, "")
		.replace(/\s+/gu, " ")
		.toLowerCase();
}

// Somebody who reads 1,204 types 1204.
function says(text: string, words: string) {
	const read = plain(text);
	return read.includes(words) || read.replace(/(?<=\d)[ ,.'’](?=\d{3}(?!\d))/gu, "").includes(words);
}

type Order = NonNullable<typeof Sort.Type>;

export function matchingLines<M>(
	lines: readonly Line<M>[],
	columns: readonly ReadColumn<M>[],
	state: typeof TableState.Type,
	group?: (row: object) => string,
) {
	const words = plain(state.search.trim());
	const filters = columns.map(({ key }) => wordsPicked(state, key));
	const searched = columns.map(({ look }) => look.heading !== "hidden");
	return lines.filter(
		({ cells, row }) =>
			filters.every((picked, place) => picked.length === 0 || choicesOf(cells[place]).some((each) => picked.includes(each)))
			&& (words === ""
				|| cells.some(({ text }, place) => searched[place] === true && says(text, words))
				|| (group !== undefined && says(group(row), words))),
	);
}

export function inOrder<M>(lines: readonly Line<M>[], columns: readonly ReadColumn<M>[], orders: readonly Order[]) {
	return orders.reduceRight((sorted, { key, way }) => {
		const place = columns.findIndex((column) => column.key === key);
		return place === -1 ? sorted : sortedBy(sorted, place, way);
	}, lines);
}

export function choicesFor<M>(lines: readonly Line<M>[], place: number, picked: readonly string[]) {
	const all = new Set([...lines.flatMap(({ cells }) => choicesOf(cells[place])), ...picked]);
	return [...all].filter((words) => words !== "").sort(collator.compare);
}
