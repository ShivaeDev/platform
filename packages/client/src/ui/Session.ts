import { Schema } from "effect";
import { Component } from "effect/ui";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";

// Who is signed in, for any component of a person's page that lists it in `reads`. On a page for anybody it is nobody at first, and there
// `checksSession` stands for the part having asked.
export const Session = Component.define({
	message: Schema.Never,
	model: Schema.Null,
	name: "Session",
	props: Schema.Struct({ session: Schema.NullOr(RememberedSession) }),
	shares: { schema: RememberedSession, value: ({ props }) => trusted<RememberedSession>(props.session) },
}).make({ init: () => null, update: ($) => $.model });
