import { Equal } from "effect";
import type { View } from "effect/ui";
import { Choice } from "@shivaedev/kit/Choice.ts";
import { Field } from "@shivaedev/kit/Field.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { SelectBox } from "@shivaedev/kit/SelectBox.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import type { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { wordsOf } from "#ui/draw/words.ts";
import type { Plan } from "#ui/schema/Plan.ts";

export type Offered = readonly (readonly [value: unknown, word: string])[];

const MOST_BUTTONS = 6;

// A list and a text hold what somebody typed, so a value picked for them is kept as its text.
export function draftOf(plan: Plan, value: unknown): unknown {
	if (plan.kind === "list") {
		return plan.item.write(value);
	}
	return plan.kind === "text" ? plan.write(value) : value;
}

export function choiceField(drawing: Drawing, drawable: Drawable, offered: Offered): View.Content<ViewMessage> {
	const { drawn, form, h } = drawing;
	const { label, options, path, plan } = drawable;
	const { looks, sets } = options;
	const many = plan.kind === "list" || plan.kind === "many";
	const drafts = offered.map(([value]) => draftOf(plan, value));
	drawn.offers.set(path, { among: drafts, must: !(plan.nullable || plan.optional) });
	function wordOf(value: unknown) {
		return offered.find(([each]) => Equal.equals(each, value))?.[1] ?? String(value);
	}
	drawn.reads.set(path, (value) => (Array.isArray(value) ? value.map(wordOf).join(", ") : wordOf(value)));
	const fills = sets && ((draft: unknown) => sets(offered.find(([value]) => Equal.equals(draftOf(plan, value), draft))?.[0]));
	const words = wordsOf(drawing, drawable);
	if (offered.length > MOST_BUTTONS && !many && looks === undefined) {
		return Field(h, label, words, (attributes) =>
			form
				.select(SelectBox(h), path, drafts, fills)
				.attrs(attributes)
				.children(
					offered.some(([value]) => value === null) ? null : h.option.attrs({ disabled: "", value: "-1" }).children("Choose"),
					offered.map(([, word], at) => h.option.key(`${at}`).attr("value", `${at}`).children(word)),
				),
		);
	}
	const required = plan.start === undefined && !plan.nullable && !plan.optional;
	return Group(h, label, { ...words, one: !many, required }).children(
		offered.map(([value, word], at) =>
			form.option(Choice(h, word, { group: path, looks: looks?.(value), many }).key(`${at}`), {
				among: many ? drafts : undefined,
				path,
				sets: fills,
				value: drafts[at],
			}),
		),
	);
}
