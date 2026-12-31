import { type Layer, Schema } from "effect";
import { BrowserHost, Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { Button } from "#Button.ts";
import { ButtonLink } from "#ButtonLink.ts";
import { Card } from "#Card.ts";
import { Checkbox } from "#Checkbox.ts";
import { Choices } from "#Choices.ts";
import { Confirm } from "#Confirm.ts";
import { Dialog } from "#Dialog.ts";
import { EmptyState } from "#EmptyState.ts";
import { Failure } from "#Failure.ts";
import { Field } from "#Field.ts";
import { IconButton } from "#IconButton.ts";
import { Input } from "#Input.ts";
import { Menu } from "#Menu.ts";
import { Sheet } from "#Sheet.ts";
import { Tabs } from "#Tabs.ts";
import { Tooltip } from "#Tooltip.ts";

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
			// @ts-expect-error A dialog has a title.
			Dialog(h, { children: () => [], onClose: undefined, open: true }),
			// @ts-expect-error A sheet can be closed.
			Sheet(h, { children: () => [], open: true, title: "Lists" }),
			// @ts-expect-error A question says what happens.
			Confirm(h, { confirm: "Delete it", onCancel: undefined, onConfirm: undefined, open: true, title: "Delete?" }),
			// @ts-expect-error A menu opens from a button.
			Menu(h, { button: h.div("More"), sections: [] }),
			// @ts-expect-error A failure says what went wrong.
			Failure(h, { heading: "Notes" }),
			// @ts-expect-error An empty place says what belongs there.
			EmptyState(h, { title: "No notes" }),
			// @ts-expect-error A row of tabs says what it switches.
			Tabs(h, { onSelect: () => undefined, tabs: [], value: "mine" }),
			// @ts-expect-error The keyboard cannot reach what a tooltip is about.
			Tooltip(h, { button: h.span("Map"), words: "Every place" }),
		),
});

const Right = Html.component({ message: Schema.Never, model: Schema.Null, name: "Right" }).make({
	...parts,
	view: (h) =>
		h.main(
			Field(h, { control: Input(h), label: "Title", name: "title" }),
			Card(h, { title: "Plan" }).children("Free"),
			Card(h, { action: Button(h).children("Change"), title: "Price" }),
			Menu(h, { button: Tooltip(h, { button: Button(h).children("More"), words: "What else" }), sections: [] }),
			Tooltip(h, { button: ButtonLink(h).attr("href", "/map").children("Map"), words: "Every place" }),
		),
});

// What a control is given decides what the page needs, and none of these needs a service.
expectTypeOf(BrowserHost.mount(Right, {}, document.body)).toEqualTypeOf<Layer.Layer<never>>();
