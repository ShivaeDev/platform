import { Effect, Layer } from "effect";
import { HttpRouter } from "effect/http";
import { problemResponse } from "@shivaedev/errors/problemResponse.ts";
import { httpRoute } from "@shivaedev/identity/server/httpRoute.ts";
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
	return Layer.merge(
		httpRoute("PUT", `${PHOTOS_PATH}/:id`, "signedIn", addPhoto()),
		// Who may see a photo is decided for each one, so it is no httpRoute.
		HttpRouter.add(
			"GET",
			`${PHOTOS_PATH}/:id`,
			showPhoto(maySee, forEverybody).pipe(
				Effect.catchTag(["AuthUnavailable", "Forbidden", "NotFound"], (refused) => Effect.succeed(problemResponse(refused))),
			),
		),
	);
}
