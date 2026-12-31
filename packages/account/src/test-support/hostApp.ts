import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import type { MailLook } from "@shivaedev/email/server/MailLook.ts";
import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import { Account } from "@shivaedev/identity/Account.ts";
import { defineAuth } from "@shivaedev/identity/server/better-auth/define.ts";
import { migrateBetterAuth } from "@shivaedev/identity/server/better-auth/migrate.ts";
import { betterAuthMount } from "@shivaedev/identity/server/better-auth/mount.ts";
import type { AppDescription } from "@shivaedev/server/AppDescription.ts";
import { appModules } from "@shivaedev/server/appModules.ts";
import { type StartedHostOptions, startedHost } from "@shivaedev/test-kits/host/started.ts";

const auth = defineAuth({
	options: {
		emailAndPassword: { enabled: true },
		emailVerification: { autoSignInAfterVerification: true },
		logger: { disabled: true },
		user: { changeEmail: { enabled: true } },
	},
	providers: ["google"],
});
const look: MailLook = {
	dark: { background: "#000", button: "#fff", buttonText: "#000", card: "#111", quietText: "#aaa", text: "#fff" },
	icon: "/icon.png",
	light: { background: "#fff", button: "#000", buttonText: "#fff", card: "#eee", quietText: "#555", text: "#000" },
	name: "Notes",
};
const mails = authEmailQueue();

export const hostApp = {
	auth,
	database: {},
	jobs: { runIn: "web", services: mailerLayer(look) },
	modules: appModules([
		{ migrations: { loader: Migrator.fromRecord({ "0001_accounts": Effect.scoped(migrateBetterAuth(auth)) }) } },
		mails.registration,
		{ module: Account },
	]),
} satisfies AppDescription;

const web = Effect.gen(function* () {
	return yield* betterAuthMount(auth, { emails: yield* mails.emails });
});

export function startHost(options: StartedHostOptions) {
	return startedHost(hostApp, web, options);
}
