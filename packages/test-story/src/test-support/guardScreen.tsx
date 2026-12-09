import { Effect } from "effect";
import { act as unmarkedAct } from "react";
import type { RootOptions } from "react-dom/client";
import { act, type Rendered, render } from "#client/adapters/react.ts";
import { expectCaughtError } from "#server/consoleErrorGuard.ts";
import { storyKit } from "#server/storyKit.ts";
import { BrokenScreen, FailureBoundary } from "#test/failureBoundary.tsx";
import { StatusScreen } from "#test/StatusScreen.tsx";

export class ScreenFailure extends Error {}

export const guardScreen = storyKit({
	clock: "test",
	create: (): { roots: Rendered[] } => ({ roots: [] }),
	inspect: ({ roots }) => roots.map(({ container }) => container.innerHTML),
	name: "console error guard",
	stages: ["screen"],
	verbs: (state, story) => ({
		alert: () => Effect.sync(() => state.roots.at(-1)?.container.querySelector('[role="alert"]')?.textContent ?? "no alert"),
		expectCaughtError,
		heading: () => Effect.sync(() => state.roots.at(-1)?.container.querySelector("h1")?.textContent ?? "no heading"),
		holdsConsoleError: () =>
			Effect.sync(() => {
				story.tell("replace console.error without restoring it");
				console.error = () => undefined;
			}),
		openScreen: (failure: Error | null, options?: RootOptions, warning = false) =>
			Effect.gen(function* () {
				story.tell(failure === null ? "open a screen without a failure" : `open a screen that throws ${failure.name}: ${failure.message}`);
				const view = yield* render(
					<FailureBoundary warning={warning}>{failure ? <BrokenScreen failure={failure} /> : <h1>Screen ready</h1>}</FailureBoundary>,
					options,
				);
				state.roots.push(view);
			}),
		status: () => act(Effect.void).pipe(Effect.map(() => state.roots.at(-1)?.container.querySelector("output")?.textContent ?? "no status")),
		updatesInUnmarkedAct: () =>
			Effect.gen(function* () {
				story.tell("open a status screen and update it inside React's own act, which leaves the act environment unset");
				const updates: ((status: string) => void)[] = [];
				state.roots.push(yield* render(<StatusScreen exposes={(update) => updates.push(update)} />));
				unmarkedAct(() => {
					for (const update of updates) {
						update("updated");
					}
				});
			}),
		updatesOutsideAct: () =>
			Effect.gen(function* () {
				story.tell("open a status screen and update it outside React's act");
				const updates: ((status: string) => void)[] = [];
				state.roots.push(yield* render(<StatusScreen exposes={(update) => updates.push(update)} />));
				for (const update of updates) {
					update("updated");
				}
			}),
	}),
});
