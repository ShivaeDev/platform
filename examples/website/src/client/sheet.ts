import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Button } from "@shivaedev/kit/Button.ts";
import { chalk, type Showing } from "#client/chalk.ts";
import { diagram } from "#client/diagram.ts";
import { busyHands, hand } from "#client/hands.ts";
import { marksOf } from "#client/painting/marks.ts";
import { paintsChalk } from "#client/painting/paintsChalk.ts";
import { parts } from "#client/parts.ts";
import type { Rub } from "#client/rubsOn.ts";
import type { Chalk, PARTS, Rubbed, TOLD } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];
type Told = (typeof TOLD)[number];
type Note = typeof Chalk.Type;

interface Sheet<M, R1, R2> extends Showing<M> {
	readonly code?: ((part: Told) => View.Content<M, R1>) | undefined;
	readonly flipped: Told | null;
	readonly flips?: ((part: Told) => M) | undefined;
	readonly newRubs?: readonly (typeof Rubbed.Type)[];
	readonly notes: readonly Note[];
	readonly over?: ((part: Part) => View.Content<M, R2> | false) | undefined;
	readonly wiped: readonly Rub[];
}

const SHEETS = ["hero", "diagram", "live", "forms", "jobs", "accounts"] as const satisfies readonly Part[];

function told<M, R1, R2>(h: Html.H<M>, part: Told, options: Sheet<M, R1, R2>) {
	const { code, flipped, flips } = options;
	const { text, title } = parts[part];
	function flip(words: string) {
		return flips !== undefined && Button(h, words, { variant: "ghost" }).class("flip").on("click", flips(part));
	}
	return [
		flipped === part
			? h.div.class("back").children(flip("Back"), code?.(part))
			: h.div.class("face").children(part === "hero" ? h.h1(title) : h.h2(title), h.p.class("text").children(text), flip("See the code")),
	];
}

// A computer puts the sheets next to each other and a phone below each other. Everything on one is sized by its width.
export function sheet<M, R1 = never, R2 = never>(h: Html.H<M>, options: Sheet<M, R1, R2>) {
	const { flipped, isFresh, notes, openedAt, over, newRubs = [], replays = false, wiped } = options;
	const busy = replays ? [] : busyHands({ isDrawn: isFresh, notes, rubs: newRubs });
	return SHEETS.map((part) => {
		const isFlipped = flipped === part;
		const here = notes.filter((note) => note.part === part);
		return h.section
			.key(part)
			.class("part", part, isFlipped && "flipped")
			.attr("data-part", part)
			.children(
				part === "diagram" ? diagram(h) : told(h, part, options),
				!isFlipped
					&& h.canvas
						.key("lines")
						.class("lines")
						.attr("aria-hidden", "true")
						.onMount(paintsChalk({ marks: marksOf({ isFresh, notes: here, openedAt, replays, wiped: wiped.filter((rub) => rub.part === part) }) })),
				!isFlipped && here.map((note) => chalk(h, note, options)),
				!isFlipped && busy.filter((each) => each.part === part).map((each) => hand(h, each)),
				over?.(part),
			);
	});
}
