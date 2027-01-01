import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { FormFocusInvalid } from "effect/ui/kit";
import { formRef } from "#ui/core/formRef.ts";

function opensAround(form: Element) {
	for (let around = form.querySelector("[aria-invalid=true]")?.closest("details"); around; around = around.parentElement?.closest("details")) {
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

// After a refused save the focus goes to the first field that is wrong, whose section opens for it, and a form that starts over takes the next entry from its first field.
export const moveFocus = Command.make("Form.moveFocus", { args: { to: Schema.Literals(["first", "wrong"]) }, mode: "switch" }, ({ to }) =>
	to === "wrong"
		? Renderer.Refs.use((refs) => refs.lookup(formRef)).pipe(
				Effect.map(Option.map(opensAround)),
				Effect.andThen(FormFocusInvalid.make({ ref: formRef }).effect),
			)
		: Renderer.Refs.use((refs) => refs.lookup(formRef)).pipe(Effect.map(Option.map(focusFirst)), Effect.as(Component.noop)),
);
