import type { Html } from "effect/ui/html";

interface TextFieldOptions<Msg> {
	readonly id: string;
	readonly label: string;
	readonly onInput: (value: string) => Msg;
	readonly value: string;
}

export function textField<Msg>(h: Html.H<Msg>, { id, label, onInput, value }: TextFieldOptions<Msg>) {
	return h.p(
		h.label.attr("for", id).children(label),
		h.input
			.attr("id", id)
			.value(value)
			.on("input", (event) => onInput(event.value)),
	);
}
