import { Schema } from "effect";
import type { Router } from "effect/ui";
import type { Routes } from "#ui/resolvable.ts";

// Where somebody is: the route of their address and the address itself, which a sign-in brings them back to.
export const Place = Schema.Struct({ route: Schema.Any, url: Schema.String, visit: Schema.Int });

export function placeOf({ hash, route, url }: Router.Location): typeof Place.Type {
	return { route, url: `${url}${hash}`, visit: 0 };
}

// The router says again where somebody is who follows a link to the page they are on. A page that changes its own search goes nowhere.
export function arrivedAt(
	routes: Routes,
	from: typeof Place.Type,
	{ inPlace, place }: { readonly inPlace: boolean; readonly place: typeof Place.Type },
) {
	const stays = inPlace && place.url !== from.url && routes.printPath(place.route) === routes.printPath(from.route);
	return { ...place, visit: from.visit + (stays ? 0 : 1) };
}
