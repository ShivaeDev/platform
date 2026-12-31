import { View } from "effect/ui";
import type { Content, Look } from "#Look.ts";
import type { Cell, ReadColumn } from "#ReadColumn.ts";
import { textOf } from "#textOf.ts";

interface Saying<M> {
	say: (value: unknown, row: object) => Content<M>;
}
type Words<M> = Readonly<Record<string, string>> | Saying<M>["say"];

const LOOKS: ReadonlySet<string> = new Set(["filters", "heading", "none", "sorts"] satisfies readonly (keyof Look<never>)[]);

function isLook<M>(given: Look<M> | Words<M>): given is Look<M> {
	return typeof given === "object" && Object.keys(given).every((key) => LOOKS.has(key));
}

function isDrawn<M>(value: unknown): value is Content<M> {
	return typeof value !== "number" && value !== undefined;
}

function isPlain(value: unknown) {
	return typeof value === "string" || typeof value === "number";
}

function isList(value: unknown): value is readonly (number | string)[] {
	return Array.isArray(value) && value.every(isPlain);
}

function isMissing(value: unknown) {
	return value === undefined || value === null || value === "" || Number.isNaN(value);
}

// People read the word, so it decides the order. A code without a digit has no other order, but "2026-12-09" has.
function orderOf(value: unknown, text: string, inWords: boolean) {
	const isCode = typeof value === "string" && value !== text && !/\d/u.test(value) && !text.toLowerCase().includes(value.toLowerCase());
	return inWords || isCode || isList(value) ? text : value;
}

// A control tells itself from the others each time that it becomes a node, so a cell becomes one here and never again.
function drawnOnce<M>(content: Content<M>) {
	return typeof content === "string" ? content : View.children([content]);
}

export type Told<M> = [first?: Look<M> | Words<M>, last?: Look<M>];

interface Source {
	readonly joins?: boolean;
	readonly key: string;
	readonly name: string;
	readonly valueIn: (row: object) => unknown;
}

export function columnOf<M>({ joins = false, key, name, valueIn }: Source, ...[first = {}, last]: Told<M>): ReadColumn<M> {
	const words = isLook(first) ? undefined : first;
	const look = last ?? (isLook(first) ? first : {});
	const none = textOf(look.none);
	const missing = { content: undefined, text: none, value: undefined };
	function contentOf(value: unknown, row: object): Content<M> {
		if (typeof words === "function") {
			return words(value, row);
		}
		if (words !== undefined) {
			return Object.hasOwn(words, `${value}`) ? words[`${value}`] : `${value}`;
		}
		if (joins && isList(value)) {
			return value.join(", ");
		}
		return isDrawn<M>(value) ? value : `${value}`;
	}
	function read(row: object): Cell<M> {
		const value = valueIn(row);
		if (isMissing(value) || (value === false && words === undefined)) {
			return missing;
		}
		const content = drawnOnce(contentOf(value, row));
		if (content.length === 0) {
			return missing;
		}
		const text = textOf(content) || (isPlain(value) ? `${value}` : "");
		return { content, list: isList(value) ? value : undefined, text, value: orderOf(value, text, typeof words === "object") };
	}
	return { key, look, name, read };
}
