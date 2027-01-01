import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { garden } from "#client/scenes/ask/garden.ts";
import type { Order } from "#client/scenes/order.ts";
import { sheetOf } from "#client/sheetOf.ts";

interface Stage<M> {
	readonly at: number;
	readonly bought: readonly boolean[];
	readonly hops: number;
	readonly order: typeof Order.Type;
	readonly pours: boolean;
	readonly ticked: (item: number) => M;
	readonly visits: number | null;
	readonly wakes: boolean;
}

const DROPS = [-57, -52, -46];

function agent<M>(h: Html.H<M>, { at, hops, pours }: Pick<Stage<M>, "at" | "hops" | "pours">) {
	const drops = DROPS.map((x, index) =>
		h.ellipse
			.key(`${x}`)
			.class("drop")
			.attrs({ cx: `${x}`, cy: "-24", rx: "1.8", ry: "3.4" })
			.style({ "--wait": `${index * 0.09}s` }),
	);
	return h.g
		.key("agent")
		.class("agent")
		.style({ transform: `translate(${at}px, 346px)` })
		.children(
			h.g
				.key(`${hops}`)
				.class(hops > 0 && "waters")
				.children(art(h, "agent"), art(h, "agent-waters"), art(h, "can").class("can"), pours && drops),
		);
}

function you<M>(h: Html.H<M>, wakes: boolean) {
	return h.g
		.key("you")
		.class("you", wakes && "wakes")
		.children(
			h.g.attr("transform", "translate(56 345) scale(1.12)").children(art(h, "sleeper").class("asleep")),
			h.g.attr("transform", "translate(62 346) scale(1.25)").children(art(h, "awake").class("awake")),
		);
}

// Somebody else who has the list open. They wait outside the picture until the app updates live.
function friend<M>(h: Html.H<M>, visits: number | null) {
	const to = visits === null ? "430px, 40px" : `${258 + visits * 4}px, ${150 + visits * 18}px`;
	return h.g
		.key("friend")
		.class("friend", visits === null && "away")
		.style({ transform: `translate(${to})` })
		.children(h.g.class("hovers-here").children(art(h, "bob")));
}

export function askStage<M>(h: Html.H<M>, { bought, order, ticked, visits, wakes, ...walks }: Stage<M>) {
	return sheetOf(h, "ask-stage").children(
		h.svg
			.attrs({ "aria-label": "A flower with a small app in it. What you ask for grows around it.", role: "group", viewBox: "0 26 376 372" })
			.children(
				garden(h, { bought, order, ticks: ticked }),
				you(h, wakes),
				agent(h, walks),
				h.g
					.key("labels")
					.class("labels")
					.attr("text-anchor", "middle")
					.children(h.svgText.attrs({ x: "58", y: "373" }).children("you"), h.svgText.attrs({ x: "328", y: "373" }).children("your agent")),
				friend(h, visits),
			),
	);
}
