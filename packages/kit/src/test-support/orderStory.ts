import { computeAccessibleDescription, computeAccessibleName, getRole } from "dom-accessibility-api";
import { Effect, Function, Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { OrderPage } from "#test/OrderPage.ts";

export const orderStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(BrowserHost.mount(OrderPage, {}, root));
		return root;
	},
	inspect: pageState,
	name: "order page",
	stages: [],
	verbs: (root, { tell }) => {
		const screen = screenDriver({ pending: Function.constFalse, root, tell });
		return {
			...screen,
			controls: () =>
				[...root.querySelectorAll<HTMLElement>("input, select, textarea, button, fieldset")].map((control) => {
					const says = computeAccessibleDescription(control);
					return `${getRole(control)} ${computeAccessibleName(control)}${says === "" ? "" : `: ${says}`}`;
				}),
			group: (label: string) => {
				const group = [...root.querySelectorAll("fieldset")].find((each) => computeAccessibleName(each) === label);
				return { invalid: group?.getAttribute("aria-invalid") === "true", says: group === undefined ? "" : computeAccessibleDescription(group) };
			},
			orders: Effect.fn("OrderPage.orders")(function* () {
				yield* screen.click({ name: "Order", role: "button" });
				yield* screen.settle();
			}),
			picks: (size: string) => screen.click({ label: size }),
		};
	},
});
