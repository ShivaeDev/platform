const OWN_ERROR_KEYS = new Set(["_tag", "cause", "message", "name", "stack"]);

// Vitest serializes a failure's class into these keys.
const SERIALIZED_KEYS = new Set(["constructor", "toString"]);

const FIELD_LENGTH = 200;

export const MATCHER = Symbol.for("jest.asymmetricMatcher");

interface Matcher {
	readonly $$typeof: symbol;
	readonly toString: () => string;
}

export function isMatcher(value: unknown): value is Matcher {
	return typeof value === "object" && value !== null && "$$typeof" in value && value.$$typeof === MATCHER;
}

function describeMatcher(matcher: Matcher): string {
	return "toAsymmetricMatcher" in matcher && typeof matcher.toAsymmetricMatcher === "function"
		? String(matcher.toAsymmetricMatcher())
		: `${matcher.toString()} ${quoted(Reflect.get(matcher, "sample"))}`;
}

export function quoted(value: unknown): string {
	if (typeof value === "string") {
		return JSON.stringify(value);
	}
	return value instanceof RegExp ? String(value) : describeValue(value);
}

export function describeValue(value: unknown): string {
	if (typeof value === "string") {
		return value;
	}
	if (value instanceof Error) {
		return describeError(value);
	}
	if (isMatcher(value)) {
		return describeMatcher(value);
	}
	return typeof value === "object" && value !== null ? toJson(value) : String(value);
}

function describeError(error: Error): string {
	const tag = "_tag" in error && typeof error._tag === "string" ? error._tag : error.name;
	return describeTagged(tag, error.message, Object.entries(error));
}

export function describeFailure(failure: { readonly _tag?: unknown; readonly message: string; readonly name?: string }): string {
	const tag = typeof failure._tag === "string" ? failure._tag : (failure.name ?? "Error");
	return describeTagged(
		tag,
		failure.message,
		Object.entries(failure).filter(([key]) => !SERIALIZED_KEYS.has(key)),
	);
}

// A parse error carries the whole text it could not read.
function cut(field: unknown): unknown {
	return typeof field === "string" && field.length > FIELD_LENGTH ? `${field.slice(0, FIELD_LENGTH)}…` : field;
}

function describeTagged(tag: string, message: string, entries: readonly (readonly [string, unknown])[]): string {
	const fields = Object.fromEntries(
		entries.filter(([key]) => !(OWN_ERROR_KEYS.has(key) || key.startsWith("~effect/"))).map(([key, value]) => [key, cut(value)]),
	);
	const label = tag === "Error" ? "" : tag;
	const detail = Object.keys(fields).length === 0 ? "" : toJson(fields);
	if (message === "") {
		return [label, detail].filter((part) => part !== "").join(" ") || "Error";
	}
	return [label === "" ? message : `${label}: ${message}`, detail].filter((part) => part !== "").join(" ");
}

export function toJson(value: unknown, indent?: number): string {
	const seen = new WeakSet<object>();
	function inJson(item: object): unknown {
		if (item instanceof Error) {
			return describeError(item);
		}
		if (isMatcher(item)) {
			return describeMatcher(item);
		}
		if (seen.has(item)) {
			return "[shown above]";
		}
		seen.add(item);
		if (item instanceof Map) {
			return Object.fromEntries([...item].map(([key, entry]: readonly [unknown, unknown]) => [describeValue(key), entry]));
		}
		return item instanceof Set ? [...item] : item;
	}
	const json = JSON.stringify(
		value,
		(_key, item: unknown) => {
			if (typeof item === "bigint") {
				return `${item}n`;
			}
			if (typeof item === "symbol") {
				return item.toString();
			}
			return typeof item === "object" && item !== null ? inJson(item) : item;
		},
		indent,
	);
	return json ?? String(value);
}
