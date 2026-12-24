import { Effect, Layer } from "effect";
import { HttpRouter, HttpServerResponse } from "effect/http";
import { Migrator } from "effect/sql";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { migrateApp } from "@shivaedev/server/migrateApp.ts";
import { webHost } from "@shivaedev/server/webHost.ts";
import type { inbox } from "@shivaedev/test-kits/email/adapters/inbox.ts";
import { startedHost } from "@shivaedev/test-kits/host/started.ts";
import { feedback } from "#server/feedback.ts";
import { appAuth } from "#test/appAuth.ts";
import { Notes } from "#test/Notes.ts";

type Mail = Effect.Success<ReturnType<typeof inbox>>["mailerLayer"] | undefined;

const documents = HttpRouter.add("GET", "*", Effect.succeed(HttpServerResponse.html("the app")));

function notesApp(mailer: Mail) {
	return {
		auth: appAuth,
		database: {},
		jobs: { runIn: "web" as const, ...(mailer === undefined ? {} : { services: mailer }) },
		modules: appModules([
			{ migrations: { loader: Migrator.fromRecord({ "0001_accounts": Effect.scoped(migrateBetterAuth(appAuth)) }) }, module: Notes },
			feedback(appAuth),
		]),
	};
}

export const startHost = Effect.fnUntraced(function* (mailer: Mail) {
	const app = notesApp(mailer);
	const web = Effect.map(betterAuthMount(appAuth), ({ routes, sessions }) => ({ routes: Layer.merge(routes, documents), sessions }));
	return yield* startedHost(Layer.unwrap(Effect.as(migrateApp(app), webHost(app, web))), { auth: appAuth });
});
