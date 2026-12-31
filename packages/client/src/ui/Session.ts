import { Schema } from "effect";
import { Component } from "effect/ui";
import { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";

// Who is signed in, for any component of a person's page that lists it in `reads`.
export const Session = Component.define({
	message: Schema.Never,
	model: Schema.Null,
	name: "Session",
	props: Schema.Struct({ session: RememberedSession }),
	shares: { schema: RememberedSession, value: ({ props }) => props.session },
}).make({ init: () => null, update: ($) => $.model });
