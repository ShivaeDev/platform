import { Clock, Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { leaving } from "#client/belt/leaving.ts";
import { shelf } from "#client/belt/shelf.ts";
import { passes, stationsFor } from "#client/belt/stations.ts";
import { walk } from "#client/belt/walk.ts";
import { isNewSince } from "#client/wallNow.ts";
import { Chalk } from "#modules/chalk/shapes.ts";

const Message = UiSchema.TaggedEnum({ Passed: { at: Schema.Number } });

// Every note is one mark, from the first point of the chalk until the janitor takes it. While there are none, no clock runs.
export const Belt = Html.component({
	message: Message,
	model: Schema.Struct({ now: Schema.Number }),
	name: "Belt",
	props: Schema.Struct({ newest: Schema.NullOr(Schema.Int), notes: Schema.Array(Chalk) }),
}).make({
	init: () => ({ now: 0 }),
	subscriptions: ({ props }) => [
		props.notes.length > 0
			&& Subscription.make(
				"second",
				Stream.tick("1 second").pipe(
					Stream.mapEffect(() => Clock.currentTimeMillis),
					Stream.map((at) => Message.Passed({ at })),
				),
			),
	],
	update: { Passed: (_, { at }) => ({ now: at }) },
	view: (h, { now }) => {
		const { newest, notes } = h.props;
		const isNew = isNewSince(newest);
		const { nextInSeconds, stays, walks } = leaving(notes, now);
		return h.section
			.class("belt")
			.attr("aria-label", "Jobs at work")
			.children(
				h.div.class("stations").children(
					stationsFor(notes, nextInSeconds).map(({ name, stage, value }) =>
						h.span
							.key(stage)
							.class(stage)
							.children(name, value !== undefined && h.b(value)),
					),
					h.span.key("says").class("says").children("One mark, one row in PostgreSQL, one job"),
				),
				h.div
					.class("track")
					.attr("aria-hidden", "true")
					.children(passes(h, notes, isNew), shelf(h, stays, isNew), walk(h, walks), h.i.key("janitor").class("janitor")),
			);
	},
});
