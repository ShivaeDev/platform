import { Effect } from "effect";
import { HttpClient } from "effect/http";
import { checkStatus, type StatusOptions } from "#checkStatus.ts";
import type { RemoteStatusError } from "#errors.ts";

export function filterStatus<E, R>(
	client: HttpClient.HttpClient.With<E, R>,
	options: StatusOptions = {},
): HttpClient.HttpClient.With<E | RemoteStatusError, R> {
	return HttpClient.transformResponse(
		client,
		Effect.flatMap((response) => checkStatus(response, options)),
	);
}
