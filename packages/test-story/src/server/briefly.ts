import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Predicate from "effect/Predicate";
import { isMatcher, toJson } from "#server/render.ts";

const CHARACTERS = 80;
const ITEMS = 5;
const DEPTH = 3;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (!Predicate.isObject(value)) {
		return false;
	}
	const prototype: unknown = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function printed(value: object): unknown {
	if (DateTime.isDateTime(value)) {
		return DateTime.formatIso(value);
	}
	if (Duration.isDuration(value)) {
		return Duration.format(value);
	}
	return value instanceof Date || value instanceof Error || isMatcher(value) ? value : undefined;
}

function shortenedItems(items: readonly unknown[], depth: number): unknown[] {
	const first = items.slice(0, ITEMS).map((item) => shortened(item, depth));
	return items.length > ITEMS ? [...first, `… ${items.length - ITEMS} more`] : first;
}

function shortened(value: unknown, depth: number): unknown {
	if (typeof value === "string") {
		return value.length > CHARACTERS ? `${value.slice(0, CHARACTERS)}…` : value;
	}
	if (value instanceof RegExp) {
		return String(value);
	}
	if (typeof value === "function") {
		return undefined;
	}
	if (!Predicate.isObjectKeyword(value)) {
		return value;
	}
	if (!(Array.isArray(value) || isPlainObject(value))) {
		return printed(value);
	}
	if (depth === 0) {
		return "…";
	}
	return Array.isArray(value)
		? shortenedItems(value, depth - 1)
		: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shortened(item, depth - 1)]));
}

// A verb may take a whole document, so its text is cut before it is serialized.
export function briefly(input: readonly unknown[]): string {
	return input
		.map((each) => shortened(each, DEPTH))
		.filter((each) => each !== undefined)
		.map((each) => toJson(each))
		.join(", ");
}
