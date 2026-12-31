import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { art } from "#client/scenes/art.ts";
import { ITEMS, shoppingList } from "#client/scenes/ask/shoppingList.ts";
import { fitted } from "#client/scenes/fitted.ts";
import { type Add, appName, isOwn, type Order } from "#client/scenes/order.ts";

interface Garden<M> {
	readonly bought: readonly boolean[];
	readonly order: typeof Order.Type;
	readonly ticks: (item: number) => M;
}

interface Piece<M> {
	readonly children?: View.Children<M, never>;
	readonly from: string;
	readonly name: string;
	readonly rises?: boolean;
	readonly wait: number;
}

function grows<M>(h: Html.H<M>, { children, from, name, rises = false, wait }: Piece<M>) {
	return h.g
		.key(name)
		.class("grows", rises && "rises")
		.style({ "--wait": `${wait}s`, transformOrigin: from })
		.children(art(h, name), children ?? []);
}

function dueNow({ bought, order }: Pick<Garden<unknown>, "bought" | "order">) {
	const next = ITEMS.find((_, item) => bought[item] !== true) ?? "all done";
	return isOwn(order) ? "Ding!" : `${next.charAt(0).toUpperCase()}${next.slice(1)}!`;
}

function titleOf(order: typeof Order.Type) {
	if (isOwn(order)) {
		return appName(order);
	}
	return order.adds.includes("login") ? "Alice’s list" : "Shopping";
}

// What grows for each thing that somebody asks for. Everything lies in public/art.svg where it lies in the scene.
function wishes<M>(h: Html.H<M>, { bought, order, ticks }: Garden<M>): Record<Exclude<Add, "live">, View.Children<M, never>> {
	return {
		bell: [
			grows(h, { from: "292px 350px", name: "bell-stem", rises: true, wait: 0 }),
			grows(h, { from: "290px 262px", name: "bell-leaf", wait: 0.25 }),
			grows(h, { from: "328px 176px", name: "bell", wait: 0.3 }),
			grows(h, {
				children: [
					art(h, "bell-rings"),
					h.g
						.attrs({ "text-anchor": "middle", transform: "rotate(4 326 80)" })
						.children(
							h.svgText.attrs({ x: "326", y: "73" }).children("It’s Friday."),
							fitted(h, dueNow({ bought, order }), { room: 68, size: 14 }).class("bold").attrs({ x: "326", y: "89" }),
						),
				],
				from: "322px 150px",
				name: "bell-note",
				wait: 0.5,
			}),
		],
		chart: [1, 2, 3].map((step) => grows(h, { from: `${202 + step * 20}px 350px`, name: `lupin-${step}`, rises: true, wait: step * 0.12 - 0.12 })),
		login: [grows(h, { from: "189px 354px", name: "fence", rises: true, wait: 0 })],
		phone: [
			grows(h, { from: "122px 350px", name: "carnation-stem", rises: true, wait: 0 }),
			grows(h, { from: "112px 292px", name: "carnation-leaf", wait: 0.2 }),
			grows(h, { from: "60px 242px", name: "carnation", wait: 0.3 }),
			grows(h, {
				children: shoppingList(h, { bought, isOwn: isOwn(order), on: "phone", ticks }),
				from: "60px 212px",
				name: "phone",
				wait: 0.42,
			}),
		],
	};
}

export function garden<M>(h: Html.H<M>, plot: Garden<M>) {
	const { bought, order, ticks } = plot;
	const grown = wishes(h, plot);
	const title = titleOf(order);
	function wish(add: keyof typeof grown) {
		return h.g
			.key(add)
			.class("wish", order.adds.includes(add) && "on")
			.children(grown[add]);
	}
	return [
		wish("phone"),
		wish("bell"),
		wish("chart"),
		h.g
			.key("poppy")
			.class("poppy")
			.children(
				art(h, "poppy-stem").class("stem"),
				art(h, "poppy-leaves").class("leaves"),
				art(h, "poppy").class("bloom"),
				h.g.class("card").children(
					art(h, "card"),
					h.g
						.key(title)
						.class("title")
						.children(fitted(h, title, { room: 92, size: 14 }).class("bold").attrs({ x: "143", y: "108.5" })),
					shoppingList(h, { bought, isOwn: isOwn(order), on: "page", ticks }),
				),
			),
		wish("login"),
	];
}
