import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { type AppOrder, appName, type Feature, isOwnWish } from "#client/scenes/AppOrder.ts";
import { art } from "#client/scenes/art.ts";
import { SHOPPING_ITEMS, shoppingList } from "#client/scenes/ask/shoppingList.ts";
import { fittedText } from "#client/scenes/fittedText.ts";

interface GardenProps<M> {
	readonly isItemBought: readonly boolean[];
	readonly onPressShoppingItem: (item: number) => M;
	readonly order: typeof AppOrder.Type;
}

interface PlantPart<M> {
	readonly children?: View.Children<M, never>;
	readonly delaySeconds: number;
	readonly drawing: string;
	readonly growsFrom: string;
	readonly isRooted?: boolean;
}

function plantPart<M>(h: Html.H<M>, { children, delaySeconds, drawing, growsFrom, isRooted = false }: PlantPart<M>) {
	return h.g
		.key(drawing)
		.class("plant-part", isRooted && "is-rooted")
		.style({ "--delay": `${delaySeconds}s`, transformOrigin: growsFrom })
		.children(art(h, drawing), children ?? []);
}

function reminderText({ isItemBought, order }: Pick<GardenProps<unknown>, "isItemBought" | "order">) {
	if (isOwnWish(order)) {
		return "Ding!";
	}
	const reminder = SHOPPING_ITEMS.find((_, item) => isItemBought[item] !== true) ?? "all done";
	return `${reminder.charAt(0).toUpperCase()}${reminder.slice(1)}!`;
}

function appTitle(order: typeof AppOrder.Type) {
	if (isOwnWish(order)) {
		return appName(order);
	}
	return order.features.includes("login") ? "Alice’s list" : "Shopping";
}

// The plant that grows for each feature. "live" has none, because a friend comes flying for it. Every drawing in public/art.svg already has its place
// in this scene, so only `growsFrom`, the point that a part grows out of, is given here.
function featurePlants<M>(h: Html.H<M>, props: GardenProps<M>): Record<Exclude<Feature, "live">, View.Children<M, never>> {
	return {
		bell: [
			plantPart(h, { delaySeconds: 0, drawing: "bell-stem", growsFrom: "292px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.25, drawing: "bell-leaf", growsFrom: "290px 262px" }),
			plantPart(h, { delaySeconds: 0.3, drawing: "bell", growsFrom: "328px 176px" }),
			plantPart(h, {
				children: [
					art(h, "bell-rings"),
					h.g
						.attrs({ "text-anchor": "middle", transform: "rotate(4 326 80)" })
						.children(
							h.svgText.attrs({ x: "326", y: "73" }).children("It’s Friday."),
							fittedText(h, reminderText(props), { maxFontSize: 14, maxWidth: 68 }).class("bold").attrs({ x: "326", y: "89" }),
						),
				],
				delaySeconds: 0.5,
				drawing: "bell-note",
				growsFrom: "322px 150px",
			}),
		],
		chart: [0, 1, 2].map((index) =>
			plantPart(h, { delaySeconds: index * 0.12, drawing: `lupin-${index + 1}`, growsFrom: `${222 + index * 20}px 350px`, isRooted: true }),
		),
		login: [plantPart(h, { delaySeconds: 0, drawing: "fence", growsFrom: "189px 354px", isRooted: true })],
		phone: [
			plantPart(h, { delaySeconds: 0, drawing: "carnation-stem", growsFrom: "122px 350px", isRooted: true }),
			plantPart(h, { delaySeconds: 0.2, drawing: "carnation-leaf", growsFrom: "112px 292px" }),
			plantPart(h, { delaySeconds: 0.3, drawing: "carnation", growsFrom: "60px 242px" }),
			plantPart(h, {
				children: shoppingList(h, { ...props, isOwnWish: isOwnWish(props.order), place: "phone" }),
				delaySeconds: 0.42,
				drawing: "phone",
				growsFrom: "60px 212px",
			}),
		],
	};
}

function poppyWithApp<M>(h: Html.H<M>, { isItemBought, onPressShoppingItem, order }: GardenProps<M>) {
	const title = appTitle(order);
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
			shoppingList(h, { isItemBought, isOwnWish: isOwnWish(order), onPressShoppingItem, place: "card" }),
		),
	);
}

export function garden<M>(h: Html.H<M>, props: GardenProps<M>) {
	const plants = featurePlants(h, props);
	function plantOf(feature: keyof typeof plants) {
		return h.g
			.key(feature)
			.class("feature-plant", props.order.features.includes(feature) && "is-grown")
			.children(plants[feature]);
	}
	return [plantOf("phone"), plantOf("bell"), plantOf("chart"), poppyWithApp(h, props), plantOf("login")];
}
