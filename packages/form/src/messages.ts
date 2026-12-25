import { Result, type SchemaIssue, type StandardSchema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { formatIssue } from "#formatIssue.ts";

export type FieldMessages = Readonly<Record<string, string>>;

export const noMessages: FieldMessages = {};

function segmentKey(segment: PropertyKey | StandardSchema.StandardSchemaV1.PathSegment): string {
	return typeof segment === "object" ? String(segment.key) : String(segment);
}

export function messagesByField(issue: SchemaIssue.Issue): FieldMessages {
	const messages: Record<string, string> = Object.create(null);
	for (const entry of formatIssue(issue).issues) {
		const head = entry.path?.[0];
		if (head === undefined) {
			continue;
		}
		const name = segmentKey(head);
		if (!Object.hasOwn(messages, name)) {
			messages[name] = entry.message;
		}
	}
	return messages;
}

export function messageAtPath(issue: SchemaIssue.Issue, path: readonly PropertyKey[]): string | undefined {
	for (const entry of formatIssue(issue).issues) {
		if (
			(path.length > 0 || !entry.path?.length)
			&& path.every((segment, index) => {
				const found = entry.path?.[index];
				return found !== undefined && segment === (typeof found === "object" ? found.key : found);
			})
		) {
			return entry.message;
		}
	}
	return undefined;
}

export function messageAt(messages: Readonly<Partial<Record<string, string>>>, name: string): string | undefined {
	return Object.hasOwn(messages, name) ? messages[name] : undefined;
}

export function schemaFeedback<A, E>(decoded: Atom.Atom<AsyncResult.AsyncResult<Result.Result<A, SchemaIssue.Issue>, E>>) {
	const issue = Atom.map(decoded, (result) =>
		AsyncResult.isSuccess(result) && !result.waiting && Result.isFailure(result.value) ? result.value.failure : undefined,
	);
	const messages = Atom.map(issue, (value) => (value === undefined ? noMessages : messagesByField(value)));
	return {
		at: (path: readonly PropertyKey[]) => Atom.map(issue, (value) => (value === undefined ? undefined : messageAtPath(value, path))),
		field: Atom.family((name: string) => Atom.map(messages, (value) => messageAt(value, name))),
	};
}
