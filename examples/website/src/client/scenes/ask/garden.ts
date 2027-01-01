import { String } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { appName, type Feature, isOwnWish } from "#client/scenes/AppOrder.ts";
import { art } from "#client/scenes/art.ts";
import { SHOPPING_ITEMS, type ShoppingListProps, shoppingList } from "#client/scenes/ask/shoppingList.ts";
import { fittedText } from "#client/scenes/fittedText.ts";

interface PlantPart {
	readonly delaySeconds: number;
	readonly drawing: string;
	readonly growsFrom: string;
	readonly isRooted?: boolean;
}

function plantPart<M>(h: Html.H<M>, { delaySeconds, drawing, growsFrom, isRooted = false }: PlantPart, content: View.Children<M, never> = []) {
	return h.g
		.key(drawing)
		.class("plant-part", isRooted && "is-rooted")
		.style({ "--delay": `${delaySeconds}s`, transformOrigin: growsFrom })
		.children(art(h, drawing), content);
}

function reminderNote<M>(h: Html.H<M>, { isItemBought, order }: ShoppingListProps<M>) {
	const itemToBuy = SHOPPING_ITEMS.find((_, item) => isItemBought[item] !== true);
	const reminder = isOwnWish(order) ? "Ding!" : `${String.capitalize(itemToBuy?.name ?? "all done")}!`;
	return [
		art(h, "bell-rings"),
		h.g
			.attrs({ "text-anchor": "middle", transform: "rotate(4 326 80)" })
			.children(
				h.svgText.attrs({ x: "326", y: "73" }).children("It’s Friday."),
				fittedText(h, reminder, { maxFontSize: 14, maxWidth: 68 }).class("bold").attrs({ x: "326", y: "89" }),
			),
	];
}

function appTitle(order: ShoppingListProps<unknown>["order"]) {
	if (isOwnWish(order)) {
		return appName(order);
	}
	return order.features.includes("login") ? "Alice’s list" : "Shopping";
}

function poppyWithApp<M>(h: Html.H<M>, props: ShoppingListProps<M>) {
	const title = appTitle(props.order);
	return h.g.key("poppy").children(
		art(h, "poppy-stem").class("poppy-stem"),
		art(h, "poppy-leaves").class("poppy-leaves"),
		art(h, "poppy").class("poppy-head"),
		h.g.class("app-card").children(
			art(h, "card"),
			h.g
				.key(title)
				.class("app-title")
				.children(fittedText(h, title, { maxFontSize: 14, maxWidth: 92 }).class("bold").attrs({ x: "143", y: "108.5" })),
			shoppingList(h, "card", props),
		),
	);
}

// The poppy that holds the app, and around it the plant that grows for each feature. "live" has none, because a friend comes flying for it. Every
// drawing in public/art.svg already has its place in this scene, so only `growsFrom`, the point that a part grows out of, is given here.
export function garden<M>(h: Html.H<M>, props: ShoppingListProps<M>) {
	function plant(feature: Feature, parts: View.Children<M, never>) {
		return h.g
			.key(feature)
			.class("feature-plant", props.order.features.includes(feature) && "is-grown")
			.children(parts);
	}
	return [
		plant("phone", [
			plantPart(h, { delaySeconds: 0, drawing: "carnation-stem", growsFrom: "122px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.2, drawing: "carnation-leaf", growsFrom: "112px 292px" }),
			plantPart(h, { delaySeconds: 0.3, drawing: "carnation", growsFrom: "60px 242px" }),
			plantPart(h, { delaySeconds: 0.42, drawing: "phone", growsFrom: "60px 212px" }, shoppingList(h, "phone", props)),
		]),
		plant("bell", [
			plantPart(h, { delaySeconds: 0, drawing: "bell-stem", growsFrom: "292px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.25, drawing: "bell-leaf", growsFrom: "290px 262px" }),
			plantPart(h, { delaySeconds: 0.3, drawing: "bell", growsFrom: "328px 176px" }),
			plantPart(h, { delaySeconds: 0.5, drawing: "bell-note", growsFrom: "322px 150px" }, reminderNote(h, props)),
		]),
		plant("chart", [
			plantPart(h, { delaySeconds: 0, drawing: "lupin-1", growsFrom: "222px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.12, drawing: "lupin-2", growsFrom: "242px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.24, drawing: "lupin-3", growsFrom: "262px 350px", isRooted: true }),
		]),
		poppyWithApp(h, props),
		plant("login", [plantPart(h, { delaySeconds: 0, drawing: "fence", growsFrom: "189px 354px", isRooted: true })]),
	];
}
