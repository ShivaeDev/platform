import { Effect, Option, Schema } from "effect";
import { Command, Component, Renderer } from "effect/ui";
import { FormFocusInvalid } from "effect/ui/kit";

// After a refused save the focus goes to the first field that is wrong, and a form that starts over takes the next entry from its first field.
export const MoveFocus: Command.Factory<{ readonly ref: Renderer.Ref<HTMLFormElement>; readonly to: "first" | "wrong" }, Component.Noop> =
	Command.make("Form.moveFocus", { args: { ref: Renderer.Ref, to: Schema.Literals(["first", "wrong"]) }, mode: "switch" }, ({ ref, to }) =>
		to === "wrong" ? FormFocusInvalid.make({ ref }).effect : first(ref),
	);

function first(ref: Renderer.Ref<HTMLFormElement>) {
	return Renderer.Refs.use((refs) => refs.lookup(ref)).pipe(
		Effect.map(Option.map((form) => typeof HTMLElement !== "undefined" && form instanceof HTMLElement && focusFirst(form))),
		Effect.as(Component.noop),
	);
}

// On a phone this would open the keyboard, so there the focus stays.
function focusFirst(form: HTMLElement) {
	const { activeElement, body } = document;
	const here = activeElement === body || form.contains(activeElement);
	if (!here || !window.matchMedia("(pointer: fine)").matches) {
		return;
	}
	const boxes = [...form.querySelectorAll<HTMLInputElement>("input, textarea")];
	const [first] = boxes;
	const checked = first?.type === "radio" ? boxes.find(({ checked: on, name }) => on && name === first.name) : undefined;
	(checked ?? first)?.focus();
}
