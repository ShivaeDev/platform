import { Schema } from "effect";
import { parsedUrl } from "#parsedUrl.ts";

const answer = {
	bodyExcerpt: Schema.optionalKey(Schema.String),
	errorBody: Schema.optionalKey(Schema.Unknown),
	method: Schema.String,
	status: Schema.Number,
	url: Schema.String,
};

function describe(answered: { readonly bodyExcerpt?: string; readonly method: string; readonly status: number; readonly url: string }): string {
	const url = parsedUrl(answered.url);
	const call = `HTTP ${answered.status}: ${answered.method} ${url === undefined ? answered.url : `${url.host}${url.pathname}`}`;
	return answered.bodyExcerpt === undefined ? call : `${call}: ${answered.bodyExcerpt}`;
}

// The host answers a retryable failure as an outage and any other as an unexpected error, so what the API said stays on the server.
export function isOutageStatus(status: number): boolean {
	return status === 429 || status >= 500;
}

export class RemoteUnauthorized extends Schema.TaggedError<RemoteUnauthorized>()("RemoteUnauthorized", answer) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}
export class RemoteForbidden extends Schema.TaggedError<RemoteForbidden>()("RemoteForbidden", answer) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}
export class RemoteNotFound extends Schema.TaggedError<RemoteNotFound>()("RemoteNotFound", answer) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}
export class RemoteGone extends Schema.TaggedError<RemoteGone>()("RemoteGone", answer) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}
export class RemoteRateLimited extends Schema.TaggedError<RemoteRateLimited>()("RemoteRateLimited", {
	...answer,
	retryAfter: Schema.optionalKey(Schema.DateTimeUtc),
}) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}
export class RemoteHttpError extends Schema.TaggedError<RemoteHttpError>()("RemoteHttpError", answer) {
	get isRetryable(): boolean {
		return isOutageStatus(this.status);
	}
	override get message(): string {
		return describe(this);
	}
}

const RemoteStatusError = Schema.Union([RemoteUnauthorized, RemoteForbidden, RemoteNotFound, RemoteGone, RemoteRateLimited, RemoteHttpError]);
export type RemoteStatusError = typeof RemoteStatusError.Type;
export const isRemoteStatusError = Schema.is(RemoteStatusError);

export class ResponseBodyTooLarge extends Schema.TaggedError<ResponseBodyTooLarge>()("ResponseBodyTooLarge", {
	limit: Schema.Number,
}) {}
