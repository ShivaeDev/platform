import { Effect, Layer } from "effect";
import { type Headers, HttpRouter, HttpServerRequest, HttpServerRespondable, type HttpServerResponse } from "effect/http";
import * as ProblemDetails from "effect/http/ProblemDetails";
import { problemDetails } from "@shivaedev/errors/problemDetails.ts";
import type { AuthUnavailable, Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { withOptionalIdentity, withSessionUser } from "@shivaedev/identity/server/session.ts";
import { PHOTOS_PATH } from "#photosPath.ts";
import { addPhoto } from "#server/addPhoto.ts";
import { gone, type MaySee, showPhoto } from "#server/showPhoto.ts";

const SHOW = `GET ${PHOTOS_PATH}`;

// The rule may count on somebody who is signed in, so a visitor never reaches it.
export function photoRoutes<E, R>(maySee: MaySee<E, R>) {
	return routes((headers) =>
		showPhoto(maySee).pipe(
			withSessionUser(headers, SHOW),
			Effect.catchTag("Unauthorized", () => gone),
		),
	);
}

export function photoRoutesForVisitors<E, R>(maySee: MaySee<E, R>) {
	return routes((headers) => showPhoto(maySee).pipe(withOptionalIdentity(headers, SHOW)));
}

type ShowFailure = AuthUnavailable | Effect.Error<ReturnType<typeof showPhoto>> | Forbidden;

function routes<R>(show: (headers: Headers.Headers) => Effect.Effect<HttpServerResponse.HttpServerResponse, ShowFailure, R>) {
	const adding = HttpRouter.add(
		"POST",
		PHOTOS_PATH,
		Effect.flatMap(HttpServerRequest.HttpServerRequest, ({ headers }) => addPhoto().pipe(withSessionUser(headers, `POST ${PHOTOS_PATH}`))).pipe(
			Effect.catchTag("RequestBodyTooLarge", (error) => HttpServerRespondable.toResponse(error)),
			Effect.catchTag(["AuthUnavailable", "BadRequest", "Forbidden", "TooManyRequests", "Unauthorized"], (refused) =>
				Effect.succeed(ProblemDetails.toResponse(problemDetails(refused))),
			),
		),
	);
	const showing = HttpRouter.add(
		"GET",
		`${PHOTOS_PATH}/:id`,
		Effect.flatMap(HttpServerRequest.HttpServerRequest, ({ headers }) => show(headers)).pipe(
			Effect.catchTag(["AuthUnavailable", "Forbidden", "NotFound"], (refused) => Effect.succeed(ProblemDetails.toResponse(problemDetails(refused)))),
		),
	);
	return Layer.merge(adding, showing);
}
