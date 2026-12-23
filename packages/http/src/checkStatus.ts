import { DateTime, Effect, Option, Schema } from "effect";
import type { HttpClientResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { BODY_EXCERPT_BYTES, readBodyExcerpt } from "#bodyExcerpt.ts";
import {
	RemoteForbidden,
	RemoteGone,
	RemoteHttpError,
	RemoteNotFound,
	RemoteRateLimited,
	type RemoteStatusError,
	RemoteUnauthorized,
} from "#errors.ts";
import { parseRetryAfter } from "#parseRetryAfter.ts";

export interface StatusOptions {
	readonly errorSchema?: Schema.ConstraintDecoder<unknown> | undefined;
	readonly excerptBytes?: number | undefined;
	readonly url?: string | undefined;
}

function failureUrl(requestUrl: string, label: string | undefined) {
	if (label !== undefined) {
		return label;
	}
	const url = new URL(requestUrl);
	return `${url.origin}${url.pathname}`;
}

// Decoding reads the bounded excerpt rather than the body, so an error body never holds more than the excerpt.
function decodeExcerpt(schema: StatusOptions["errorSchema"], excerpt: string | undefined) {
	return schema === undefined || excerpt === undefined
		? undefined
		: Option.getOrUndefined(Schema.decodeUnknownOption(Schema.fromJsonString(schema))(excerpt));
}

export const checkStatus = Effect.fnUntraced(function* (response: HttpClientResponse.HttpClientResponse, options: StatusOptions = {}) {
	const { status, request } = response;
	if (status >= HttpStatus.fromLiteral("OK") && status < HttpStatus.fromLiteral("MultipleChoices")) {
		return response;
	}
	const now = yield* DateTime.now;
	const bodyExcerpt = yield* readBodyExcerpt(response, options.excerptBytes ?? BODY_EXCERPT_BYTES);
	const errorBody = decodeExcerpt(options.errorSchema, bodyExcerpt);
	const fields = {
		method: request.method,
		status,
		url: failureUrl(request.url, options.url),
		...(bodyExcerpt === undefined ? {} : { bodyExcerpt }),
		...(errorBody === undefined ? {} : { errorBody }),
	};
	let error: RemoteStatusError;
	switch (status) {
		case HttpStatus.fromLiteral("Unauthorized"):
			error = new RemoteUnauthorized(fields);
			break;
		case HttpStatus.fromLiteral("Forbidden"):
			error = new RemoteForbidden(fields);
			break;
		case HttpStatus.fromLiteral("NotFound"):
			error = new RemoteNotFound(fields);
			break;
		case HttpStatus.fromLiteral("Gone"):
			error = new RemoteGone(fields);
			break;
		default: {
			const header = response.headers["retry-after"];
			if (status === HttpStatus.fromLiteral("TooManyRequests") || (status === HttpStatus.fromLiteral("ServiceUnavailable") && header !== undefined)) {
				const retryAfter = parseRetryAfter(header, now);
				error = new RemoteRateLimited({ ...fields, ...(retryAfter === undefined ? {} : { retryAfter }) });
			} else {
				error = new RemoteHttpError(fields);
			}
		}
	}
	return yield* Effect.fail(error);
});
