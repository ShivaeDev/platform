import type { Html } from "effect/ui/html";

export const ITEMS = ["oat milk", "bread", "more chalk"] as const;
const WIDTHS = [58, 40, 66];

interface List<M> {
	readonly bought: readonly boolean[];
	readonly isOwn: boolean;
	readonly on: "page" | "phone";
	readonly ticks: (item: number) => M;
}

const PLACES = {
	page: { apart: 17.5, row: 98, size: 10, x: 143, y: 123 },
	phone: { apart: 13.5, row: 38, size: 9, x: 46, y: 199 },
};

function words<M>(h: Html.H<M>, item: number, { isOwn, on }: List<M>, x: number, y: number) {
	const width = (WIDTHS[item] ?? 0) * (on === "page" ? 1 : 0.27);
	return on === "phone" || isOwn
		? h.path.class("line").attr("d", `M${x} ${y + 5}h${width}`)
		: h.svgText.attrs({ x: `${x}`, y: `${y + 9}` }).children(ITEMS[item] ?? "");
}

// The same list on the page and on the phone, so a tick on one is a tick on the other. An app that the visitor made up has no words of ours in it.
export function shoppingList<M>(h: Html.H<M>, list: List<M>) {
	const { apart, row, size, x, y: top } = PLACES[list.on];
	return ITEMS.map((name, item) => {
		const y = top + item * apart;
		const isBought = list.bought[item] === true;
		return h.g
			.key(name)
			.class("tick", isBought && "bought")
			.attrs({ "aria-checked": `${isBought}`, "aria-label": name, role: "checkbox", tabindex: "0" })
			.on("click", list.ticks(item))
			.on("keydown", ({ key }) => (key === " " || key === "Enter" ? list.ticks(item) : undefined), { preventDefault: true })
			.children(
				h.rect.class("room").attrs({ height: `${size + 7}`, width: `${row}`, x: `${x - 4}`, y: `${y - 3.5}` }),
				h.rect.class("box").attrs({ height: `${size}`, rx: "2", width: `${size}`, x: `${x}`, y: `${y}` }),
				isBought && h.path.class("yes").attr("d", `M${x + size * 0.2} ${y + size * 0.5}l${size * 0.25} ${size * 0.25} ${size * 0.4} ${-size * 0.5}`),
				words(h, item, list, x + size + (list.on === "page" ? 6 : 4), y),
			);
	});
}
