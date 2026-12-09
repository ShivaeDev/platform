import { Effect } from "effect";
import { mintUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import type { AppAccess } from "#AppAccess.ts";
import type { AdminScreen } from "#modules/notes/test-support/admin/screens.tsx";
import { AppAuth } from "#server/AppAuth.ts";
import { appScreen } from "#test-support/appScreen.tsx";

export const openScreen = Effect.fn("AdminScreen.openScreen")(function* (engine: AdminScreen, route: string, role: typeof AppAccess.Role.Type) {
	const screen = yield* appScreen({
		account: yield* mintUser(AppAuth, engine.host, "alice", { role }),
		host: engine.host,
		route,
	});
	engine.accounts.set("alice", screen.account);
	Object.assign(engine, screen);
});
