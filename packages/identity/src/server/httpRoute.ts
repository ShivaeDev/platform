import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { isRequestRejection, isServerFailure, type RequestRejection, type ServerFailure } from "@shivaedev/errors/taxonomy.ts";
import type { SignedIn } from "#identity.ts";
import { explained } from "#server/http-route/explained.ts";
import { paramsOf } from "#server/http-route/paramsOf.ts";
import { safely } from "#server/http-route/safely.ts";
import type { AskItself, Fits, NotAnybody, SayWho, Who } from "#server/http-route/who.ts";
import { requirePermission } from "#server/requirePermission.ts";
import type { SessionPolicy } from "#server/SessionPolicy.ts";
import { withSessionUser } from "#server/session.ts";

// The host answers every preflight itself. A route for every method would let a link from another site, which carries the cookie and no
// Origin, start what only a POST should.
type Method = Exclude<Parameters<typeof HttpRouter.add>[0], "*" | "OPTIONS">;
type Handler<E, R> = Parameters<typeof HttpRouter.add<E, R>>[2];
type Answered = RequestRejection | ServerFailure;
type Route<TWho, E, R> = ReturnType<typeof HttpRouter.add<Exclude<E, Answered>, "anybody" extends TWho ? R : Exclude<R, SignedIn> | SessionPolicy>>;

function isAnswered(error: unknown): error is Answered {
	return isRequestRejection(error) || isServerFailure(error);
}

// Every route of an app says who may call it: whoever is signed in, whoever has a permission, or anybody.
export function httpRoute<const TWho extends Who, E = never, R = never>(
	method: Method,
	path: HttpRouter.PathInput,
	who: Fits<TWho, R>,
	handler: Handler<E, R>,
): Route<TWho, E, R>;
export function httpRoute(method: Method, path: HttpRouter.PathInput, who: SayWho): never;
export function httpRoute(
	method: Method,
	path: HttpRouter.PathInput,
	who: AskItself | NotAnybody | SayWho | Who,
	handler: Handler<unknown, unknown> = HttpServerResponse.empty(),
): unknown {
	const handles = explained(HttpRouter.route(method, path, handler).handler);
	return HttpRouter.add(
		method,
		path,
		({ headers }) => {
			const permitted = typeof who === "string" ? handles : Effect.andThen(requirePermission(who), handles);
			const admitted = who === "anybody" ? handles : permitted.pipe(withSessionUser(headers, `${method} ${path}`));
			return safely(Effect.catchIf(admitted, isAnswered, (refused) => Effect.succeed(problemResponse(refused))));
		},
		{ redactedParams: paramsOf(path) },
	);
}
