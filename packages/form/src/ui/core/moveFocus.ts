import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { FormFocusInvalid } from "effect/ui/kit";
import { formRef } from "#ui/core/formRef.ts";

function wrongIn(form: Element) {
	return form.querySelector<HTMLElement>('[aria-invalid="true"], [data-wrong]');
}

function opensAround(form: Element) {
	for (let around = wrongIn(form)?.closest("details"); around; around = around.parentElement?.closest("details")) {
		around.open = true;
	}
}

// On a phone this would open the keyboard, so there the focus stays.
function focusFirst(form: unknown) {
	if (typeof HTMLElement === "undefined" || !(form instanceof HTMLElement)) {
		return;
	}
	const { activeElement, body } = document;
	const isHere = activeElement === body || form.contains(activeElement);
	if (!(isHere && window.matchMedia("(pointer: fine)").matches)) {
		return;
	}
	const boxes = [...form.querySelectorAll<HTMLInputElement>("input, textarea")];
	const [first] = boxes;
	const picked = first?.type === "radio" ? boxes.find(({ checked, name }) => checked && name === first.name) : undefined;
	(picked ?? first)?.focus();
}

// A group that cannot say itself that it is wrong, such as a calendar or a picker of the app's own, gets the focus where Tab leads to in a grid,
// or else on its first control. Words about a file take it themselves.
function focusWrongGroup(form: Element) {
	const first = wrongIn(form);
	const group = first?.matches("[data-wrong]:not(:has([aria-invalid]))") === true ? first : null;
	const control =
		(group?.matches("[tabindex]") === true ? group : null)
		?? group?.querySelector<HTMLElement>('[role="grid"] [tabindex="0"]')
		?? group?.querySelector<HTMLElement>("button, input, textarea, select")
		?? null;
	control?.focus();
	return control !== null;
}

const PLACES = { save: "button[type=submit]", whose: "[data-asks-whose]" };

function focusOn(place: string) {
	return (form: Element) => form.querySelector<HTMLElement>(place)?.focus();
}

const drawnForm = Renderer.Refs.use((refs) => refs.lookup(formRef));

export const moveFocus = Command.make(
	"Form.moveFocus",
	{ args: { to: Schema.Literals(["first", "save", "whose", "wrong"]) }, mode: "switch" },
	({ to }) =>
		to === "wrong"
			? drawnForm.pipe(
					Effect.tap((form) => Effect.sync(() => Option.map(form, opensAround))),
					Effect.flatMap((form) =>
						Option.exists(form, focusWrongGroup) ? Effect.succeed(Component.noop) : FormFocusInvalid.make({ ref: formRef }).effect,
					),
				)
			: drawnForm.pipe(Effect.map(Option.map(to === "first" ? focusFirst : focusOn(PLACES[to]))), Effect.as(Component.noop)),
);
