import { Mount, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { chalk, type Showing } from "#client/chalk.ts";
import { chalkPointer, type Touch } from "#client/chalkPointer.ts";
import { creature } from "#client/creature.ts";
import { diagram } from "#client/diagram.ts";
import { parts } from "#client/parts.ts";
import { type Chalk, type Face, PARTS } from "#modules/chalk/shapes.ts";

type Part = (typeof PARTS)[number];

interface Sheet<M, R1, R2> extends Showing<M> {
	readonly code?: ((part: Part) => View.Content<M, R1>) | undefined;
	readonly flipped: Part | null;
	readonly flips?: ((part: Part) => M) | undefined;
	readonly notes: readonly (typeof Chalk.Type)[];
	readonly over?: ((part: Part) => View.Content<M, R2> | false) | undefined;
	readonly sleepers: readonly (typeof Face.Type)[];
	readonly touches?: ((part: Part, touch: Touch) => M) | undefined;
}

const CREATURES_FIT = 6;

function sleeping<M>(h: Html.H<M>, part: Part, { isFresh, notes, sleepers }: Pick<Sheet<M, never, never>, "isFresh" | "notes" | "sleepers">) {
	const here = sleepers.filter(({ id }) => PARTS[id % PARTS.length] === part).slice(0, CREATURES_FIT);
	return h.div.class("perch").children(
		here.map((face) => {
			const last = notes.find(({ by }) => by.id === face.id);
			return h.span
				.key(`${face.id}-${last?.id ?? 0}`)
				.class("sleeper", last !== undefined && isFresh(last) && "returns")
				.attr("title", `${face.name} is here`)
				.children(creature(h, face, "nothing", true), h.small(face.name));
		}),
	);
}

export function sheet<M, R1 = never, R2 = never>(h: Html.H<M>, options: Sheet<M, R1, R2>) {
	const { code, flipped, flips, notes, over, touches } = options;
	return PARTS.map((part) => {
		const { text, title } = parts[part];
		const isFlipped = flipped === part;
		const words = [
			part === "hero" ? h.h1(title) : h.h2(title),
			h.p.class("text").children(text),
			flips !== undefined && h.button.class("flip").attr("type", "button").on("click", flips(part)).children("See the code"),
		];
		const back = [flips !== undefined && h.button.class("flip").attr("type", "button").on("click", flips(part)).children("Back"), code?.(part)];
		const section = h.section
			.key(part)
			.class("part", part, isFlipped && "flipped")
			.children(
				sleeping(h, part, options),
				h.div.class(isFlipped ? "back" : "face").children(isFlipped ? back : words),
				part === "hero" && !isFlipped && diagram(h),
				!isFlipped && notes.filter((note) => note.part === part).map((note) => chalk(h, note, options)),
				!isFlipped && over?.(part),
			);
		return touches === undefined || isFlipped ? section : section.onMount(chalkPointer().pipe(Mount.map((touch) => touches(part, touch))));
	});
}
