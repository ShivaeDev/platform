import { Effect, Struct } from "effect";
import { vi } from "vitest";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { accountClientVerbs } from "#test/app/accountClientVerbs.ts";
import { accountDataVerbs } from "#test/app/accountDataVerbs.ts";
import { callers } from "#test/app/callers.ts";
import { callVerbs } from "#test/app/callVerbs.ts";
import { clockVerbs } from "#test/app/clockVerbs.ts";
import {
	type AppOptions,
	appOptions,
	guestDatabase,
	mappedDatabase,
	mappedOptions,
	migratedApp,
	ownHashingOptions,
	singleConnection,
	testDatabase,
} from "#test/app/database.ts";
import { directoryVerbs } from "#test/app/directoryVerbs.ts";
import { doorVerbs } from "#test/app/doorVerbs.ts";
import { emailVerbs } from "#test/app/emailVerbs.ts";
import { googleVerbs } from "#test/app/googleVerbs.ts";
import { guestVerbs } from "#test/app/guestVerbs.ts";
import { type Host, startHost } from "#test/app/host.ts";
import { logVerbs } from "#test/app/logVerbs.ts";
import { ownRouteVerbs } from "#test/app/ownRouteVerbs.ts";
import { type Account, mintGitHubMember, mintPasswordMember } from "#test/app/people.ts";
import { provisioningVerbs } from "#test/app/provisioningVerbs.ts";
import { roleVerbs } from "#test/app/roleVerbs.ts";
import { sessionVerbs } from "#test/app/sessionVerbs.ts";
import { changeSettings, type SettingsChange } from "#test/app/settings.ts";
import { shellVerbs } from "#test/app/shellVerbs.ts";
import { signInVerbs } from "#test/app/signInVerbs.ts";
import { newState, started } from "#test/app/state.ts";
import { streamVerbs } from "#test/app/streamVerbs.ts";
import { transactionVerbs } from "#test/app/transactionVerbs.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";

function appKit(options: AppOptions, database: typeof migratedApp) {
	return storyKit({
		after: {
			*configured(state) {
				state.host = yield* startHost(state.settings);
			},
		},
		around: withIdentityDatabase,
		clock: storyClock,
		create: () => newState(options),
		inspect: ({ accounts: known, host, settings }) => ({ accounts: [...known.keys()], lookups: host?.lookups, settings }),
		layer: database,
		name: "one app with members, on the real host",
		runIf: testDatabase,
		stages: ["configured", "accounts", "listening"],
		verbs: (state) => {
			const known = callers(state);
			return {
				...accountClientVerbs(known),
				...accountDataVerbs(known),
				...callVerbs(known),
				...clockVerbs(known),
				...directoryVerbs(known),
				...doorVerbs(known),
				...emailVerbs(known),
				...googleVerbs(known),
				...guestVerbs(known),
				...logVerbs(known),
				...ownRouteVerbs(known),
				...provisioningVerbs(known),
				...roleVerbs(known),
				...sessionVerbs(known),
				...shellVerbs(known),
				...signInVerbs(known),
				...streamVerbs(known),
				...transactionVerbs(known),
			};
		},
	});
}

export const app = appKit(appOptions, migratedApp);
export const guestApp = appKit(appOptions, guestDatabase);
export const mappedApp = appKit(mappedOptions, mappedDatabase);
export const singleConnectionApp = appKit(ownHashingOptions, singleConnection);

export function configured(line: string, change: SettingsChange) {
	return app.trait("configured", line, ({ settings }) => changeSettings(settings, change));
}

export const withoutPhoneApp = configured("the app has no phone app, so it declares no native origins", { nativeOrigins: undefined });
export const capturesPreferences = configured("the app captures account preferences at sign-in", { mount: { accountPreferences: true } });
export const originRequired = configured("the app refuses a caller that sends no Origin", { missingOrigin: "reject" });

export function siblingOrigins(allow: readonly string[]) {
	return configured("the app lists its separate frontend beside its own page", { siblingOrigins: allow });
}

export function publicUrl(url: string) {
	return configured(`PUBLIC_URL is ${url}`, { env: { "PUBLIC_URL": url } });
}

export function ownBaseUrl(url: string) {
	return configured(`the app gives Better Auth the address ${url}`, { options: { "baseURL": url } });
}

const left: Record<string, undefined> = { emailVerified: undefined };
export const userWithoutEmailVerified = configured("the app's session provider leaves emailVerified off its user", {
	session: (session) => ({ ...session, user: { ...session.user, ...left } }),
});

export const userWithoutAccounts = configured("the app's session provider answers without linkedAccounts", {
	session: Struct.omit(["linkedAccounts"]),
});

function proxied(line: string, headers: Readonly<Record<string, string>>) {
	return app.trait("listening", line, function* (state) {
		const host = started(state);
		host.baseUrl = (yield* forwardingProxy(host.baseUrl, { headers })).url;
	});
}

export function behindProxy({ publicHost = "app.example", trustedAddress = "127.0.0.1" } = {}) {
	return [
		configured(`the host trusts the proxy at ${trustedAddress}, and Better Auth knows its own address`, {
			env: { "TRUSTED_PROXY": trustedAddress },
			options: { "baseURL": "http://127.0.0.1" },
		}),
		proxied(`a real proxy at 127.0.0.1 forwards the public address https://${publicHost}`, {
			host: "internal.test",
			"x-forwarded-host": publicHost,
			"x-forwarded-proto": "https",
		}),
	];
}

export function devServer(address: string) {
	return proxied(`a dev server at ${address} serves the page and passes its calls on`, { host: address });
}

export function accounts<E, R>(names: readonly string[], line: string, sign: (host: Host, name: string) => Effect.Effect<Account, E, R>) {
	return app.trait("accounts", `${names.join(" and ")} ${line}`, function* (state) {
		for (const name of names) {
			state.accounts.set(name, yield* sign(started(state), name));
		}
	});
}

export function signedIn(...names: string[]) {
	return accounts(names, "hold a session and a linked GitHub account", mintGitHubMember);
}

export function signedInAs(people: Readonly<Record<string, string>>) {
	return accounts(Object.keys(people), `are signed in as ${Object.values(people).join(" and ")}`, (host, name) =>
		mintGitHubMember(host, name, { role: people[name] ?? "no role" }),
	);
}

export function passwordMember(...names: string[]) {
	return accounts(names, "hold a password, a linked GitHub account and a session", mintPasswordMember);
}

export function passwordMemberAs(people: Readonly<Record<string, string>>) {
	return accounts(Object.keys(people), `hold a password and a session as ${Object.values(people).join(" and ")}`, (host, name) =>
		mintPasswordMember(host, name, { role: people[name] ?? "no role" }),
	);
}

// A WebView or React Native shell has a global window; Node needs one so the plugin treats the shell as a client.
export function deviceIn(timezone: string) {
	return app.trait("configured", `the shell runs in a WebView on a device set to ${timezone}`, function* () {
		vi.stubEnv("TZ", timezone);
		vi.stubGlobal("window", globalThis);
		yield* Effect.addFinalizer(() =>
			Effect.sync(() => {
				vi.unstubAllEnvs();
				vi.unstubAllGlobals();
			}),
		);
	});
}
