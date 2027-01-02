import { Equal } from "effect";
import type { View } from "effect/ui";
import { Choice } from "@shivaedev/kit/Choice.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { SelectBox } from "@shivaedev/kit/SelectBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { foundField, mustBeMade } from "#ui/draw/foundField.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import { readField } from "#ui/draw/readField.ts";
import { takenIn } from "#ui/draw/takenIn.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Plan } from "#ui/schema/Plan.ts";

// Where nobody searches, the third text is read only where it tells two of one name apart, as in the search box once one of them is picked.
function inFull([, word, more]: Offered[number], at: number, offered: Offered): string {
	const isTwin = offered.some(([, other], where) => where !== at && other === word);
	return more && isTwin ? `${word}, ${more}` : word;
}

const ELSEWHERE = "in another row";
const MOST_BUTTONS = 6;
const MOST_IN_SIGHT = 15;

// A list and a text hold what somebody typed, so a value picked for them is kept as its text.
export function draftOf({ kind }: Plan, value: unknown): unknown {
	return kind === "list" || kind === "text" ? String(value ?? "") : value;
}

export function choiceField(drawing: Drawing, drawable: Drawable, offered: Offered): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, options, path, plan } = drawable;
	const { looks, sets } = options;
	const many = plan.kind === "list" || plan.kind === "many";
	const drafts = offered.map(([value]) => draftOf(plan, value));
	const taken = takenIn(drawing, path, offered);
	drawn.offers.set(path, { among: drafts, must: !(plan.nullable || plan.optional), none: draftOf(plan, undefined) });
	function wordOf(value: unknown) {
		return offered.find(([each]) => Equal.equals(each, value))?.[1] ?? String(value);
	}
	drawn.reads.set(path, (value) => (Array.isArray(value) ? value.map(wordOf).join(", ") : wordOf(value)));
	if (drawing.readOnly && looks === undefined) {
		const held = form.draftAt(path);
		const nobody = offered.some(([value]) => value === null) ? null : undefined;
		const picked = Array.isArray(held) ? held : [held ?? nobody].filter((value) => value !== undefined && value !== "");
		return readField(
			drawing,
			drawable,
			picked.map((value) => offered.find((_, at) => Equal.equals(drafts[at], value))?.[1] ?? String(value)).join(", "),
		);
	}
	const fills = sets && ((draft: unknown) => sets(offered.find(([value]) => Equal.equals(draftOf(plan, value), draft))?.[0]));
	const words = wordsOf(drawing, drawable);
	if (offered.length > MOST_IN_SIGHT && looks === undefined) {
		return foundField(drawing, drawable, offered, { drafts, sets: fills, taken });
	}
	if (offered.length > MOST_BUTTONS && !many && looks === undefined) {
		return Field(h, label, words, (attributes) =>
			form
				.select(SelectBox(h), path, drafts, fills)
				.attrs({ ...attributes, "aria-required": mustBeMade(plan) ? "true" : undefined })
				.children(
					offered.some(([value]) => value === null) ? null : h.option.attrs({ disabled: "", value: "-1" }).children("Choose"),
					offered.map((each, at) =>
						h.option
							.key(`${at}`)
							.attrs({ disabled: taken.has(each[0]) ? "" : undefined, value: `${at}` })
							.children(taken.has(each[0]) ? `${inFull(each, at, offered)} (${ELSEWHERE})` : inFull(each, at, offered)),
					),
				),
		);
	}
	return Group(h, label, { ...words, one: !many, required: mustBeMade(plan) }).children(
		offered.map((each, at) =>
			form
				.option(Choice(h, inFull(each, at, offered), { group: path, looks: looks?.(each[0]), many }).key(`${at}`), {
					among: many ? drafts : undefined,
					path,
					sets: fills,
					value: drafts[at],
				})
				.disabled(taken.has(each[0]) || drawing.readOnly)
				.attr("title", taken.has(each[0]) ? ELSEWHERE : undefined),
		),
	);
}
