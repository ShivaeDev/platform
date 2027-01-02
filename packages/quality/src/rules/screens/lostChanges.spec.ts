import { expect } from "vitest";
import { lostChange } from "#rules/screens/lostChange.ts";
import { nativeCastTypes } from "#test/nativeCastTypes.ts";
import { repositoryHas, repositoryShows, ruleStory } from "#test/ruleStory.ts";

const ASKS = `export interface SetOrGoTo { readonly _tag: "Stepped" }
export interface Steps {
	readonly goTo: (href: string) => SetOrGoTo;
	readonly set: (fields: object) => SetOrGoTo;
}`;

const PAGE = `import type { Html } from "effect/ui/html";
import type { SetOrGoTo, Steps } from "@shivaedev/client/ui/Asks.ts";

interface Picked { readonly _tag: "Picked"; readonly id: number }
declare function Picked(id: number): Picked;
declare function pause(): void;
declare function play(): Promise<void>;
declare function does(press: () => SetOrGoTo | void): SetOrGoTo;
declare const store: { set(fields: object): void };
declare const worker: { on(event: "message", hears: (id: number) => void): void };

export function controls(h: Html.H<SetOrGoTo | Picked>, { goTo, set }: Steps) {
	return h.div(
		h.button.on("click", () => { set({ open: true }); }), // reported: Drops what set(…) gives
		h.button.on("click", () => { pause(); goTo("/"); }), // reported: Drops what goTo(…) gives
		h.button.on("click", () => { Picked(1); }), // reported: Drops what Picked(…) gives
		h.button.on("click", () => { set({ open: true }); return Picked(1); }), // reported: Drops what set(…) gives
		h.button.on("click", does(() => { pause(); set({ open: true }); })), // reported: Drops what set(…) gives
		h.button.on("click", does(() => { pause(); return set({ open: true }); })),
		h.button.on("click", () => { pause(); return set({ open: true }); }),
		h.button.on("click", () => { pause(); void play(); play(); store.set({ open: true }); }),
		h.button.on("click", set({ open: true })),
		h.input.on("keydown", ({ key }) => (key === "Enter" ? goTo("/") : undefined)),
	);
}

export function share(h: Html.H<never>, { fail, set }: { readonly fail: () => never; readonly set: (to: number) => never }) {
	return h.div(
		h.button.on("click", () => { set(7); }), // reported: Drops what set(…) gives
		h.button.on("click", () => { fail(); }),
	);
}

export function row<M>(h: Html.H<M>, onPick: (id: number) => M) {
	return h.button.on("click", () => { onPick(1); }); // reported: Drops what onPick(…) gives
}

export const picker: { readonly onEmit: { readonly Picked: () => Picked | undefined } } = {
	onEmit: { Picked: () => { Picked(2); } }, // reported: Drops what Picked(…) gives
};
worker.on("message", (id) => { Picked(id); });
`;

ruleStory.it(
	"screens/lost-change reports a change that a handler makes and does not give back",
	[
		nativeCastTypes,
		repositoryHas({ content: ASKS, path: "node_modules/@shivaedev/client/dist/ui/Asks.d.ts" }),
		repositoryHas({
			content: '{ "exports": { "./*.ts": "./dist/*.d.ts" }, "name": "@shivaedev/client" }',
			path: "node_modules/@shivaedev/client/package.json",
		}),
		repositoryShows({ "src/controls.ts": PAGE }),
	],
	function* ({ check, marked }) {
		yield* check(lostChange);

		expect(yield* marked()).toStrictEqual({ "src/controls.ts": PAGE });
	},
);
