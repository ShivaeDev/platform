import { type Layer, Schema } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { Button } from "#Button.ts";
import { Card } from "#Card.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choices } from "#Choices.ts";
import { Field } from "#Field.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";

const parts = { init: () => null, update: () => null };

export const Wrong = Html.component({ message: Schema.Never, model: Schema.Null, name: "Wrong" }).make({
	...parts,
	view: (h) =>
		h.main(
			// @ts-expect-error A button that only shows an icon says what it does.
			IconButton(h),
			// @ts-expect-error A box says what it is for.
			Checkbox(h),
			// @ts-expect-error A group says what is chosen.
			Choices(h, { name: "size" }),
			// @ts-expect-error A field has a label.
			Field(h, { control: Input(h), name: "title" }),
			// @ts-expect-error A field holds something to type or choose.
			Field(h, { control: Button(h), label: "Title", name: "title" }),
			// @ts-expect-error A card has a title.
			Card(h, { description: "What you pay" }),
			// @ts-expect-error There is no such look.
			Button(h, { variant: "primary" }),
		),
});

const Right = Html.component({ message: Schema.Never, model: Schema.Null, name: "Right" }).make({
	...parts,
	view: (h) =>
		h.main(
			Field(h, { control: Input(h), label: "Title", name: "title" }),
			Card(h, { title: "Plan" }).children("Free"),
			Card(h, { action: Button(h).children("Change"), title: "Price" }),
		),
});

// What a control is given decides what the page needs, and none of these needs a service.
expectTypeOf(BrowserHost.mount(Right, {}, document.body)).toEqualTypeOf<Layer.Layer<never>>();
