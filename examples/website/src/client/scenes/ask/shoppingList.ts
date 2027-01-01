import type { Html } from "effect/ui/html";

export const SHOPPING_ITEMS = ["oat milk", "bread", "more chalk"] as const;
const PLACEHOLDER_WIDTHS = [58, 40, 66];

const LAYOUTS = {
	card: { boxSize: 10, placeholderScale: 1, rowDistance: 17.5, rowWidth: 98, textGap: 6, x: 143, y: 123 },
	phone: { boxSize: 9, placeholderScale: 0.27, rowDistance: 13.5, rowWidth: 38, textGap: 4, x: 46, y: 199 },
};
const ROW_PADDING_X = 4;
const ROW_PADDING_Y = 3.5;

interface ShoppingListProps<M> {
	readonly isItemBought: readonly boolean[];
	readonly isOwnWish: boolean;
	readonly onPressShoppingItem: (item: number) => M;
	readonly place: keyof typeof LAYOUTS;
}

function checkMarkPath(x: number, y: number, boxSize: number) {
	return `M${x + boxSize * 0.2} ${y + boxSize * 0.5}l${boxSize * 0.25} ${boxSize * 0.25} ${boxSize * 0.4} ${-boxSize * 0.5}`;
}

function itemText<M>(h: Html.H<M>, item: number, { isOwnWish, place }: ShoppingListProps<M>, x: number, y: number) {
	const placeholderWidth = (PLACEHOLDER_WIDTHS[item] ?? 0) * LAYOUTS[place].placeholderScale;
	return place === "phone" || isOwnWish
		? h.path.class("text-placeholder").attr("d", `M${x} ${y + 5}h${placeholderWidth}`)
		: h.svgText.attrs({ x: `${x}`, y: `${y + 9}` }).children(SHOPPING_ITEMS[item] ?? "");
}

// The list in the small app that the first scene draws, on the card at the flower and again on a phone. Both show the same items, so an item that is
// ticked off on one is ticked off on the other. Lines stand for the text on the small phone, and in an app that the visitor made up: it is no
// shopping list.
export function shoppingList<M>(h: Html.H<M>, props: ShoppingListProps<M>) {
	const { isItemBought, onPressShoppingItem, place } = props;
	const { boxSize, rowDistance, rowWidth, textGap, x, y: firstRowY } = LAYOUTS[place];
	return SHOPPING_ITEMS.map((name, item) => {
		const y = firstRowY + item * rowDistance;
		const isBought = isItemBought[item] === true;
		return h.g
			.key(name)
			.class("shopping-item", isBought && "is-bought")
			.attrs({ "aria-checked": `${isBought}`, "aria-label": name, role: "checkbox", tabindex: "0" })
			.on("click", onPressShoppingItem(item))
			.on("keydown", ({ key }) => (key === " " || key === "Enter" ? onPressShoppingItem(item) : undefined), { preventDefault: true })
			.children(
				h.rect
					.class("press-area")
					.attrs({ height: `${boxSize + 2 * ROW_PADDING_Y}`, width: `${rowWidth}`, x: `${x - ROW_PADDING_X}`, y: `${y - ROW_PADDING_Y}` }),
				h.rect.class("checkbox").attrs({ height: `${boxSize}`, rx: "2", width: `${boxSize}`, x: `${x}`, y: `${y}` }),
				isBought && h.path.class("check-mark").attr("d", checkMarkPath(x, y, boxSize)),
				itemText(h, item, props, x + boxSize + textGap, y),
			);
	});
}
