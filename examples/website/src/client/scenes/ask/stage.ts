import type { Html } from "effect/ui/html";
import type { AppOrder } from "#client/scenes/AppOrder.ts";
import { art } from "#client/scenes/art.ts";
import { garden } from "#client/scenes/ask/garden.ts";
import { sheetFrame } from "#client/sheetFrame.ts";

interface AskStageProps<M> {
	readonly agentX: number;
	readonly isDrawnVisitorAwake: boolean;
	readonly isItemBought: readonly boolean[];
	readonly isWatering: boolean;
	readonly itemAtFriend: number | null;
	readonly onPressShoppingItem: (item: number) => M;
	readonly order: typeof AppOrder.Type;
	readonly wateringCount: number;
}

const WATER_DROP_XS = [-57, -52, -46];

function waterDrops<M>(h: Html.H<M>) {
	return WATER_DROP_XS.map((x, index) =>
		h.ellipse
			.key(`${x}`)
			.class("water-drop")
			.attrs({ cx: `${x}`, cy: "-24", rx: "1.8", ry: "3.4" })
			.style({ "--delay": `${index * 0.09}s` }),
	);
}

// The key makes a new element for every watering, so that the animation starts again when one follows another.
function agent<M>(h: Html.H<M>, { agentX, isWatering, wateringCount }: Pick<AskStageProps<M>, "agentX" | "isWatering" | "wateringCount">) {
	return h.g
		.key("agent")
		.class("agent")
		.style({ transform: `translate(${agentX}px, 346px)` })
		.children(
			h.g
				.key(`${wateringCount}`)
				.class(isWatering && "is-watering")
				.children(art(h, "agent"), art(h, "agent-waters"), art(h, "can").class("watering-can"), isWatering && waterDrops(h)),
		);
}

function drawnVisitor<M>(h: Html.H<M>, isAwake: boolean) {
	return h.g
		.key("visitor")
		.class("drawn-visitor", isAwake && "is-awake")
		.children(
			h.g.attr("transform", "translate(56 345) scale(1.12)").children(art(h, "sleeper").class("sleeping-visitor")),
			h.g.attr("transform", "translate(62 346) scale(1.25)").children(art(h, "awake").class("waking-visitor")),
		);
}

function friend<M>(h: Html.H<M>, item: number | null) {
	const isAway = item === null;
	const position = isAway ? "430px, 40px" : `${258 + item * 4}px, ${150 + item * 18}px`;
	return h.g
		.key("friend")
		.class("friend", isAway && "is-away")
		.style({ transform: `translate(${position})` })
		.children(h.g.class("hovering-friend").children(art(h, "bob")));
}

// The drawing of the first scene. A poppy holds a card with a small app, and a plant grows around it for each feature that the visitor adds. The
// agent waters the new plant while the visitor, drawn as a small figure, sleeps. Once the app updates live, a friend flies to the items of its
// shopping list and ticks them off.
export function askStage<M>(h: Html.H<M>, props: AskStageProps<M>) {
	const { agentX, isDrawnVisitorAwake, isItemBought, isWatering, itemAtFriend, onPressShoppingItem, order, wateringCount } = props;
	return sheetFrame(h, "ask-stage").children(
		h.svg
			.attrs({ "aria-label": "A flower with a small app in it. What you ask for grows around it.", role: "group", viewBox: "0 26 376 372" })
			.children(
				garden(h, { isItemBought, onPressShoppingItem, order }),
				drawnVisitor(h, isDrawnVisitorAwake),
				agent(h, { agentX, isWatering, wateringCount }),
				h.g
					.key("labels")
					.class("labels")
					.attr("text-anchor", "middle")
					.children(h.svgText.attrs({ x: "58", y: "373" }).children("you"), h.svgText.attrs({ x: "328", y: "373" }).children("your agent")),
				friend(h, itemAtFriend),
			),
	);
}
