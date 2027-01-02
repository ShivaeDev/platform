import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { Html } from "effect/ui/html";
import { opensAround } from "#ui/core/opensAround.ts";

export const rowRef = Html.ref("FormRow", "div");
export const addRowRef = Html.ref("FormAddRow", "button");
export const putBackRef = Html.ref("FormPutBack", "button");

function firstField(row: HTMLElement) {
	return [...row.querySelectorAll<HTMLElement>("input, select, textarea, button")].find((control) => control.closest(".kit-form-row-head") === null);
}

// Somebody who adds a row wants to write in it. Who removes one would otherwise lose their place, because the button they pressed is gone, and hears
// from the button that brings it back what they have done.
export const moveIntoRows = Command.make(
	"Form.moveIntoRows",
	{ args: { path: Schema.String, row: Schema.NullOr(Schema.String) }, mode: "switch" },
	({ path, row }) =>
		Renderer.Refs.use((refs) =>
			Effect.map(
				Effect.all([
					row === null ? Effect.succeedNone : Effect.map(refs.lookup(rowRef.at(row)), Option.flatMapNullishOr(firstField)),
					refs.lookup(putBackRef.at(path)),
					refs.lookup(addRowRef.at(path)),
				]),
				Option.firstSomeOf<HTMLElement>,
			),
		).pipe(
			Effect.map(
				Option.match({
					onNone: () => undefined,
					onSome: (element) => {
						opensAround(element);
						element.focus();
					},
				}),
			),
			Effect.as(Component.noop),
		),
);
