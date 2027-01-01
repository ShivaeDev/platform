import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { FormFocusInvalid } from "effect/ui/kit";
import { formRef } from "#ui/core/formRef.ts";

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

// A group that cannot say itself that it is wrong, such as a picker of the app's own, gets the focus on its first control.
function focusWrongGroup(form: unknown) {
	if (typeof HTMLElement === "undefined" || !(form instanceof HTMLElement)) {
		return false;
	}
	const first = form.querySelector('[aria-invalid="true"], fieldset[data-wrong]');
	const control =
		first?.matches("[data-wrong]:not(:has([aria-invalid]))") === true ? first.querySelector<HTMLElement>("button, input, textarea, select") : null;
	control?.focus();
	return control !== null;
}

const drawnForm = Renderer.Refs.use((refs) => refs.lookup(formRef));

export const moveFocus = Command.make("Form.moveFocus", { args: { to: Schema.Literals(["first", "wrong"]) }, mode: "switch" }, ({ to }) =>
	to === "wrong"
		? Effect.flatMap(drawnForm, (form) =>
				Option.exists(form, focusWrongGroup) ? Effect.succeed(Component.noop) : FormFocusInvalid.make({ ref: formRef }).effect,
			)
		: drawnForm.pipe(Effect.map(Option.map(focusFirst)), Effect.as(Component.noop)),
);
