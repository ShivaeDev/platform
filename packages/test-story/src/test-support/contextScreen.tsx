import { Effect, Layer } from "effect";
import type { ReactNode } from "react";
import { prerender } from "react-dom/static";
import { type Rendered, render } from "#client/adapters/react.ts";
import { inServerRender } from "#server/domDocument.ts";
import { storyKit } from "#server/storyKit.ts";
import { ThemedScreen, ThemeName } from "#test/ThemedScreen.tsx";

const prerenderedThemedScreen = Effect.promise(async () => {
	const loaded = new Promise<string>((resolve) => {
		setTimeout(() => resolve("Loaded on the server"), 0);
	});
	const { prelude } = await prerender(<ThemedScreen loaded={loaded} />);
	return new Response(prelude).text();
});

export const contextScreen = storyKit({
	clock: "test",
	create: () => ({}),
	// Vitest builds the layer before the file's first story, so that story renders what an earlier render on its worker left behind.
	layer: Layer.effectDiscard(prerenderedThemedScreen),
	name: "themed screen",
	stages: ["screen"],
	verbs: (_engine, story) => {
		const roots: Rendered[] = [];
		function open(line: string, node: ReactNode) {
			story.tell(line);
			return render(node).pipe(
				Effect.tap((view) => Effect.sync(() => roots.push(view))),
				Effect.asVoid,
			);
		}
		function screen() {
			const view = roots.at(-1);
			if (view === undefined) {
				throw new Error("No screen is open");
			}
			return view.container;
		}
		return {
			openThemedScreen: () =>
				open("render a screen that provides the theme context", <ThemedScreen loaded={Promise.resolve("Loaded in the browser")} />),
			openUnthemedScreen: () => open("render a screen that reads the theme context outside any provider", <ThemeName />),
			serverRendersThemedScreen: () => {
				story.tell("the server renders the screen that provides the theme context before the browser starts");
				return inServerRender(prerenderedThemedScreen);
			},
			shown: () => Effect.sync(() => screen().textContent),
		};
	},
});
