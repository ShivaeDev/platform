import { type Duration, Effect, type Schema } from "effect";
import type { HttpClientRequest } from "effect/http";
import { type ApiClientError, makeApiClient } from "@shivaedev/http/apiClient.ts";

const BODY_LIMIT = 4 * 1024 * 1024;

export const askStore = Effect.fn("Native.askStore")(function* <TSchema extends Schema.Constraint>(
	store: string,
	request: HttpClientRequest.HttpClientRequest,
	schema: TSchema,
	timeout?: Duration.Input,
) {
	return yield* (yield* makeApiClient({ bodyLimit: BODY_LIMIT, schema, source: store, timeout })).write(request);
});

// Whether the store surely did nothing: it answered, and the answer was a refusal.
export function refusedBy({ status }: ApiClientError): boolean {
	return status !== undefined && status < 500;
}

export function storeProblem({ bodyExcerpt, reason, source, status }: ApiClientError): string {
	if (status !== undefined) {
		return `${source} answered ${status}${bodyExcerpt === undefined ? "" : `: ${bodyExcerpt}`}`;
	}
	return reason === "timeout" || reason === "transport" ? `${source} did not answer` : `${source} gave an answer this command cannot read`;
}
