import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { chalk, type Showing } from "#client/chalk.ts";
import { creature } from "#client/creature.ts";
import { diagram } from "#client/diagram.ts";
import { busyHands, hand } from "#client/hands.ts";
import { parts } from "#client/parts.ts";
import { type Chalk, type Face, type PARTS, type Rubbed, TOLD } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];
type Told = (typeof TOLD)[number];
type Note = typeof Chalk.Type;

interface Sheet<M, R1, R2> extends Showing<M> {
	readonly awake?: readonly Note[];
	readonly code?: ((part: Told) => View.Content<M, R1>) | undefined;
	readonly flipped: Told | null;
	readonly flips?: ((part: Told) => M) | undefined;
	readonly newRubs?: readonly (typeof Rubbed.Type)[];
	readonly notes: readonly Note[];
	readonly over?: ((part: Part) => View.Content<M, R2> | false) | undefined;
	readonly sleepers: readonly (typeof Face.Type)[];
}

const CREATURES_FIT = 6;
const SHEETS = ["hero", "diagram", "live", "forms", "jobs", "accounts"] as const satisfies readonly Part[];

function sleeping<M>(h: Html.H<M>, part: Told, { awake = [], sleepers }: Pick<Sheet<M, never, never>, "awake" | "sleepers">) {
	const here = sleepers.filter(({ id }) => TOLD[id % TOLD.length] === part).slice(0, CREATURES_FIT);
	return h.div.class("perch").children(
		here.map((face) => {
			const last = awake.find(({ by }) => by.id === face.id);
			return h.span
				.key(`${face.id}-${last?.id ?? 0}`)
				.class("sleeper", last !== undefined && (last.stage === "drawing" ? "away" : "returns"))
				.attr("title", `${face.name} is here`)
				.children(creature(h, face, "nothing", true), h.small(face.name));
		}),
	);
}

function told<M, R1, R2>(h: Html.H<M>, part: Told, options: Sheet<M, R1, R2>) {
	const { code, flipped, flips } = options;
	const { text, title } = parts[part];
	function flip(words: string) {
		return flips !== undefined && h.button.class("flip").attr("type", "button").on("click", flips(part)).children(words);
	}
	return [
		sleeping(h, part, options),
		flipped === part
			? h.div.class("back").children(flip("Back"), code?.(part))
			: h.div.class("face").children(part === "hero" ? h.h1(title) : h.h2(title), h.p.class("text").children(text), flip("See the code")),
	];
}

// A computer puts the sheets next to each other and a phone below each other. Everything on one is sized by its width.
export function sheet<M, R1 = never, R2 = never>(h: Html.H<M>, options: Sheet<M, R1, R2>) {
	const { flipped, isFresh, notes, over, newRubs = [], replays = false } = options;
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
				!isFlipped && here.map((note) => chalk(h, note, options)),
				!isFlipped && busy.filter((each) => each.part === part).map((each) => hand(h, each)),
				over?.(part),
			);
	});
}
