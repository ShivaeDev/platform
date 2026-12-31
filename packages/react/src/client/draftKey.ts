import { Hash } from "effect";
import type { DraftSession } from "@shivaedev/client/adapters/draftSession.ts";
import type { LooseOperation } from "@shivaedev/client/boundOperation.ts";
import { queryRequest } from "@shivaedev/contract/queryRequest.ts";
import type { PersistedDraftConfig } from "@shivaedev/form/persistence.ts";
import type { Fields } from "@shivaedev/form/shape.ts";
import type { EditorQuery } from "#client/useEditorQuery.ts";

// The key is stored beside the text, so what the form is about stands in it only as a number: it may hold a token.
export function draftKey({ name, subject }: LooseOperation, fields: Fields, about: unknown): string {
	const whose = subject === undefined ? about : [about, subject];
	return [name, ...Object.keys(fields).sort((left, right) => left.localeCompare(right)), Hash.hash(whose)].join(" ");
}

interface EditedRecord {
	readonly fixed?: object | undefined;
	readonly query?: EditorQuery<unknown, unknown> | undefined;
}

// A query can answer with a whole list, and an application's own query has no request, so `fixed` names the record as well.
export function recordDraft(
	operation: LooseOperation,
	fields: Fields,
	{ fixed, query }: EditedRecord,
	session: DraftSession | undefined,
): PersistedDraftConfig | undefined {
	const request = query && queryRequest(query);
	return request || fixed ? { key: draftKey(operation, fields, { fixed, request }), session } : undefined;
}
