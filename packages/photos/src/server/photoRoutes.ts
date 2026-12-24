import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerRespondable } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { addPhoto } from "#server/addPhoto.ts";
import { type MaySee, showPhoto } from "#server/showPhoto.ts";

const asSessionUser = Effect.fnUntraced(function* <A, E, R>(operation: string, effect: Effect.Effect<A, E, R>) {
	const { headers } = yield* HttpServerRequest.HttpServerRequest;
	return yield* effect.pipe(withSessionUser(headers, operation));
});

export function photoRoutes<E, R>(maySee: MaySee<E, R>) {
	const add = HttpRouter.add(
		"POST",
		PHOTOS_PATH,
		asSessionUser(`POST ${PHOTOS_PATH}`, addPhoto()).pipe(
			Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
			Effect.catchTag(["AuthUnavailable", "BadRequest", "Forbidden", "TooManyRequests", "Unauthorized"], (refused) =>
				Effect.succeed(ProblemDetails.toResponse(problemDetails(refused))),
			),
		),
	);
	const show = HttpRouter.add(
		"GET",
		`${PHOTOS_PATH}/:id`,
		asSessionUser(`GET ${PHOTOS_PATH}`, showPhoto(maySee)).pipe(
			Effect.catchTag(["AuthUnavailable", "Forbidden", "NotFound", "Unauthorized"], (refused) =>
				Effect.succeed(ProblemDetails.toResponse(problemDetails(refused))),
			),
		),
	);
	return Layer.merge(add, show);
}
