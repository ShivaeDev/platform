import { CatchBoundary } from "@tanstack/react-router";
import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { ReactNode } from "react";
import { render } from "@shivaedev/test-story/client/adapters/react.ts";
import { expectCaughtError } from "@shivaedev/test-story/server/consoleErrorGuard.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { clientApp } from "#client/app.ts";
import { clientModule } from "#client/module.ts";
import { ConnectionProvider } from "#client/useConnectionStatus.ts";
import { Says } from "#test/bare/Says.tsx";
import { Me } from "#test/notes/Diary.ts";
import { Help } from "#test/notes/Help.tsx";
import { SignInPage } from "#test/notes/SignInPage.tsx";

const withoutNotes = clientApp([clientModule({ me: Me }, () => ({}))]);

export const bareScreen = storyKit({
	*create() {
		const onCaughtError = yield* expectCaughtError(() => true);
		function show(screen: ReactNode) {
			return render(
				<CatchBoundary errorComponent={Says} getResetKey={() => 0}>
					{screen}
				</CatchBoundary>,
				{ onCaughtError },
			);
		}
		const alone = yield* show(<Help />);
		const unnamed = yield* show(
			<ConnectionProvider client={withoutNotes.connect(null, AtomRegistry.make())}>
				<Help />
			</ConnectionProvider>,
		);
		const signIn = yield* show(<SignInPage heading="Sign in" />);
		return { alone, signIn, unnamed };
	},
	name: "a screen that has no client to follow",
	stages: [],
	verbs: (pages) => ({
		alert: (page: keyof typeof pages) => Effect.sync(() => pages[page].container.querySelector("[role=alert]")?.textContent),
	}),
});
