import { Effect } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import type { Permission } from "@shivaedev/access/permission.ts";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { isRequestRejection, isServerFailure, type RequestRejection, type ServerFailure } from "@shivaedev/errors/taxonomy.ts";
import type { SignedIn } from "#identity.ts";
import { failuresLogged } from "#server/http-route/failuresLogged.ts";
import type { Fits, SayWho } from "#server/http-route/who.ts";
import { withSafeHeaders } from "#server/http-route/withSafeHeaders.ts";
import { requirePermission } from "#server/requirePermission.ts";
import type { SessionPolicy } from "#server/SessionPolicy.ts";
import { withSessionUser } from "#server/session.ts";

// A link from another site carries the cookie and no Origin, so a route that also answered GET could be started by it. The host answers OPTIONS.
type Method = Exclude<Parameters<typeof HttpRouter.add>[0], "*" | "OPTIONS">;
type Handler<E, R> = Parameters<typeof HttpRouter.add<E, R>>[2];
type Answered = RequestRejection | ServerFailure;
type Route<TWho, E, R> = ReturnType<typeof HttpRouter.add<Exclude<E, Answered>, "anybody" extends TWho ? R : Exclude<R, SignedIn> | SessionPolicy>>;

function isAnswered(error: unknown): error is Answered {
	return isRequestRejection(error) || isServerFailure(error);
}

export function httpRoute<const TWho, E = never, R = never>(
	method: Method,
	path: HttpRouter.PathInput,
	who: Fits<TWho, R>,
	handler: Handler<E, R>,
): Route<TWho, E, R>;
export function httpRoute(method: Method, path: HttpRouter.PathInput, who: SayWho): never;
export function httpRoute(
	method: Method,
	path: HttpRouter.PathInput,
	who: Permission | string,
	handler: Handler<unknown, unknown> = HttpServerResponse.empty(),
): unknown {
	const handled = failuresLogged(HttpRouter.route(method, path, handler).handler);
	return HttpRouter.add(method, path, ({ headers }) => {
		const permitted = typeof who === "string" ? handled : Effect.andThen(requirePermission(who), handled);
		const admitted = who === "anybody" ? handled : permitted.pipe(withSessionUser(headers, `${method} ${path}`));
		return withSafeHeaders(Effect.catchIf(admitted, isAnswered, (refused) => Effect.succeed(problemResponse(refused))));
	});
}
