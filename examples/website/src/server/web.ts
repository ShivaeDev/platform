import { Effect } from "effect";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { hatch } from "#modules/chalk/server/hatch.ts";
import { AppAuth } from "#server/AppAuth.ts";

export const web = Effect.gen(function* () {
	const { routes, sessions } = yield* betterAuthMount(AppAuth, { prepareGuest: hatch });
	return { assets: { root: "dist" }, routes, sessions } satisfies WebOptions;
});
