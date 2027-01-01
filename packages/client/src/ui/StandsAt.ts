import { Schema } from "effect";
import { Component } from "effect/ui";

// The address of the page that a part stands in. Around the pages, as in the menu, there is none.
export const StandsAt = Component.define({
	message: Schema.Never,
	model: Schema.Null,
	name: "StandsAt",
	props: Schema.Struct({ href: Schema.String }),
	shares: { schema: Schema.String, value: ({ props }) => props.href },
}).make({ init: () => null, update: ($) => $.model });
