import { Effect } from "effect";
import type { ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { prerender } from "react-dom/static";
import { captureReactWarnings, type Rendered, render } from "#client/adapters/react.ts";
import { inServerRender } from "#server/domDocument.ts";
import { storyKit } from "#server/storyKit.ts";
import { BrokenScreen, FailureBoundary } from "#test/failureBoundary.tsx";
import { ThemedScreen, ThemeName } from "#test/ThemedScreen.tsx";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });

const prerenderedThemedScreen = Effect.promise(async () => {
	const loaded = new Promise<string>((resolve) => {
		setTimeout(() => resolve("Loaded on the server"), 0);
	});
	const { prelude } = await prerender(<ThemedScreen loaded={loaded} />);
	return new Response(prelude).text();
});

export const warningScreen = storyKit({
	clock: "test",
	create: () => captureReactWarnings,
	inspect: (warnings) => warnings.read(),
	name: "React warning screen",
	stages: ["screen"],
	verbs: (warnings, story) => {
		const roots: Rendered[] = [];
		function open(line: string, node: ReactNode, options?: RootOptions) {
			story.tell(line);
			return render(node, options).pipe(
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
			alert: () => Effect.sync(() => screen().querySelector('[role="alert"]')?.textContent ?? "no alert"),
			expectCaughtError: warnings.expectCaughtError,
			field: () => Effect.sync(() => screen().querySelector("input")?.value ?? "no field"),
			openCleanScreen: () => open("render a screen without warnings", <h1>Screen ready</h1>),
			openFailedScreen: (failure: Error, onCaughtError = warnings.onCaughtError) =>
				open(
					`render a screen that throws ${failure.name}: ${failure.message} inside a catch boundary`,
					<FailureBoundary>
						<BrokenScreen failure={failure} />
					</FailureBoundary>,
					{ onCaughtError },
				),
			openThemedScreen: () =>
				open("render a screen that provides the theme context", <ThemedScreen loaded={Promise.resolve("Loaded in the browser")} />),
			openUnthemedScreen: () => open("render a screen that reads the theme context outside any provider", <ThemeName />),
			openWarningScreen: () => open("render a controlled field without onChange", <input value="Uneditable screen field" />),
			prerendersThemedScreen: () => {
				story.tell("prerender the screen that provides the theme context, as a build does");
				return prerenderedThemedScreen;
			},
			serverRendersThemedScreen: () => {
				story.tell("the server renders the screen that provides the theme context before the browser starts");
				return inServerRender(prerenderedThemedScreen);
			},
			shown: () => Effect.sync(() => screen().textContent),
			warnings: () => Effect.sync(() => warnings.read()),
		};
	},
});
