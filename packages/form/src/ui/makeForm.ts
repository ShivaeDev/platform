import { Equal, Schema } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";
import { messageOf } from "@shivaedev/kit/pressing/messageOf.ts";
import { FormEvents } from "#ui/core/FormMessage.ts";
import { formCore } from "#ui/core/form.ts";
import { asksWhose } from "#ui/draw/asksWhose.ts";
import { controls } from "#ui/draw/controls.ts";
import type { Drawing } from "#ui/draw/Drawing.ts";
import { formElement } from "#ui/draw/formElement.ts";
import type { Controls } from "#ui/draw/given.ts";
import { offersAtFirst } from "#ui/draw/offersAtFirst.ts";
import { type Pieces, pieces } from "#ui/draw/pieces.ts";
import { fromBefore, spoken, untold } from "#ui/draw/spoken.ts";
import { ViewMessage } from "#ui/draw/ViewMessage.ts";
import type { Saves } from "#ui/saving/saveCommand.ts";
import { Values } from "#ui/schema/Plan.ts";
import { typedAs } from "#ui/schema/typedAs.ts";
import { type Drawn, forgetDrawn, nothingDrawn } from "#ui/state/Drawn.ts";
import { FormProps } from "#ui/state/FormProps.ts";
import type { FormCommand } from "#ui/state/formRules.ts";
import type { Form, Placed } from "#ui/types/Placed.ts";

export type AnyCommand = FormCommand & Saves;
export type AnyView = (fields: Controls, ui: Pieces<Values>, page: Values) => View.Children<ViewMessage, never>;

const MOST_FILLS_AT_ONCE = 9;
const Given = Schema.Struct({ key: Schema.String, readOnly: Schema.Boolean, says: Schema.Any, startAt: FormProps.fields.startAt, values: Values });
const Model = Schema.Struct({ drawn: FormProps.fields.drawn, fills: FormProps.fields.fills, turn: FormProps.fields.turn });

function whatIsDrawn({ atFirst, entries, names, offers }: Drawn) {
	return [new Map(atFirst), new Map(entries), new Map(names), new Map(offers)];
}

export function makeForm(command: AnyCommand, view: AnyView): Form<Values, unknown, never> {
	const { Form: Core, rules, shown } = formCore(command);
	function draw(h: Drawing["h"] & { readonly props: typeof Given.Type }, drawn: Drawn, parts: Drawing["form"]) {
		forgetDrawn(drawn);
		const drawing = { drawn, form: parts, h, readOnly: h.props.readOnly, scope: { group: rules.plan, prefix: "" } };
		const ui = pieces(drawing, (values) => ViewMessage.Filled({ fill: () => typedAs(rules.plan, values, "", drawn.entries) }));
		return { content: view(controls(drawing, rules.plan), ui, h.props.values), drawing };
	}
	const Component = Html.component({
		events: FormEvents,
		message: ViewMessage,
		model: Model,
		name: `${command.name}Form`,
		props: Given,
		restore: false,
	}).make({
		init: () => ({ drawn: nothingDrawn(), fills: [], turn: 0 }),
		update: {
			// A button of the page may still press `set` while the form only shows, and what it says would come out once the form may be changed again.
			Filled: ($, { fill }) =>
				$.props.readOnly ? $.model : $.evolve({ fills: (fills) => [...fills, fill].slice(-MOST_FILLS_AT_ONCE), turn: (turn) => turn + 1 }),
			Saved: ($, { value }) => $.emit(FormEvents.Saved({ value })),
		},
		view: (h, { drawn, fills, turn }) => {
			drawn.says = h.props.says;
			const props = {
				drawn,
				fills,
				key: h.props.key,
				readOnly: h.props.readOnly,
				row: rules.recordIn(h.props.values),
				startAt: h.props.startAt,
				turn,
			};
			return Core(h, {
				onEmit: { Saved: ({ value }) => ViewMessage.Saved({ value }) },
				props,
				view: (parts) => {
					const before = whatIsDrawn(drawn);
					const first = draw(h, drawn, parts);
					drawn.atFirst = offersAtFirst(drawn, parts.savedAt, (as) => draw(h, as, parts.atFirst()));
					// What the form reads depends on what the view offers, so a view that shows or offers something else than before draws once more.
					const { content, drawing } = Equal.equals(before, whatIsDrawn(drawn)) ? first : draw(h, drawn, parts.again());
					for (const path of drawn.names.keys()) {
						shown.add(path);
					}
					if (h.props.readOnly) {
						return h.div(parts.root(formElement(h).class("kit-form-reads")).children(content));
					}
					return h.div(parts.root(formElement(h)).children(fromBefore(drawing), content, untold(drawing), asksWhose(drawing)), spoken(drawing));
				},
			});
		},
	});
	return <M>(h: Html.H<M>, { key = "", onDone, readOnly = false, says, startAt = null, ...values }: Placed<Values, unknown, M> = {}) =>
		Component(h, {
			key: rules.draftKey({ key, row: rules.recordIn(values) }),
			onEmit: { Saved: ({ value }) => messageOf(onDone, value) },
			props: { key, readOnly, says, startAt, values },
		});
}
