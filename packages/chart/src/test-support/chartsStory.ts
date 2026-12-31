import { computeAccessibleName } from "dom-accessibility-api";
import { Effect, Function, Layer } from "effect";
import { BrowserHost } from "effect/ui/html";
import { pageState } from "@shivaedev/test-story/server/pageState.ts";
import { screenDriver } from "@shivaedev/test-story/server/screenDriver.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ChartsPage } from "#test/ChartsPage.ts";

function texts(within: Element | undefined, selector: string) {
	return [...(within?.querySelectorAll(selector) ?? [])].map((each) => each.textContent);
}

export const chartsStory = storyKit({
	*create() {
		const root = document.body.appendChild(document.createElement("div"));
		yield* Layer.build(BrowserHost.mount(ChartsPage, {}, root));
		return { root };
	},
	inspect: ({ root }) => pageState(root),
	name: "charts page",
	stages: [],
	verbs: ({ root }, { tell }) => {
		const settles = Effect.promise(() => new Promise(requestAnimationFrame));
		function plotOf(label: string) {
			return [...root.querySelectorAll("[role=slider]")].find((each) => computeAccessibleName(each) === label);
		}
		function chartOf(label: string) {
			return plotOf(label)?.closest(".chart") ?? undefined;
		}
		return {
			...screenDriver({ pending: Function.constFalse, root, tell }),
			axis: (label: string) => texts(chartOf(label), ".chart-side > span"),
			faults: () => texts(root, "[role=alert]"),
			heard: (label: string) => plotOf(label)?.getAttribute("aria-valuetext"),
			leadsTo: (label: string) => chartOf(label)?.querySelector("a")?.getAttribute("href"),
			leaves: Effect.fn("ChartsPage.leaves")(function* (label: string, pointerType = "mouse") {
				tell(`the ${pointerType} leaves ${label}`);
				plotOf(label)?.parentElement?.dispatchEvent(new PointerEvent("pointerleave", { pointerType }));
				yield* settles;
			}),
			// happy-dom lays nothing out, so the plot gets a size here. `across` runs from 0 to 1.
			pointsAt: Effect.fn("ChartsPage.pointsAt")(function* (label: string, across: number, act: "moves" | "presses" = "moves") {
				tell(`the person ${act} at ${across} of ${label}`);
				const box = plotOf(label)?.parentElement;
				if (box) {
					box.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
				}
				box?.dispatchEvent(new PointerEvent(act === "moves" ? "pointermove" : "pointerup", { clientX: across * 100, clientY: 50 }));
				yield* settles;
			}),
			seen: (label: string) => texts(chartOf(label), ".chart-tip > *"),
			types: Effect.fn("ChartsPage.types")(function* (label: string, ...keys: readonly string[]) {
				for (const key of keys) {
					tell(`the person presses ${key} on ${label}`);
					plotOf(label)?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key }));
					yield* settles;
				}
			}),
		};
	},
});
