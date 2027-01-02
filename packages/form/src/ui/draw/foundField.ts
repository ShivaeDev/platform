import { Equal } from "effect";
import { Combobox, type Findable } from "@shivaedev/kit/Combobox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Plan, Values } from "#ui/schema/Plan.ts";

export function mustBeMade(plan: Plan): boolean {
	return plan.kind !== "many" && plan.kind !== "list" && plan.start === undefined && !plan.nullable && !plan.optional;
}

// A view often makes its pairs anew for each row and each letter. The kit's box is drawn again only when it gets another list, so the same words
// stay the same list.
function byPlace(drawn: Drawing["drawn"], path: string, offered: Offered, taken: ReadonlySet<unknown>) {
	const before = drawn.found.get(path);
	const free = taken.size === 0 ? offered.length : offered.filter(([value]) => !taken.has(value)).length;
	const isSame =
		before?.length === free
		&& before.every(([at, word, more]) => offered[at]?.[1] === word && offered[at]?.[2] === more && !taken.has(offered[at]?.[0]));
	const choices = isSame ? before : offered.map(([, word, more], at) => [at, word, more] as const).filter(([at]) => !taken.has(offered[at]?.[0]));
	drawn.found.set(path, choices);
	return choices;
}

interface Picks {
	readonly drafts: readonly unknown[];
	readonly sets?: ((draft: unknown) => Values) | undefined;
	readonly taken: ReadonlySet<unknown>;
}

// The kit's box knows a choice by a number or a text, and a value may also be a date, so each choice goes by its place. What is picked and no
// longer offered goes by itself.
export function foundField(drawing: Drawing, drawable: Drawable, offered: Offered, { drafts, sets, taken }: Picks) {
	const { form, h } = drawing;
	const { label, path, plan } = drawable;
	const elsewhere = offered.flatMap(([value, word]) => (taken.has(value) ? [word] : []));
	const words = { ...wordsOf(drawing, drawable), elsewhere, required: mustBeMade(plan) };
	const draft = form.draftAt(path);
	const held = (Array.isArray(draft) ? draft : [draft]).filter((each) => each !== undefined && each !== "");
	function nameOf(each: unknown): number | string {
		const at = drafts.findIndex((one) => Equal.equals(one, each));
		return at === -1 ? String(each) : at;
	}
	function set(value: unknown) {
		return ViewMessage.Filled({ fill: { also: sets?.(value) ?? {}, path, value } });
	}
	const choices: Findable<number | string> = byPlace(drawing.drawn, path, offered, taken);
	const box =
		plan.kind === "many" || plan.kind === "list"
			? Combobox(h, label, choices, {
					...words,
					onPick: (picked) => set(picked.map((one) => (typeof one === "number" ? drafts[one] : held.find((each) => String(each) === one)))),
					value: held.map(nameOf),
				})
			: Combobox(h, label, choices, {
					...words,
					onPick: (one) => set(typeof one === "number" ? drafts[one] : draft),
					value: held.length === 0 || (held[0] === null && !drafts.includes(null)) ? null : nameOf(held[0]),
				});
	return drawing.h.div.attr("data-field", path).children(box);
}
