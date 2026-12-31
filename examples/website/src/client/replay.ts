import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { rubsOn } from "#client/rubsOn.ts";
import { sheet } from "#client/sheet.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import { Chalk, Rubbed } from "#modules/chalk/shapes.ts";

const Events = UiSchema.TaggedEnum({ Ended: {} });
const Message = UiSchema.TaggedEnum({ PressedStop: {}, Ticked: {} });
const TICK = "700 millis";

type Note = typeof Chalk.Type;

interface Scene {
	readonly at: number;
	readonly note: Note;
}

function scenesOf(notes: readonly Note[]) {
	const scenes = notes.flatMap((note): Scene[] => [
		{ at: note.createdAt.epochMilliseconds, note: { ...note, stage: "live" } },
		...(note.endedAt === null ? [] : [{ at: note.endedAt.epochMilliseconds, note }]),
	]);
	return scenes.toSorted((one, other) => one.at - other.at);
}

function shownAfter(scenes: readonly Scene[], step: number) {
	const shown = new Map<number, Note>();
	for (const { note } of scenes.slice(0, step)) {
		shown.set(note.id, note);
	}
	return [...shown.values()];
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

const Film = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({ step: Schema.Int }),
	name: "Film",
	props: Schema.Struct({ notes: Schema.Array(Schema.toType(Chalk)), rubs: Schema.Array(Schema.toType(Rubbed)) }),
}).make({
	init: () => ({ step: 0 }),
	subscriptions: () => [Subscription.make("tick", Stream.tick(TICK).pipe(Stream.as(Message.Ticked())))],
	update: {
		PressedStop: ($) => $.emit(Events.Ended()),
		Ticked: ($) => ($.model.step > scenesOf($.props.notes).length + 4 ? $.emit(Events.Ended()) : $.evolve({ step: (step) => step + 1 })),
	},
	view: (h, { step }) => {
		const { notes, rubs } = h.props;
		const scenes = scenesOf(notes);
		const over = rubsOn(notes, rubs);
		const now = scenes[Math.min(step, scenes.length) - 1];
		return h.div.class("replay").children(
			h.div.class("clock").children(
				h.strong(now === undefined ? "–:–" : clock.format(now.at)),
				h.div
					.class("day")
					.attr("aria-hidden", "true")
					.children(h.div.style({ inlineSize: `${(100 * Math.min(step, scenes.length)) / Math.max(1, scenes.length)}%` })),
				Button(h, "Stop", { variant: "outline" }).on("click", Message.PressedStop()),
			),
			h.div.class("board").children(
				sheet(h, {
					flipped: null,
					isFresh: () => true,
					notes: shownAfter(scenes, step),
					openedAt: Number.POSITIVE_INFINITY,
					replays: true,
					rubs: over,
					wiped: rubs,
				}),
			),
		);
	},
});

// The day once more, from the rows that are still there: each one says when it was written and when it went.
export function replay({ today }: ContractClient<typeof Board>) {
	return part("Replay", {
		events: Events,
		queries: () => ({ day: today.query() }),
		view: (h, { day: { notes, rubs } }) => Film(h, { onEmit: { Ended: () => Events.Ended() }, props: { notes, rubs } }),
	});
}
