import { CatchBoundary } from "@tanstack/react-router";
import { Effect } from "effect";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { expectCaughtError } from "@shivaedev/test-story/server/consoleErrorGuard.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { Says } from "#test/bare/Says.tsx";
import { Help } from "#test/notes/Help.tsx";

export const bareScreen = storyKit({
	create: () =>
		Effect.flatMap(
			expectCaughtError(() => true),
			(onCaughtError) =>
				render(
					<CatchBoundary errorComponent={Says} getResetKey={() => 0}>
						<Help />
					</CatchBoundary>,
					{ onCaughtError },
				),
		),
	name: "a screen that nobody put into an app",
	stages: [],
	verbs: ({ container }) => ({ alert: () => Effect.sync(() => container.querySelector("[role=alert]")?.textContent) }),
});
