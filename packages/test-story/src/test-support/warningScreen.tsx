import { Effect } from "effect";
import type { ReactNode } from "react";
import type { RootOptions } from "react-dom/client";
import { prerender } from "react-dom/static";
import { afterAll } from "vitest";
import { captureReactWarnings, type Rendered, render } from "#client/adapters/react.ts";
import { storyKit } from "#server/storyKit.ts";
import { BrokenScreen, FailureBoundary } from "#test/failureBoundary.tsx";
import { ThemedScreen, ThemeName } from "#test/ThemedScreen.tsx";

Object.assign(globalThis, { "IS_REACT_ACT_ENVIRONMENT": true });

const originalError = console.error;
// Each story releases its warning capture, so console.error is the original once the file's stories have run.
afterAll(() => {
	if (console.error !== originalError) {
		throw new Error("A React warning capture still holds console.error after the file's stories ran");
	}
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
			prerendersThemedScreen: () =>
				Effect.promise(async () => {
					story.tell("prerender the screen that provides the theme context, as a build does");
					const loaded = new Promise<string>((resolve) => {
						setTimeout(() => resolve("Loaded on the server"), 0);
					});
					const { prelude } = await prerender(<ThemedScreen loaded={loaded} />);
					return new Response(prelude).text();
				}),
			shown: () => Effect.sync(() => screen().textContent),
			warnings: () => Effect.sync(() => warnings.read()),
		};
	},
});
