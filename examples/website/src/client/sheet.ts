import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { chalk, type Showing } from "#client/chalk.ts";
import { busyHands, hand, sweepingHands } from "#client/hands.ts";
import { marksOf } from "#client/painting/marks.ts";
import { paintsChalk } from "#client/painting/paintsChalk.ts";
import type { Rub } from "#client/rubsOn.ts";
import { sheetOf } from "#client/sheetOf.ts";
import type { Chalk, PARTS, Rubbed } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];

export interface Chalked<M> extends Showing<M> {
	readonly newRubs?: readonly (typeof Rubbed.Type)[];
	readonly notes: readonly (typeof Chalk.Type)[];
	readonly wiped: readonly Rub[];
}

// The chalk of the page, one sheet at a time. A sheet lies over what the page itself shows there, and everything on it is sized by its width.
export function sheets<M, R = never>(h: Html.H<M>, options: Chalked<M>, over: (part: Part) => View.Content<M, R> | false) {
	const { isFresh, notes, openedAt, newRubs = [], replays = false, wiped } = options;
	const busy = [...(replays ? [] : busyHands({ isDrawn: isFresh, notes, rubs: newRubs })), ...sweepingHands(notes)];
	return (part: Part) => {
		const here = notes.filter((note) => note.part === part);
		return sheetOf(h, part)
			.key(part)
			.class("part")
			.attr("data-part", part)
			.children(
				h.canvas
					.key("lines")
					.class("lines")
					.attr("aria-hidden", "true")
					.onMount(paintsChalk({ marks: marksOf({ isFresh, notes: here, openedAt, replays, wiped: wiped.filter((rub) => rub.part === part) }) })),
				here.map((note) => chalk(h, note, options)),
				busy.filter((each) => each.part === part).map((each) => hand(h, each)),
				over(part),
			);
	};
}
