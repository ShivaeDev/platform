import { Effect } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { createCreature } from "#modules/chalk/server/createCreature.ts";
import { AppAuth } from "#server/AppAuth.ts";

// What the web server has beyond the modules of the app: the sign-in routes, the session check and the built page in `dist`.
export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth, { prepareGuest: createCreature });
	return { assets: { root: "dist" }, routes, sessions } satisfies WebOptions;
});
