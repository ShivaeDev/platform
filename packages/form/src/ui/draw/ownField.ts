import { Predicate, SchemaAST } from "effect";
import type { View } from "effect/ui";
import { Group } from "@shivaedev/kit/Group.ts";
import type { Drawable, Drawing } from "#ui/draw/Drawing.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { errorAt, titled, wordsOf } from "#ui/draw/words.ts";
import { membersOf } from "#ui/schema/checks.ts";
import type { Plan, Values } from "#ui/schema/Plan.ts";
import { typedField } from "#ui/schema/typedAs.ts";
import { isInside } from "#ui/state/Drawn.ts";
import type { Edit, Own } from "#ui/types/ownControl.ts";

export type OwnControl = (
	field: Omit<Own<unknown, unknown, ViewMessage>, "many" | "set"> & { readonly many: boolean; readonly set: (to: unknown) => ViewMessage },
) => View.Children<ViewMessage, never> | View.Content<ViewMessage>;

function holdsMany(plan: Plan) {
	return plan.kind === "list" || ("ast" in plan && membersOf(plan.ast).some((member) => SchemaAST.isArrays(member)));
}

function textsIn(draft: unknown): readonly string[] {
	return (Array.isArray(draft) ? draft : [draft ?? ""]).map(String).filter((text) => text !== "");
}

function pickedAs(plan: Plan, text: string): unknown {
	return "choices" in plan ? (plan.choices.find((choice) => String(choice) === text) ?? (text === "" ? null : text)) : text;
}

function isEdit(to: unknown): to is Edit {
	return Predicate.isFunction(to);
}

// What is no text stays with the control that made it while the schema refuses it, or nobody could repair it.
function heldIn({ form }: Drawing, { path, plan }: Drawable): unknown {
	const value = form.valueAt(path);
	return value === undefined && (plan.kind === "many" || plan.kind === "own") ? (form.draftAt(path) ?? undefined) : value;
}

export function ownField(drawing: Drawing, drawable: Drawable, control: OwnControl) {
	const { form, h } = drawing;
	const { path, plan } = drawable;
	const many = holdsMany(plan);
	// A field that is drawn in two places tells once what is wrong with it.
	const wrong = form.wrong.map(([at]) => at).filter((at) => isInside(at, path) && !drawing.drawn.said.has(at));
	const words = { ...wordsOf(drawing, drawable), error: errorAt(drawing, ...wrong) };
	function set(to: unknown) {
		return ViewMessage.Filled({
			fill: (now, before): Values => {
				if (!isEdit(to)) {
					return Object.fromEntries(typedField(path, plan, to));
				}
				const texts = to(textsIn(now[path]), textsIn(before[path]));
				return { [path]: many ? texts.map((text) => pickedAs(plan, text)) : pickedAs(plan, texts[0] ?? "") };
			},
		});
	}
	return Group(h, titled(drawable), words, (attributes) =>
		control({ attributes, h, many, place: `${form.place}/${path}`, set, texts: textsIn(form.draftAt(path)), value: heldIn(drawing, drawable) }),
	);
}
