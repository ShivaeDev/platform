import { Schema, Stream } from "effect";
import { Subscription, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { groupPathsByNote, type WiperPathsByNote } from "#client/wiperPathsByNote.ts";
import type { Board } from "#generated/modules/chalk/Board.ts";
import { PublicNote, SavedWiperPath } from "#modules/chalk/shapes.ts";

type Note = typeof PublicNote.Type;

interface Frame {
	readonly notes: readonly Note[];
	readonly wiperPaths: readonly (typeof SavedWiperPath.Type)[];
	readonly wiperPathsByNote: WiperPathsByNote;
}

// A frame is only passed on inside this browser tab, never sent or stored, so its contents need no check.
export const ReplayFrame = Schema.declare((value): value is Frame => typeof value === "object");
const Events = UiSchema.TaggedEnum({ FrameShown: { frame: ReplayFrame }, ReplayEnded: {} });
const Message = UiSchema.TaggedEnum({ PressedStop: {}, Ticked: {} });

const TIME_PER_CHANGE = "700 millis";
const HOLD_LAST_CHANGE_TICKS = 5;

interface NoteChange {
	readonly at: number;
	readonly note: Note;
}

function noteChanges(notes: readonly Note[]): readonly NoteChange[] {
	const changes = notes.flatMap((note): NoteChange[] => {
		const appeared = { at: note.createdAt.epochMilliseconds, note: { ...note, stage: "live" as const } };
		return note.endedAt === null ? [appeared] : [appeared, { at: note.endedAt.epochMilliseconds, note }];
	});
	return changes.toSorted((first, second) => first.at - second.at);
}

function notesAfterChanges(changes: readonly NoteChange[]) {
	return [...new Map(changes.map(({ note }) => [note.id, note])).values()];
}

const timeOfDay = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });

const ReplayPlayer = Html.component({
	events: Events,
	message: Message,
	model: Schema.Struct({ tickCount: Schema.Int }),
	name: "ReplayPlayer",
	props: Schema.Struct({ notes: Schema.Array(Schema.toType(PublicNote)), wiperPaths: Schema.Array(Schema.toType(SavedWiperPath)) }),
}).make({
	init: () => ({ tickCount: 0 }),
	subscriptions: () => [Subscription.make("tick", Stream.tick(TIME_PER_CHANGE).pipe(Stream.as(Message.Ticked())))],
	update: {
		PressedStop: ($) => $.emit(Events.ReplayEnded()),
		Ticked: ($) => {
			const { notes, wiperPaths } = $.props;
			const changes = noteChanges(notes);
			const tickCount = $.model.tickCount + 1;
			if (tickCount > changes.length + HOLD_LAST_CHANGE_TICKS) {
				return $.emit(Events.ReplayEnded());
			}
			const frame = {
				notes: notesAfterChanges(changes.slice(0, tickCount)),
				wiperPaths,
				wiperPathsByNote: groupPathsByNote(notes, wiperPaths),
			};
			return $.set({ tickCount }).emit(Events.FrameShown({ frame }));
		},
	},
	view: (h, { tickCount }) => {
		const changes = noteChanges(h.props.notes);
		const shownCount = Math.min(tickCount, changes.length);
		const latestChange = changes[shownCount - 1];
		const percentShown = (100 * shownCount) / Math.max(1, changes.length);
		return h.div.class("replay-bar").children(
			h.strong(latestChange === undefined ? "–:–" : timeOfDay.format(latestChange.at)),
			h.div
				.class("replay-progress")
				.attr("aria-hidden", "true")
				.children(h.div.class("replay-progress-fill").style({ inlineSize: `${percentShown}%` })),
			Button(h, "Stop", { variant: "outline" }).on("click", Message.PressedStop()),
		);
	},
});

// Replays the last day of the chalkboard, one change after the other: a note, a text or a line in chalk, appears or is removed by the janitor, a job
// that removes old chalk. The passes of the wiper, the eraser, are no changes of their own: all of them are there from the start, so a note appears
// with the parts already missing that visitors wiped off it. This draws only the bar with the time and the Stop button. It emits what the chalkboard
// looks like after each change, and the page shows that in place of the live chalk.
export function dayReplay({ lastDay }: ContractClient<typeof Board>) {
	return part("Replay", {
		events: Events,
		queries: () => ({ day: lastDay.query() }),
		view: (h, { day: { notes, wiperPaths } }) =>
			ReplayPlayer(h, { onEmit: { FrameShown: Events.FrameShown, ReplayEnded: () => Events.ReplayEnded() }, props: { notes, wiperPaths } }),
	});
}
