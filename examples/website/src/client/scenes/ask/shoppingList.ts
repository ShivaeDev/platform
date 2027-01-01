import type { Html } from "effect/ui/html";
import { type AppOrder, isOwnWish } from "#client/scenes/AppOrder.ts";

export interface ShoppingListProps<M> {
	readonly isItemBought: readonly boolean[];
	readonly onPressShoppingItem: (item: number) => M;
	readonly order: typeof AppOrder.Type;
}

export const SHOPPING_ITEMS = [
	{ name: "oat milk", placeholderWidth: 58 },
	{ name: "bread", placeholderWidth: 40 },
	{ name: "more chalk", placeholderWidth: 66 },
];
const LAYOUTS = {
	card: { boxSize: 10, placeholderScale: 1, rowDistance: 17.5, rowWidth: 98, textX: 16, x: 143, y: 123 },
	phone: { boxSize: 9, placeholderScale: 0.27, rowDistance: 13.5, rowWidth: 38, textX: 13, x: 46, y: 199 },
};

// The list in the small app that the first scene draws, on the card at the flower and again on a phone. Both show the same items, so an item that is
// ticked off on one is ticked off on the other. Lines stand for the text on the small phone, and in an app that the visitor made up: it is no
// shopping list.
export function shoppingList<M>(h: Html.H<M>, place: keyof typeof LAYOUTS, { isItemBought, onPressShoppingItem, order }: ShoppingListProps<M>) {
	const { boxSize, placeholderScale, rowDistance, rowWidth, textX, x, y } = LAYOUTS[place];
	const hasPlaceholders = place === "phone" || isOwnWish(order);
	return SHOPPING_ITEMS.map(({ name, placeholderWidth }, item) => {
		const isBought = isItemBought[item] === true;
		return h.g
			.key(name)
			.class("shopping-item", isBought && "is-bought")
			.attrs({
				"aria-checked": `${isBought}`,
				"aria-label": name,
				role: "checkbox",
				tabindex: "0",
				transform: `translate(${x} ${y + item * rowDistance})`,
			})
			.on("click", onPressShoppingItem(item))
			.on("keydown", ({ key }) => (key === " " || key === "Enter" ? onPressShoppingItem(item) : undefined), { preventDefault: true })
			.children(
				h.rect.class("press-area").attrs({ height: `${boxSize + 7}`, width: `${rowWidth}`, x: "-4", y: "-3.5" }),
				h.rect.class("checkbox").attrs({ height: `${boxSize}`, rx: "2", width: `${boxSize}` }),
				isBought
					&& h.path
						.class("check-mark")
						.attr("d", `M${boxSize * 0.2} ${boxSize * 0.5}l${boxSize * 0.25} ${boxSize * 0.25} ${boxSize * 0.4} ${-boxSize * 0.5}`),
				hasPlaceholders
					? h.path.class("text-placeholder").attr("d", `M${textX} 5h${placeholderWidth * placeholderScale}`)
					: h.svgText.attrs({ x: `${textX}`, y: "9" }).children(name),
			);
	});
}
