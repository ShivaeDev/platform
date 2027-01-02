import { Button } from "@shivaedev/kit/Button.ts";
import { Row } from "@shivaedev/kit/Row.ts";
import { overtakenWords } from "#ui/draw/asksWhose.ts";
import type { Drawing, FormParts } from "#ui/draw/Drawing.ts";
import type { Drawn } from "#ui/state/Drawn.ts";

function place(order: readonly string[], path: string) {
	const at = order.indexOf(path);
	return at === -1 ? order.length : at;
}

function wrongWords({ wrong }: FormParts, names: Drawn["names"], { id, what }: NonNullable<FormParts["told"]>): string {
	const order = [...names.keys()];
	function named([path, words]: readonly [string, string]) {
		return names.has(path) ? `${names.get(path)}: ${words}` : words;
	}
	if (what === "left") {
		return wrong
			.filter(([path]) => path === id)
			.map(named)
			.join("");
	}
	const [first, ...more] = wrong.toSorted(([one], [other]) => place(order, one) - place(order, other));
	return first === undefined ? "" : `${named(first).replace(/\.$/u, "")}.${more.length > 0 ? ` ${more.length} more to fix.` : ""}`;
}

function wordsNow(form: FormParts, drawn: Drawn): string {
	const { saving, told } = form;
	if (saving) {
		return "One moment…";
	}
	if (told?.what === "added") {
		return `${drawn.names.get(told.id)} added`;
	}
	if (told !== null && told.what !== "saved") {
		return wrongWords(form, drawn.names, told);
	}
	if (form.overtaken.length > 0) {
		return overtakenWords({ drawn, form });
	}
	const cornerTells = drawn.says !== undefined;
	return told === null || cornerTells ? "" : "Done";
}

// The one place a form speaks from, there before it has anything to say. A form also signs in, sends and deletes, so its words name no save. The key makes a screen reader say the same words again.
export function spoken({ drawn, form, h }: Drawing) {
	const said = wordsNow(form, drawn);
	return h.div
		.attr("role", "status")
		.class("kit-hidden")
		.children(said !== "" && h.p.key(`${form.told?.what}${form.told?.again}`).children(said));
}

// A mistake that no field on the screen tells still has to be told, or the save would be refused without a reason.
export function untold({ drawn: { said }, form, h }: Drawing) {
	const words = form.wrong.filter(([path]) => !said.has(path)).map(([, wrong]) => wrong);
	return words.length > 0 && h.p.class("kit-error").children([...new Set(words)].join(". "));
}

export function fromBefore({ form, h }: Drawing) {
	return (
		form.before
		&& Row(h).children(
			h.p.class("kit-hint").children("This is your text from before."),
			form.startOver(Button(h, "Start over", { size: "sm", variant: "ghost" })),
		)
	);
}
