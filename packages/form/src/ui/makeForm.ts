import { Equal, Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { messageOf } from "@shivaedev/kit/pressing/messageOf.ts";
import { neverStands } from "#adapters/neverStands.ts";
import { FormEvents } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { FormAsks } from "#ui/draw/asks.ts";
import { asksWhose } from "#ui/draw/asksWhose.ts";
import { fieldsAndPieces } from "#ui/draw/controls.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import { drawnAtFirst } from "#ui/draw/drawnAtFirst.ts";
import { formElement } from "#ui/draw/formElement.ts";
import type { Controls } from "#ui/draw/given.ts";
import type { Pieces } from "#ui/draw/pieces.ts";
import { fromBefore, spoken, untold } from "#ui/draw/spoken.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { From } from "#ui/from.ts";
import type { Saves } from "#ui/saving/saveCommand.ts";
import { Values } from "#ui/schema/Plan.ts";
import { type Drawn, forgetDrawn, nothingDrawn } from "#ui/state/Drawn.ts";
import { FormProps } from "#ui/state/FormProps.ts";
import type { FormCommand } from "#ui/state/formRules.ts";
import type { Form, Placed } from "#ui/types/Placed.ts";

export type AnyCommand = FormCommand & Saves;
export type AnyView = (fields: Controls, ui: Pieces<Values>, page: Values) => View.Children<ViewMessage, never>;

const MOST_FILLS_AT_ONCE = 9;
const Given = Schema.Struct({ key: Schema.String, says: Schema.Any, values: Values });
const Model = Schema.Struct({ drawn: FormProps.fields.drawn, fills: FormProps.fields.fills, turn: FormProps.fields.turn });

function whatIsDrawn({ asks, asksAtFirst, atFirst, follows, hand, names, offers }: Drawn) {
	return [new Map(asks), new Map(asksAtFirst), new Map(atFirst), new Map(follows), new Set(hand), new Map(names), new Map(offers)];
}

// A field may follow one that follows another, so each turn has to settle one of them. What still moves after a turn for every field never stands.
function untilItStands<T>(drawn: Drawn, before: readonly unknown[], first: T, again: () => T): T {
	let last = before;
	let shown = first;
	for (let turn = 0; !Equal.equals(last, whatIsDrawn(drawn)); turn += 1) {
		if (turn > drawn.names.size + 1) {
			return neverStands([...drawn.follows.keys()].map((path) => drawn.names.get(path)));
		}
		last = whatIsDrawn(drawn);
		shown = again();
	}
	return shown;
}

function everything(_fields: Controls, { rest, save }: Pieces<Values>): View.Children<ViewMessage, never> {
	return trusted<View.Children<ViewMessage, never>>([rest(), save()]);
}

export type AllPicks = ReadonlyMap<string, () => From<unknown, unknown>>;

export function makeForm(command: AnyCommand, view: AnyView = everything, picks: AllPicks = new Map()): Form<Values, unknown, never> {
	const { Form: Core, rules, shown } = formCore(command);
	function draw(h: Drawing["h"] & { readonly props: typeof Given.Type }, drawn: Drawn, parts: Drawing["form"], answer: Drawing["answer"]) {
		forgetDrawn(drawn);
		const drawing = { answer, drawn, form: parts, h, picks, scope: { group: rules.plan, prefix: "" } };
		return { content: view(...fieldsAndPieces(drawing, rules.plan), h.props.values), drawing };
	}
	const Component = Html.component({
		events: FormEvents,
		message: ViewMessage,
		model: Model,
		name: `${command.name}Form`,
		props: Given,
		reads: { asks: { provider: FormAsks, select: (_: unknown, { key }: typeof Given.Type) => `${command.name} ${key}` } },
		restore: false,
	}).make({
		init: () => ({ drawn: nothingDrawn(), fills: [], turn: 0 }),
		update: {
			Filled: ($, { fill }) => $.evolve({ fills: (fills) => [...fills, fill].slice(-MOST_FILLS_AT_ONCE), turn: (turn) => turn + 1 }),
			Saved: ($, { value }) => $.emit(FormEvents.Saved({ value })),
		},
		view: (h, { drawn, fills, turn }) => {
			const { answer } = h.reads.asks;
			drawn.says = h.props.says;
			const props = { answer, drawn, fills, key: h.props.key, row: rules.recordIn(h.props.values), turn };
			return Core(h, {
				onEmit: { Saved: ({ value }) => ViewMessage.Saved({ value }) },
				props,
				view: (parts) => {
					const before = whatIsDrawn(drawn);
					const first = draw(h, drawn, parts, answer);
					const then = drawnAtFirst(drawn, parts, (as) => draw(h, as, parts.atFirst(), answer));
					drawn.atFirst = then.offers;
					drawn.asksAtFirst = then.asks;
					const { content, drawing } = untilItStands(drawn, before, first, () => draw(h, drawn, parts.again(), answer));
					for (const path of drawn.names.keys()) {
						shown.add(path);
					}
					return h.div(parts.root(formElement(h)).children(fromBefore(drawing), content, untold(drawing), asksWhose(drawing)), spoken(drawing));
				},
			});
		},
	});
	// Two rows of a list may have their form open at once, so each record has a form of its own without a `key` from the page.
	return <M>(h: Html.H<M>, { key = "", onDone, says, ...values }: Placed<Values, unknown, M> = {}) =>
		Component(h, {
			key: rules.draftKey({ key, row: rules.recordIn(values) }),
			onEmit: { Saved: ({ value }) => messageOf(onDone, value) },
			props: { key, says, values },
		});
}
