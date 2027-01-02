import { Effect, Option } from "effect";
import { Command, Renderer } from "effect/ui";
import { FormMessage } from "#ui/core/FormMessage.ts";
import { formRef } from "#ui/core/formRef.ts";

function halfTypedIn(form: unknown) {
	const boxes = typeof HTMLFormElement !== "undefined" && form instanceof HTMLFormElement ? [...form.querySelectorAll("input")] : [];
	const half = boxes.find(({ type, validity }) => validity.badInput && type !== "number");
	return half === undefined ? null : { field: half.name, message: half.type === "time" ? "Finish the time" : "Finish the date" };
}

// It looks at the form as it is drawn after the last change, so what is saved after it is what stands there.
// The browser hands out a date only when all of it is typed, so a half typed one looks empty to the form and would be saved as no date.
export const findHalfTyped = Command.make("Form.findHalfTyped", {}, () =>
	Renderer.Refs.use((refs) => refs.lookup(formRef)).pipe(
		Effect.map((form) => FormMessage.Checked({ half: Option.match(form, { onNone: () => null, onSome: halfTypedIn }) })),
	),
);
