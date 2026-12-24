import { Predicate, Redacted, SchemaIssue } from "effect";
import { redactErrorName, redactErrorStack } from "#redactError.ts";
import { isSensitiveKey, REDACTED, redactText, type SensitiveKey } from "#sensitive.ts";

const MAX_DEPTH = 8;
const MAX_ENTRIES = 50;
function binary(value: object): string | undefined {
	if (ArrayBuffer.isView(value)) {
		return `<${value.constructor.name} ${value.byteLength} bytes>`;
	}
	if (value instanceof ArrayBuffer) {
		return `<ArrayBuffer ${value.byteLength} bytes>`;
	}
	return undefined;
}
function entriesOf(value: object): [string, unknown][] {
	const entries = Object.entries(value);
	if (!Predicate.isError(value)) {
		return entries;
	}
	const shape: [string, unknown][] = [
		["name", value.name],
		["message", value.message],
		["stack", value.stack],
	];
	const extra = entries.filter(([key]) => !["name", "message", "stack", "cause"].includes(key));
	return value.cause === undefined ? [...shape, ...extra] : [...shape, ...extra, ["cause", value.cause]];
}
function collection(value: object, sensitive: SensitiveKey, depth: number, bounded: boolean, parentKey: string): unknown {
	if (Array.isArray(value)) {
		const items = value.slice(0, bounded ? MAX_ENTRIES : value.length).map((item) => walk(item, sensitive, depth + 1, bounded, parentKey));
		return bounded && value.length > MAX_ENTRIES ? [...items, `<${value.length - MAX_ENTRIES} more items>`] : items;
	}
	const entries = entriesOf(value);
	// A browser gets neither the name nor the stack of an error whose name or message is sensitive.
	const readable = new Map(
		bounded && Predicate.isError(value)
			? [
					["name", redactErrorName(value, sensitive)],
					["stack", redactErrorStack(value, sensitive)],
				]
			: [],
	);
	const kept = entries.slice(0, bounded ? MAX_ENTRIES : entries.length).map(([key, nested]): [string, unknown] => {
		if (readable.has(key)) {
			return [key, readable.get(key)];
		}
		const stackHeader = key === "stack" && typeof nested === "string" && (sensitive("name") || sensitive("message"));
		const schemaInput = key === "input" && SchemaIssue.isIssue(value);
		return [key, sensitive(key) || stackHeader || schemaInput ? REDACTED : walk(nested, sensitive, depth + 1, bounded, key)];
	});
	return Object.fromEntries(bounded && entries.length > MAX_ENTRIES ? [...kept, ["<truncated>", `${entries.length - MAX_ENTRIES} more keys`]] : kept);
}
function walk(value: unknown, sensitive: SensitiveKey, depth: number, bounded: boolean, key = ""): unknown {
	if (Redacted.isRedacted(value)) {
		return REDACTED;
	}
	if (Predicate.isString(value)) {
		return redactText(value, sensitive, bounded ? undefined : Number.POSITIVE_INFINITY, key);
	}
	if (!Predicate.isObjectOrArray(value)) {
		return value;
	}
	const summary = binary(value);
	if (summary !== undefined) {
		return bounded ? summary : value;
	}
	if (bounded && depth >= MAX_DEPTH) {
		return "<truncated>";
	}
	return collection(value, sensitive, depth, bounded, key);
}
export function redact(value: unknown, sensitive: SensitiveKey = isSensitiveKey): unknown {
	return walk(value, sensitive, 0, true);
}
export function redactWire(value: unknown, sensitive: SensitiveKey = isSensitiveKey): unknown {
	return walk(value, sensitive, 0, false);
}
export function redactRecord(values: Readonly<Record<string, unknown>>, sensitive: SensitiveKey = isSensitiveKey): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(values).map(([key, value]) => [key, sensitive(key) && value !== undefined ? REDACTED : walk(value, sensitive, 0, true, key)]),
	);
}
