import { ByteSize, Cause, Effect, ErrorReporter, Layer, Option, Schema } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { redactBrowserText } from "@shivaedev/errors/redactBrowserText.ts";
import { BadRequest } from "@shivaedev/errors/taxonomy.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { resolveSession } from "@shivaedev/identity/server/session.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { browserAdmission, browserRateLimiter } from "#browserAdmission.ts";
import { sourceLines } from "#sourceLines.ts";

const BrowserErrorReport = Schema.Struct({
	id: Schema.optional(Schema.String.check(Schema.isUUID())),
	kind: Schema.Literals(["error", "unhandledrejection"]),
	message: Schema.String,
	stack: Schema.optional(Schema.String),
	url: Schema.String,
});

class BrowserError extends Error {
	override readonly name = "BrowserError";
	override readonly [ErrorReporter.severity] = "Error";
}

const receiveReport = Effect.fnUntraced(function* (userId: string | undefined, assets: AssetOptions | undefined) {
	const parsed = yield* HttpServerRequest.schemaBodyJson(BrowserErrorReport).pipe(
		Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.kibibytes(16)),
		Effect.option,
	);
	if (Option.isNone(parsed)) {
		return problemResponse(new BadRequest({ message: "The body is not a browser error report" }));
	}
	const error = new BrowserError(redactBrowserText(parsed.value.message));
	if (parsed.value.stack !== undefined) {
		const stack = redactBrowserText(parsed.value.stack);
		error.stack = assets === undefined ? stack : yield* sourceLines(assets.root, stack);
	}
	const cause = Cause.die(error);
	if (userId !== undefined) {
		yield* Effect.annotateCurrentSpan("user.id", userId);
	}
	yield* Effect.andThen(ErrorReporter.report(cause), Effect.logError("Browser error", cause)).pipe(
		Effect.annotateLogs({
			"browser.kind": parsed.value.kind,
			"url.full": maskedAddress(parsed.value.url),
			...(parsed.value.id === undefined ? {} : { requestId: parsed.value.id }),
			...(userId === undefined ? {} : { "user.id": userId }),
		}),
	);
	return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("Accepted") });
});

// The sign-in page breaks too, so a report needs no session.
const reporter = Effect.fnUntraced(function* (policy: Option.Option<SessionPolicy["Service"]>) {
	if (Option.isNone(policy)) {
		return undefined;
	}
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	const session = yield* resolveSession(headers, "$browserError").pipe(Effect.provideService(SessionPolicy, policy.value));
	return Option.getOrUndefined(session)?.user.id;
});

export function browserErrorRoute(assets: AssetOptions | undefined) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const policy = yield* Effect.serviceOption(SessionPolicy);
			const admission = yield* browserAdmission("errors", 20);
			yield* router.add(
				"POST",
				"/_platform/errors",
				Effect.gen(function* () {
					const refusal = yield* admission;
					return Option.isSome(refusal) ? refusal.value : yield* receiveReport(yield* reporter(policy), assets);
				}).pipe(Effect.catchTag(["AuthUnavailable", "Forbidden"], (error) => Effect.succeed(problemResponse(error)))),
			);
		}),
	).pipe(Layer.provide(browserRateLimiter));
}
