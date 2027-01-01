import { Schema } from "effect";
import { Component } from "effect/ui";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { Arrived } from "#ui/Arrived.ts";

type Opens = (href: string, session: RememberedSession | null) => boolean;

const IsAt = Schema.declare((value): value is (path: string, href: string) => boolean => typeof value === "function");
const Opens = Schema.declare((value): value is Opens => typeof value === "function");

const Place = Schema.Struct({
	href: Schema.String,
	isAt: IsAt,
	next: Schema.Struct({ href: Schema.String, path: Schema.String, route: Schema.Any }),
	opens: Opens,
	path: Schema.String,
	route: Schema.Any,
	session: Schema.NullOr(RememberedSession),
	// Another one each time somebody goes somewhere, also to where they are, so that a menu closes once they have chosen.
	visit: Schema.Int,
});
export type Place = typeof Place.Type;

export interface Places {
	readonly isAt: (path: string, href: string) => boolean;
	readonly opens: Opens;
}

// Where somebody is, for whatever shows it, such as a menu. While the next page is on its way that is still the page before it, and `next`
// is where they are going.
export const Here = Component.define({
	message: Schema.Never,
	model: Schema.Null,
	name: "Here",
	props: Place,
	reads: { arrived: Arrived },
	shares: { schema: Place, value: ({ props, reads }) => ({ ...props, ...reads.arrived }) },
}).make({ init: () => null, update: ($) => $.model });

type Going = Pick<Place, "href" | "path" | "route" | "session" | "visit">;

export function hereAt({ isAt, opens }: Places) {
	return {
		props: ({ href, path, route, session, visit }: Going) => ({ href, isAt, next: { href, path, route }, opens, path, route, session, visit }),
		provider: Here,
	};
}
