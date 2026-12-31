import { type Effect, Equal, Schema, type Types } from "effect";
import type { Component, View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { MayRun, NeedsOfRun, SignInFor } from "@shivaedev/client/ui/needs.ts";
import type { SendCommand } from "@shivaedev/client/ui/SendCommand.ts";
import type { CheckedCommand } from "@shivaedev/contract/Bound.ts";
import { FormEvents } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { controls } from "#ui/draw/controls.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import { formElement } from "#ui/draw/formElement.ts";
import type { Controls } from "#ui/draw/given.ts";
import { type Pieces, pieces } from "#ui/draw/pieces.ts";
import { fromBefore, spoken, untold } from "#ui/draw/spoken.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Saves } from "#ui/saving/saveCommand.ts";
import type { Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { type Drawn, forgetDrawn, nothingDrawn } from "#ui/state/Drawn.ts";
import { FormProps } from "#ui/state/FormProps.ts";
import type { FormCommand } from "#ui/state/formRules.ts";
import type { FormFields } from "#ui/types/FormFields.ts";
import type { Fields } from "#ui/types/fieldKinds.ts";
import type { Apart, Missing, PropsOf } from "#ui/types/PropsOf.ts";
import type { Left } from "#ui/types/Shows.ts";

export interface CommandOf<F extends Fields, A, R> {
	readonly name: string;
	readonly payload: Schema.Struct<F>;
	readonly run: (input: Schema.Struct.Type<F>) => Effect.Effect<A, unknown, R>;
	readonly subject?: string | undefined;
}

interface Saved<out A> {
	readonly _tag: "Saved";
	readonly value: A;
}

export type Ui<A, F extends Fields> = Pieces<A, Partial<Schema.Struct.Type<F>>>;

const MOST_FILLS_AT_ONCE = 9;
const Given = Schema.Record(Schema.String, Schema.Unknown);
const Model = Schema.Struct({ drawn: FormProps.fields.drawn, fills: FormProps.fields.fills, turn: FormProps.fields.turn });

export type Form<TProps, A, R> = Component.Component<
	string,
	TProps,
	typeof Model.Type,
	ViewMessage,
	Saved<A>,
	R | SendCommand,
	Html.Elements,
	Record<never, never>,
	"end"
>;

// Effect UI tells a component its key only inside its id, which writes the path's brackets as `_2j_` and `_2l_`.
function keyIn(id: string): string {
	return id.slice(id.lastIndexOf("_2j_") + 4, id.lastIndexOf("_2l_"));
}

export function form<
	F extends Fields,
	A,
	const C extends View.Children<never>,
	X extends object = Record<never, never>,
	TChecks = never,
	R extends MayRun = never,
>(
	command: Apart<F, X> & CheckedCommand<TChecks> & CommandOf<F, A, R>,
	view: (fields: FormFields<F>, ui: Ui<A, F>, page: X) => C,
): Form<Types.Simplify<PropsOf<F, Missing<F, C>> & X>, A, Left<C[number]> | NeedsOfRun<R> | SignInFor<TChecks>>;
export function form(
	command: FormCommand & Saves,
	view: (fields: Controls, ui: Pieces<unknown, Values>, page: Values) => View.Children<ViewMessage, never>,
): Form<Values, unknown, never> {
	const { Form: Core, rules, shown } = formCore(command);
	function draw(h: Drawing["h"] & { readonly props: Values }, drawn: Drawn, parts: Drawing["form"]) {
		forgetDrawn(drawn);
		const drawing = { drawn, form: parts, h, scope: { group: rules.plan, prefix: "" } };
		const ui = pieces(drawing, (values) => ViewMessage.Filled({ fill: () => typedAs(rules.plan, values) }));
		return { content: view(controls(drawing, rules.plan), ui, h.props), drawing };
	}
	return Html.component({
		events: FormEvents,
		message: ViewMessage,
		model: Model,
		name: `${command.name}Form`,
		props: Given,
		restore: false,
		slots: ["end"],
	}).make({
		init: () => ({ drawn: nothingDrawn(), fills: [], turn: 0 }),
		update: {
			Filled: ($, { fill }) => $.evolve({ fills: (fills) => [...fills, fill].slice(-MOST_FILLS_AT_ONCE), turn: (turn) => turn + 1 }),
			Saved: ($, { value }) => $.emit(FormEvents.Saved({ value })),
		},
		view: (h, { drawn, fills, turn }) => {
			const props = { drawn, fills, key: keyIn(h.id("")), row: rules.recordIn(h.props), turn };
			return Core(h, {
				key: rules.draftKey(props),
				onEmit: { Saved: ({ value }) => ViewMessage.Saved({ value }) },
				props,
				view: (parts) => {
					const offered = new Map(drawn.offers);
					const first = draw(h, drawn, parts);
					// What the form reads depends on what the view offers, so a view that offers something else than before draws once more.
					const { content, drawing } = Equal.equals(offered, drawn.offers) ? first : draw(h, drawn, parts.again());
					for (const path of drawn.names.keys()) {
						shown.add(path);
					}
					return h.div(parts.root(formElement(h)).children(fromBefore(drawing), content, untold(drawing)), spoken(drawing), h.slots.end);
				},
			});
		},
	});
}
