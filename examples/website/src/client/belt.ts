import type { Html } from "effect/ui/html";
import { creature, INK } from "#client/creature.ts";
import type { Chalk } from "#modules/chalk/shapes.ts";

const STATIONS = [
	{ name: "Queue", stage: "waiting" },
	{ name: "Check", stage: "checking" },
	{ name: "On everybody’s page", stage: "live" },
	{ name: "Janitor", stage: "swept" },
];
const WORDS = {
	checking: "is read by the check",
	live: "waits for the janitor",
	refused: "was refused",
	swept: "was swept away",
	waiting: "waits in PostgreSQL",
	wiped: "was wiped away",
};

// Each note is one crate, and the stage in its row says where it stands. So it moves in every window as soon as a job writes that row.
export function belt<M>(h: Html.H<M>, notes: readonly (typeof Chalk.Type)[], openedAt: number) {
	return h.section
		.class("belt")
		.attr("aria-label", "Jobs at work")
		.children(
			h.div.class("stations").children(STATIONS.map(({ name, stage }) => h.span.key(stage).class(stage).children(name))),
			h.ol.class("track").children(
				notes.slice(0, 14).map(({ by, createdAt, id, stage }) =>
					h.li
						.key(`${id}`)
						.class("crate", stage)
						.style({ "--age": `-${Math.max(0, Math.round((openedAt - createdAt.epochMilliseconds) / 1000))}s`, "--ink": INK[by.colour] })
						.attr("title", `${by.name}’s note ${WORDS[stage]}`)
						.children(creature(h, by, "nothing"), h.span.class("kit-hidden").children(`${by.name}’s note ${WORDS[stage]}`)),
				),
			),
		);
}
