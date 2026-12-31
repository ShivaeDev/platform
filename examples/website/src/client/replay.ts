import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { type RubsOn, rubsOn } from "#client/rubsOn.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import { Chalk, Rubbed } from "#modules/chalk/shapes.ts";

type Note = typeof Chalk.Type;

interface Shown {
	readonly notes: readonly Note[];
	readonly over: RubsOn;
	readonly rubs: readonly (typeof Rubbed.Type)[];
}

export const Replayed = Schema.declare((value): value is Shown => typeof value === "object");
const Events = UiSchema.TaggedEnum({ Ended: {}, Showed: { shown: Replayed } });
const Message = UiSchema.TaggedEnum({ PressedStop: {}, Ticked: {} });
const TICK = "700 millis";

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
		Ticked: ($) => {
			const { notes, rubs } = $.props;
			const scenes = scenesOf(notes);
			const step = $.model.step + 1;
			return step > scenes.length + 5
				? $.emit(Events.Ended())
				: $.set({ step }).emit(Events.Showed({ shown: { notes: shownAfter(scenes, step), over: rubsOn(notes, rubs), rubs } }));
		},
	},
	view: (h, { step }) => {
		const scenes = scenesOf(h.props.notes);
		const now = scenes[Math.min(step, scenes.length) - 1];
		return h.div.class("clock").children(
			h.strong(now === undefined ? "–:–" : clock.format(now.at)),
			h.div
				.class("day")
				.attr("aria-hidden", "true")
				.children(h.div.style({ inlineSize: `${(100 * Math.min(step, scenes.length)) / Math.max(1, scenes.length)}%` })),
			Button(h, "Stop", { variant: "outline" }).on("click", Message.PressedStop()),
		);
	},
});

// The day once more, from the rows that are still there: each one says when it was written and when it went. The page shows what this tells it.
export function replay({ today }: ContractClient<typeof Board>) {
	return part("Replay", {
		events: Events,
		queries: () => ({ day: today.query() }),
		view: (h, { day: { notes, rubs } }) => Film(h, { onEmit: { Ended: () => Events.Ended(), Showed: Events.Showed }, props: { notes, rubs } }),
	});
}
