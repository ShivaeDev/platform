import { Schema, SchemaGetter } from "effect";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { standsAs } from "#adapters/standsAs.ts";
import { trusted } from "#adapters/trusted.ts";
import { contents } from "#contents.ts";
import { Drawing, type Drawn } from "#holding/Drawing.ts";
import { Held, heldAtFirst } from "#holding/Held.ts";
import { step } from "#holding/step.ts";
import { Told, teller } from "#holding/teller.ts";
import { drawnIn } from "#naming/drawnIn.ts";
import type { Name } from "#naming/Name.ts";
import { questionOf } from "#opening/questionOf.ts";

const Events = UiSchema.TaggedEnum({ Passed: { message: Schema.Unknown } });

// What a page draws with are functions, which no server can send along. The browser has its own, so it never reads what came in their place.
const SentDrawing = Schema.instanceOf(Drawing, {
	toCodecJson: () =>
		Schema.link<Drawing>()(Schema.Null, {
			decode: SchemaGetter.forbidden(() => "a drawing is never sent"),
			encode: SchemaGetter.transform(() => null),
		}),
});

export const HolderComponent = Html.component({
	events: Events,
	message: Schema.Unknown,
	model: Held,
	name: "Holder",
	props: Schema.Struct({ drawing: SentDrawing }),
	restore: false,
}).make({
	init: heldAtFirst,
	onPropsChange: ({ drawing }) => (drawing.drawn.is === undefined ? undefined : teller(undefined)({ _tag: "Redrawn" })),
	update: ($, message) => {
		if (!(message instanceof Told && message.isFor($.model.me))) {
			return $.emit(Events.Passed({ message }));
		}
		const { keeps = {}, runs, sends } = step($.model, message.what, $.props.drawing);
		if ("next" in keeps) {
			$.model.me.next = keeps.next?.does.runs;
		}
		const next = $.evolve(keeps);
		const sent = sends === undefined ? next : next.emit(Events.Passed({ message: sends }));
		return runs === undefined ? sent : sent.run(runs);
	},
	view: (h, { asking, failed, item, left, me, open, press, running, wants }) => {
		const { drawing } = h.props;
		drawing.name.opens(open);
		const tell = teller(me);
		return drawnIn(drawing.name.place, () =>
			contents(h).children(
				drawing.drawn.control({ me, open, running, tell, wants }),
				failed !== undefined && !asking && h.span.class("kit-error").attr("role", "alert").children(failed),
				(open ? drawing : left)?.drawn.panel?.({ item, open, tell }),
				press?.does.asks !== undefined && questionOf(h, press.does.asks, { asking, failed, running, tell }),
			),
		);
	},
});

// Keeps for a control what nobody else cares about: that it is open, that it asks, that it runs. What it draws belongs to the page.
export function Holder<M, R>(h: Html.H<M>, name: Name, drawn: Drawn<M, R>) {
	const held = HolderComponent(h, {
		onEmit: { Passed: ({ message }) => trusted<M>(message) },
		props: { drawing: new Drawing(drawn, name) },
	});
	return standsAs(h, trusted<View.Child<M, R>>(held), name);
}
