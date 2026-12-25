import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerRequest, HttpServerRespondable } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import { withSessionUser } from "@shivaedev/identity/server/session.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { addPhoto } from "#server/addPhoto.ts";
import { type MaySee, showPhoto } from "#server/showPhoto.ts";

interface PhotoRouteOptions<E, R> {
	// Which photos a visitor sees too, such as those of a public page. Without it, none.
	readonly forEverybody?: MaySee<E, R>;
}

function nobody() {
	return Effect.succeed(false);
}

export function photoRoutes<E, R, EOpen = never, ROpen = never>(
	maySee: MaySee<E, R>,
	{ forEverybody = nobody }: PhotoRouteOptions<EOpen, ROpen> = {},
) {
	const add = HttpRouter.add(
		"POST",
		PHOTOS_PATH,
		Effect.flatMap(HttpServerRequest.HttpServerRequest, ({ headers }) => addPhoto().pipe(withSessionUser(headers, `POST ${PHOTOS_PATH}`))).pipe(
			Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
			Effect.catchTag(["AuthUnavailable", "BadRequest", "Forbidden", "TooManyRequests", "Unauthorized"], (refused) =>
				Effect.succeed(ProblemDetails.toResponse(problemDetails(refused))),
			),
		),
	);
	const show = HttpRouter.add(
		"GET",
		`${PHOTOS_PATH}/:id`,
		showPhoto(maySee, forEverybody).pipe(
			Effect.catchTag(["AuthUnavailable", "Forbidden", "NotFound"], (refused) => Effect.succeed(ProblemDetails.toResponse(problemDetails(refused)))),
		),
	);
	return Layer.merge(add, show);
}
