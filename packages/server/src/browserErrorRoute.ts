import { ByteSize, Cause, Effect, ErrorReporter, Layer, Option, Schema } from "effect";
import { HttpIncomingMessage, HttpRouter, HttpServerRequest, HttpServerResponse } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { maskedAddress } from "@shivaedev/errors/maskedPath.ts";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { redactBrowserText } from "@shivaedev/errors/redactBrowserText.ts";
import { BadRequest, isAuthUnavailable, isForbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { resolveSession } from "@shivaedev/identity/server/session.ts";
import { browserAdmission, browserRateLimiter } from "#browserAdmission.ts";

const BrowserErrorReport = Schema.Struct({
	kind: Schema.Literals(["error", "unhandledrejection"]),
	message: Schema.String,
	stack: Schema.optional(Schema.String),
	url: Schema.String,
});

export interface BrowserErrorOptions {
	readonly includeUserId?: boolean;
	readonly log?: boolean;
	readonly requireSession?: boolean;
}

class BrowserError extends Error {
	override readonly name = "BrowserError";
	override readonly [ErrorReporter.severity] = "Error";
}

const receiveReport = Effect.fnUntraced(function* (options: BrowserErrorOptions, userId?: string) {
	const parsed = yield* HttpServerRequest.schemaBodyJson(BrowserErrorReport).pipe(
		Effect.provideService(HttpIncomingMessage.MaxBodySize, ByteSize.kibibytes(16)),
		Effect.option,
	);
	if (Option.isNone(parsed)) {
		return ProblemDetails.toResponse(problemDetails(new BadRequest({ message: "The body is not a browser error report" })));
	}
	const error = new BrowserError(redactBrowserText(parsed.value.message));
	if (parsed.value.stack !== undefined) {
		error.stack = redactBrowserText(parsed.value.stack);
	}
	const cause = Cause.die(error);
	if (userId !== undefined) {
		yield* Effect.annotateCurrentSpan("user.id", userId);
	}
	yield* Effect.gen(function* () {
		yield* ErrorReporter.report(cause);
		if (options.log) {
			yield* Effect.logError("Browser error", cause);
		}
	}).pipe(
		Effect.annotateLogs({
			"browser.kind": parsed.value.kind,
			"url.full": maskedAddress(parsed.value.url),
			...(userId === undefined ? {} : { "user.id": userId }),
		}),
	);
	return HttpServerResponse.empty({ status: HttpStatus.fromLiteral("Accepted") });
});

export function browserErrorRoute(options: BrowserErrorOptions = {}) {
	return HttpRouter.use((router) =>
		Effect.gen(function* () {
			const policy = yield* Effect.serviceOption(SessionPolicy);
			const receiveForSession = Effect.fnUntraced(function* () {
				if (!(options.requireSession || options.includeUserId)) {
					return yield* receiveReport(options);
				}
				const request = yield* HttpServerRequest.HttpServerRequest;
				const session = yield* Option.match(policy, {
					onNone: () => Effect.succeed(Option.none()),
					onSome: (configured) => resolveSession(request.headers, "$browserError").pipe(Effect.provideService(SessionPolicy, configured)),
				});
				if (options.requireSession && Option.isNone(session)) {
					return ProblemDetails.toResponse(problemDetails(new Unauthorized({ message: "Sign in to report browser errors" })));
				}
				return yield* receiveReport(
					options,
					options.includeUserId ? Option.getOrUndefined(Option.map(session, (current) => current.user.id)) : undefined,
				);
			});

			const admission = yield* browserAdmission("errors", 20);
			yield* router.add(
				"POST",
				"/_platform/errors",
				Effect.gen(function* () {
					const refusal = yield* admission;
					if (Option.isSome(refusal)) {
						return refusal.value;
					}
					return yield* receiveForSession();
				}).pipe(
					Effect.catchIf(isAuthUnavailable, (error) => Effect.succeed(ProblemDetails.toResponse(problemDetails(error)))),
					Effect.catchIf(isForbidden, (error) => Effect.succeed(ProblemDetails.toResponse(problemDetails(error)))),
				),
			);
		}),
	).pipe(Layer.provide(browserRateLimiter));
}
