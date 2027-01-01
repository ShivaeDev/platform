import { Effect } from "effect";

// Effect's combobox takes every Escape while something is chosen, also when its list is closed. Says it again from the box around the field, so
// the dialog or popover around it hears it.
export const escapesAround = Effect.sync(() => {
	document.activeElement?.parentElement?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }));
});
