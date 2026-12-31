import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Migrator } from "effect/sql";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { feedback } from "#server/feedback.ts";
import { appAuth } from "#test/appAuth.ts";
import { Notes } from "#test/Notes.ts";

const documents = HttpRouter.add("GET", "*", Effect.succeed(HttpServerResponse.html("the app")));

export const app = {
	auth: appAuth,
	database: {},
	jobs: { runIn: "web" as const },
	modules: appModules([
		{ migrations: { loader: Migrator.fromRecord({ "0001_accounts": Effect.scoped(migrateBetterAuth(appAuth)) }) }, module: Notes },
		feedback(appAuth),
	]),
};

const web = Effect.map(betterAuthMount(appAuth), ({ routes, sessions }) => ({ routes: Layer.merge(routes, documents), sessions }));

export function startHost(replacements: Layer.Layer<never>) {
	return startedHost(app, web, { replacements });
}
