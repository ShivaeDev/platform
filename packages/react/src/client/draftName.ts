import { Formatter, Hash, Redacted } from "effect";
import type { QueryRequest } from "@shivaedev/contract/queryRequest.ts";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import type { Fields } from "@shivaedev/form/shape.ts";

// The name is stored beside the text, so a value that a log would mask tells records apart without standing there itself.
function told(value: unknown, secret = false): unknown {
	if (Redacted.isRedacted(value)) {
		return told(Redacted.value(value), true);
	}
	if (Array.isArray(value)) {
		return value.map((member) => told(member, secret));
	}
	if (typeof value !== "object" || value === null || "toJSON" in value || Symbol.iterator in value) {
		const text = Formatter.format(value);
		return secret ? Hash.string(text) : text;
	}
	const members = Object.entries(value).sort(([left], [right]) => left.localeCompare(right));
	return members.map(([name, member]) => [name, told(member, secret || isSensitiveKey(name))]);
}

function named(operation: string, fields: Fields, about: readonly unknown[]) {
	return JSON.stringify([operation, Object.keys(fields).sort((left, right) => left.localeCompare(right)), ...about.map((part) => told(part))]);
}

export function createDraftName(operation: string, fields: Fields, fixed: object | undefined): string {
	return named(operation, fields, [fixed ?? {}]);
}

// `fixed` stays out of an editor's name, because a version in it changes under the text. An application's own query has no request to
// name the record, so there `fixed` has to, and without it the text belongs to no record and is not kept.
export function editorDraftName(operation: string, fields: Fields, request: QueryRequest | undefined, fixed: object | undefined): string | undefined {
	if (request !== undefined) {
		return named(operation, fields, [request.name, request.payload, request.subject]);
	}
	return fixed === undefined ? undefined : named(operation, fields, [fixed]);
}
