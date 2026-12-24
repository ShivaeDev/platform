import { Array as Arr, Cause, Formatter, Predicate } from "effect";
import type { SeenError } from "@shivaedev/admin/server/appErrors.ts";

const LONGEST_TEXT = 200;
const LONGEST_REASON = 4000;
// The parts of a text that differ each time the same thing fails: uuids, hashes and numbers.
const VARIABLE = /\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b|\b[\da-f]{8,}\b|\d+/giu;

function storable(text: string, longest: number) {
	return text.replaceAll("\0", "").slice(0, longest);
}

function textOf(value: unknown, ...names: readonly string[]) {
	const name = names.find((key) => Predicate.hasProperty(value, key) && Predicate.isString(value[key]));
	return name !== undefined && Predicate.hasProperty(value, name) ? String(value[name]) : undefined;
}

function described(part: unknown) {
	return textOf(part, "stack") ?? Formatter.format(part);
}

interface ErrorLine {
	readonly annotations: Readonly<Record<string, unknown>>;
	readonly cause: Cause.Cause<unknown>;
	readonly date: Date;
	readonly message: unknown;
}

export function seenError({ annotations, cause, date, message }: ErrorLine): SeenError {
	const parts = Arr.ensure(message);
	const text = parts.find(Predicate.isString);
	const details = parts.filter((part) => part !== text);
	const failed = cause.reasons.length > 0;
	const error = failed ? Cause.squash(cause) : details[0];
	const what = storable(text ?? "Error without a description", LONGEST_TEXT);
	const place = pageIn(annotations) ?? textOf(annotations, "rpc.method", "http.route", "job.queue");
	return {
		at: date,
		kind: [what, place ?? "", nameIn(annotations, error)].map((part) => storable(part, LONGEST_TEXT).replaceAll(VARIABLE, "#")).join("\n"),
		place: place === undefined ? null : storable(place, LONGEST_TEXT),
		reason: storable([...details.map(described), ...(failed ? [Cause.pretty(cause)] : [])].join("\n"), LONGEST_REASON),
		requestId: textOf(annotations, "requestId") ?? null,
		what,
	};
}

// Anybody can send a browser report, so without a session neither its text nor its page makes a kind of its own: a stranger would fill the table and the inbox.
function isStrangers(annotations: Readonly<Record<string, unknown>>) {
	return annotations["browser.kind"] !== undefined && annotations["user.id"] === undefined;
}

function pageIn(annotations: Readonly<Record<string, unknown>>) {
	const isReport = annotations["browser.kind"] !== undefined && !isStrangers(annotations);
	return isReport ? URL.parse(textOf(annotations, "url.full") ?? "")?.pathname : undefined;
}

function nameIn(annotations: Readonly<Record<string, unknown>>, error: unknown) {
	if (annotations["browser.kind"] === undefined) {
		const reason = Predicate.hasProperty(error, "reason") ? textOf(error.reason, "_tag") : undefined;
		return [textOf(error, "name", "_tag") ?? "", ...(reason === undefined ? [] : [reason])].join(" ");
	}
	return isStrangers(annotations) ? "" : (textOf(error, "message") ?? "");
}
