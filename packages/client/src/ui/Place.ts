import { Schema } from "effect";
import type { Router } from "effect/ui";

// Where somebody is: the route of their address and the address itself, which a sign-in brings them back to.
export const Place = Schema.Struct({ route: Schema.Any, url: Schema.String });

export function placeOf({ hash, route, url }: Router.Location): typeof Place.Type {
	return { route, url: `${url}${hash}` };
}
