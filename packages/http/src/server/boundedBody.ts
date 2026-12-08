import { Effect, Schema } from "effect";
import { HttpIncomingMessage, HttpServerRequest, HttpServerRespondable } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { PayloadTooLarge } from "@shivaedev/errors/taxonomy.ts";

// The one request body limit a host applies when its configuration sets none, shared so hosts cannot drift.
export const DEFAULT_MAX_BODY_SIZE = 1024 * 1024;

export class RequestBodyTooLarge
	extends Schema.TaggedError<RequestBodyTooLarge>()("RequestBodyTooLarge", { limit: Schema.Number })
	implements HttpServerRespondable.Respondable
{
	[HttpServerRespondable.symbol]() {
		return Effect.succeed(
			ProblemDetails.toResponse(problemDetails(new PayloadTooLarge({ message: `Request bodies are limited to ${this.limit} bytes` }))),
		);
	}
}

export const readBoundedBody = Effect.fnUntraced(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const maxBodySize = yield* HttpIncomingMessage.MaxBodySize;
	if (maxBodySize === undefined) {
		return yield* new RequestBodyTooLarge({ limit: 0 });
	}
	const limit = Number(maxBodySize);
	const length = request.headers["content-length"];
	if (length !== undefined && BigInt(length) > maxBodySize) {
		return yield* new RequestBodyTooLarge({ limit });
	}
	return yield* request.arrayBuffer.pipe(
		Effect.catchIf(
			(error) => error.reason._tag === "RequestParseError" && error.reason.reason === "BodyTooLarge",
			() => new RequestBodyTooLarge({ limit }),
		),
	);
});
