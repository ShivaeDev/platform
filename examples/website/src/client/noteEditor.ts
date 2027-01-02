import type { Html } from "effect/ui/html";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { form } from "@shivaedev/form/ui/form.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { focusOnMount } from "#client/focusOnMount.ts";
import type { Visitor } from "#generated/modules/chalk/Visitor.ts";
import type { Placement } from "#modules/chalk/shapes.ts";

interface Messages<M> {
	readonly onClose: M;
	readonly onSaved: (saved: { readonly id: number; readonly savesLeft: number }) => M;
}

// The small form that opens where a visitor taps the page, to write a text in chalk there. Others see the text only once it is saved. `x` and `y` are
// thousandths of the sheet's width and height.
export function noteEditor(visitor: ContractClient<typeof Visitor>) {
	const TextForm = form(visitor.writeText, (fields, { save }) => [
		fields.text("What you write", { enter: "saves", label: "hidden", placeholder: "Write something" }),
		save("Put it up"),
	]);
	return <M>(h: Html.H<M>, { colour, sheet, x, y }: typeof Placement.Type, { onClose, onSaved }: Messages<M>) =>
		h.div
			.key(`note-editor-${x}-${y}`)
			.class("note-editor")
			.style({ "--x": `${x / 10}%`, "--y": `${y / 10}%` })
			.onMount(focusOnMount())
			.children(TextForm(h, { colour, onDone: onSaved, sheet, x, y }), Button(h, "Never mind", { variant: "ghost" }).on("click", onClose));
}
