import { SchemaAST } from "effect";
import type { View } from "effect/ui";
import { Field } from "@shivaedev/kit/Field.ts";
import type { FieldAttributes } from "@shivaedev/kit/fieldNotes.ts";
import { Group } from "@shivaedev/kit/Group.ts";
import { draftOf } from "#ui/draw/choiceField.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, titled, wordsOf } from "#ui/draw/words.ts";
import { membersOf } from "#ui/schema/checks.ts";
import type { Plan, TextPlan } from "#ui/schema/Plan.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { Edit, Given } from "#ui/types/ownControl.ts";

export interface OwnControl {
	readonly given: (draw: (h: Drawing["h"], field: Given<ViewMessage>) => View.Content<ViewMessage>) => View.Content<ViewMessage>;
	readonly input: (box: View.PartTarget<"input" | "textarea">) => View.Content<ViewMessage>;
	readonly many: boolean;
	readonly pick: (option: View.ContainerBuilder<ViewMessage>, value: unknown, word: string) => View.ContainerBuilder<ViewMessage>;
	readonly value: unknown;
}

export type DrawsControl = (control: OwnControl) => View.Content<ViewMessage>;

const UNREAD: TextPlan = { attrs: {}, kind: "text", long: false, read: (value) => ({ value }), unit: undefined };

function holdsMany(plan: Plan) {
	return plan.kind === "list" || ("ast" in plan && membersOf(plan.ast).some((member) => SchemaAST.isArrays(member)));
}

function textsIn(draft: unknown): readonly string[] {
	return (Array.isArray(draft) ? draft : [draft ?? ""]).map(String).filter((text) => text !== "");
}

export function ownField(drawing: Drawing, drawable: Drawable, draws: DrawsControl) {
	const { form, h } = drawing;
	const { path, plan } = drawable;
	const label = titled(drawable);
	const many = holdsMany(plan);
	// A field that is drawn in two places tells once what is wrong with it.
	const wrong = form.wrong.map(([at]) => at).filter((at) => isInside(at, path) && !drawing.drawn.said.has(at));
	const words = { ...wordsOf(drawing, drawable), error: errorAt(drawing, ...wrong) };
	let grouped: "one" | "several" | undefined;
	function drawnBy(attributes: FieldAttributes) {
		return draws({
			given: (draw) => {
				grouped = "several";
				function change(edit: Edit) {
					return ViewMessage.Filled({
						fill: (now, before) => {
							const texts = edit(textsIn(now[path]), textsIn(before[path]));
							return { [path]: many ? texts : (texts[0] ?? "") };
						},
					});
				}
				return draw(h, { attributes, change, place: `${form.place}/${path}`, texts: textsIn(form.drafts[path]) });
			},
			input: (box) => {
				const field = { path, plan: "attrs" in plan ? plan : { ...UNREAD, nullable: plan.nullable } };
				return form.input(box, field).attrs(attributes);
			},
			many,
			pick: (option, value, word) => {
				grouped = "one";
				const box = h.input.class("kit-hidden").attrs({ "aria-label": word, name: path, type: "radio" });
				return option.children(form.option(box, { path, value: draftOf(plan, value) }));
			},
			value: form.valueAt(path),
		});
	}
	// Only what the app draws tells whether somebody types into it or picks one of several.
	const field = Field(h, label, words, drawnBy);
	const required = plan.start === undefined && !plan.nullable && !plan.optional;
	return grouped === undefined ? field : Group(h, label, { ...words, one: grouped === "one", required }, drawnBy);
}
