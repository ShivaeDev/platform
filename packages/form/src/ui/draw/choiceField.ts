import { Equal } from "effect";
import type { View } from "effect/ui";
import { Choice } from "@shivaedev/kit/Choice.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { SelectBox } from "@shivaedev/kit/SelectBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { emptyList } from "#ui/draw/emptyList.ts";
import { foundField, mustBeMade } from "#ui/draw/foundField.ts";
import type { Offered } from "#ui/draw/Offered.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Plan } from "#ui/schema/Plan.ts";

// Where nobody searches, the third text is read only where it tells two of one name apart, as in the search box once one of them is picked.
function inFull([, word, more]: Offered[number], at: number, offered: Offered): string {
	const isTwin = offered.some(([, other], where) => where !== at && other === word);
	return more && isTwin ? `${word}, ${more}` : word;
}

const IS_GONE = "What was picked before is no longer offered. It stays until you pick something else.";

const MOST_BUTTONS = 6;
const MOST_IN_SIGHT = 15;

// A list and a text hold what somebody typed, so a value picked for them is kept as its text.
export function draftOf({ kind }: Plan, value: unknown): unknown {
	return kind === "list" || kind === "text" ? String(value ?? "") : value;
}

export function choiceField(drawing: Drawing, { options, ...field }: Drawable, offered: Offered, query?: unknown): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, path, plan } = field;
	const { looks, sets } = options;
	const many = plan.kind === "list" || plan.kind === "many";
	const drafts = offered.map(([value]) => draftOf(plan, value));
	drawn.offers.set(path, { among: drafts, must: !(plan.nullable || plan.optional), none: draftOf(plan, undefined), query });
	function wordOf(value: unknown) {
		return offered.find(([each]) => Equal.equals(each, value))?.[1] ?? String(value);
	}
	drawn.reads.set(path, (value) => (Array.isArray(value) ? value.map(wordOf).join(", ") : wordOf(value)));
	const fills = sets && ((draft: unknown) => sets(offered.find(([value]) => Equal.equals(draftOf(plan, value), draft))?.[0]));
	const isGone = [form.draftAt(path)]
		.flat()
		.some((each) => each !== undefined && each !== null && each !== "" && !drafts.some((one) => Equal.equals(one, each)));
	const drawable = { ...field, options: isGone ? { ...options, hint: IS_GONE } : options };
	if (offered.length === 0) {
		return emptyList(drawing, drawable, { busy: false, says: "Nothing to pick" });
	}
	const words = wordsOf(drawing, drawable);
	if (offered.length > MOST_IN_SIGHT && looks === undefined) {
		return foundField(drawing, drawable, offered, { drafts, sets: fills });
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
							.attr("value", `${at}`)
							.children(inFull(each, at, offered)),
					),
				),
		);
	}
	return Group(h, label, { ...words, one: !many, required: mustBeMade(plan) }).children(
		offered.map((each, at) =>
			form.option(Choice(h, inFull(each, at, offered), { group: path, looks: looks?.(each[0]), many }).key(`${at}`), {
				among: many ? drafts : undefined,
				path,
				sets: fills,
				value: drafts[at],
			}),
		),
	);
}
