import { Predicate } from "effect";
import type { View } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { Group as FieldGroup } from "@shivaedev/kit/Group.ts";
import { Stack } from "@shivaedev/kit/Stack.ts";
import type { Drawing, Options } from "#ui/draw/Drawing.ts";
import { type Controls, isOptions } from "#ui/draw/given.ts";
import type { FieldsView } from "#ui/draw/Part.ts";
import { type Pieces, pieces } from "#ui/draw/pieces.ts";
import { placed } from "#ui/draw/placed.ts";
import { plainField } from "#ui/draw/plainField.ts";
import { restOf } from "#ui/draw/restOf.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import { inside } from "#ui/draw/words.ts";
import type { Common, Group, Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { wordsFrom } from "#ui/schema/wordsFrom.ts";

function allOf(_fields: Controls, { rest }: Pieces<Values>): View.Content<ViewMessage> {
	return rest();
}

function part(drawing: Drawing, group: Group, path: string, given: unknown) {
	const view = Predicate.isFunction(given) ? trusted<FieldsView>(given) : allOf;
	return view(...fieldsAndPieces({ ...drawing, byItself: false }, group, `${path}.`));
}

// What a view of these fields gets.
export function fieldsAndPieces(drawing: Drawing, group: Group, prefix = ""): readonly [Controls, Pieces<Values>] {
	const scoped = { ...drawing, scope: { group, prefix } };
	const rest = trusted<Pieces<Values>["rest"]>(restOf(scoped, group, prefix, (each) => controls(each, group, prefix)));
	return [controls(scoped, group, prefix), pieces(scoped, (values) => ViewMessage.Filled({ fill: () => typedAs(group, values, prefix) }), rest)];
}

function grouped(drawing: Drawing, path: string, name: string, { description, fields, title }: Common & { readonly fields: Group }) {
	const { h } = drawing;
	function draws(said?: unknown, given?: unknown, last: Options = {}) {
		placed(drawing, path);
		const words = typeof said === "string" ? said : (title ?? wordsFrom(name));
		const { hint, label } = { hint: description, ...(isOptions(said) ? said : {}), ...last };
		const row = inside(drawing, words);
		return FieldGroup(h, words, { hint, label }, () =>
			Stack(h)
				.class("kit-form-part")
				.children(part({ ...drawing, row }, fields, path, given)),
		).class("kit-form-section");
	}
	const fieldsOf = Object.entries(controls(drawing, fields, `${path}.`)).map(([field, value]) => [field, { enumerable: true, value }] as const);
	return Object.defineProperties(draws, Object.fromEntries(fieldsOf));
}

// Every field of a struct as the app's view gets it: a function that draws it, with its `value` and with `draw` for a control of the app's own.
export function controls(drawing: Drawing, group: Group, prefix = ""): Controls {
	return Object.fromEntries(
		group.map(([name, plan]) => {
			const path = prefix + name;
			return [name, plan.kind === "group" ? grouped(drawing, path, name, plan) : plainField(drawing, path, name, plan, part)];
		}),
	);
}
