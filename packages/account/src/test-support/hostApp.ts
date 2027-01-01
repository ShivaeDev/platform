import { Effect } from "effect";
import { Migrator } from "effect/sql";
import { authEmailQueue } from "@shivaedev/email/server/authEmailQueue.ts";
import type { MailLook } from "@shivaedev/email/server/MailLook.ts";
import { mailerLayer } from "@shivaedev/email/server/mailerLayer.ts";
import { Account } from "@shivaedev/identity/Account.ts";
import { accountPreferences } from "@shivaedev/identity/server/accountPreferences.ts";
import type { BetterAuthDatabaseHooks } from "@shivaedev/identity/server/better-auth/databaseHooks.ts";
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
		accountPreferences(),
	]),
} satisfies AppDescription;

const web = Effect.gen(function* () {
	return yield* betterAuthMount(auth, { emails: yield* mails.emails });
});

export function startHost(options: StartedHostOptions) {
	return startedHost(hostApp, web, options);
}

// Meander has passwords and sends nobody a mail.
export function startSilentHost(options: StartedHostOptions) {
	return startedHost(hostApp, betterAuthMount(auth), options);
}

const strict = defineAuth({
	options: {
		...auth.options,
		emailAndPassword: { enabled: true, requireEmailVerification: true },
		emailVerification: { autoSignInAfterVerification: true, sendOnSignUp: true },
	},
	providers: ["google"],
});

export function startStrictHost(options: StartedHostOptions) {
	return startedHost(
		{ ...hostApp, auth: strict },
		Effect.gen(function* () {
			return yield* betterAuthMount(strict, { emails: yield* mails.emails });
		}),
		options,
	);
}

const coded = defineAuth({ codes: true, options: { logger: { disabled: true } }, providers: ["google"] });
const closed = defineAuth({ codes: true, options: { logger: { disabled: true } }, providers: ["google"], signUp: false });

function startsWithCodes(own: typeof coded, databaseHooks: BetterAuthDatabaseHooks = {}) {
	return (options: StartedHostOptions) =>
		startedHost(
			{ ...hostApp, auth: own },
			Effect.gen(function* () {
				return yield* betterAuthMount(own, { databaseHooks, emails: yield* mails.emails });
			}),
			options,
		);
}

function refuses() {
	return Effect.fail({ code: "MEMBERS_ONLY", message: "Your membership has ended. Write to Ada." });
}

export const startCodesHost = startsWithCodes(coded);
export const startClosedHost = startsWithCodes(closed);
export const startRefusingHost = startsWithCodes(coded, { session: { create: { before: refuses } } });

// Tally declares GitHub in the options of Better Auth, because `providers` knows only Google. It has no passwords.
export function startTallyHost(options: StartedHostOptions) {
	const github = { clientId: "tally", clientSecret: "secret" };
	return startedHost(
		hostApp,
		betterAuthMount({ ...auth, options: { ...auth.options, emailAndPassword: { enabled: false }, socialProviders: { github } } }),
		options,
	);
}
