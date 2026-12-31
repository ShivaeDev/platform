import { Effect, Redacted } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { appAuth } from "@shivaedev/client/ui/runningApp.ts";
import { PageRegistry } from "@shivaedev/client/ui/visitor.ts";
import { PASSWORD } from "#test/shell/openHost.ts";

// What the account page does for a new password, which ends every session and starts one for this page.
export const newPassword = {
	name: "Shell.newPassword",
	run: Effect.fnUntraced(function* (_: undefined) {
		const { actions, session } = yield* appAuth;
		yield* actions.changePassword.run({ currentPassword: Redacted.make(PASSWORD), newPassword: Redacted.make(`${PASSWORD} again`) });
		yield* Effect.provideService(session.refresh, AtomRegistry.AtomRegistry, yield* PageRegistry);
	}),
};
