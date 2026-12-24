import { Effect } from "effect";
import { vi } from "vitest";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { accountClientVerbs } from "#test/app/accountClientVerbs.ts";
import { accountDataVerbs } from "#test/app/accountDataVerbs.ts";
import { authClientVerbs } from "#test/app/authClientVerbs.ts";
import { callers } from "#test/app/callers.ts";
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
import { deletionVerbs } from "#test/app/deletionVerbs.ts";
import { directoryVerbs } from "#test/app/directoryVerbs.ts";
import { doorVerbs } from "#test/app/doorVerbs.ts";
import { emailVerbs } from "#test/app/emailVerbs.ts";
import { googleVerbs } from "#test/app/googleVerbs.ts";
import { guestVerbs } from "#test/app/guestVerbs.ts";
import { startHost } from "#test/app/host.ts";
import { mintGitHubMember, mintPasswordMember } from "#test/app/people.ts";
import { preferenceVerbs } from "#test/app/preferenceVerbs.ts";
import { provisioningVerbs } from "#test/app/provisioningVerbs.ts";
import { recordVerbs } from "#test/app/recordVerbs.ts";
import { roleVerbs } from "#test/app/roleVerbs.ts";
import { sessionVerbs } from "#test/app/sessionVerbs.ts";
import type { AppSettings } from "#test/app/settings.ts";
import { nativeShell } from "#test/app/shell.ts";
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
		inspect: ({ accounts, host, settings }) => ({ accounts: [...accounts.keys()], lookups: host?.lookups, settings }),
		layer: database,
		name: "one app with members, on the real host",
		runIf: testDatabase,
		stages: ["configured", "accounts", "listening"],
		verbs: (state, story) => {
			const host = started(state);
			const known = callers(() => host.baseUrl, state.accounts);
			const shell = nativeShell(host);
			return {
				...accountClientVerbs(state, known, story.tell),
				...accountDataVerbs(host, known, story.tell),
				...authClientVerbs(host, story.tell),
				...clockVerbs(host, known, story.tell),
				...deletionVerbs(host, known, story.tell),
				...directoryVerbs(host, known, story.tell),
				...doorVerbs(host, known, story.tell),
				...emailVerbs(state, known, story.tell),
				...googleVerbs(state, known, story.tell),
				...guestVerbs(state, known, story.tell),
				...preferenceVerbs(host, known, story.tell),
				...recordVerbs(host, known, story.tell),
				...roleVerbs(host, known, story.tell),
				...sessionVerbs(state, known, story.tell),
				...shellVerbs(host, shell, known, story.tell),
				...provisioningVerbs(state, known, story.tell),
				...signInVerbs(state, known, story.tell),
				...streamVerbs(host, known, story.tell),
				...transactionVerbs(state, story.tell),
			};
		},
	});
}

export const app = appKit(appOptions, migratedApp);
export const guestApp = appKit(appOptions, guestDatabase);
export const mappedApp = appKit(mappedOptions, mappedDatabase);
export const singleConnectionApp = appKit(ownHashingOptions, singleConnection);

export function configured(line: string, change: (settings: AppSettings) => void) {
	return app.trait("configured", line, ({ settings }) => change(settings));
}

export const withoutPhoneApp = configured("the app has no phone app, so it declares no native origins", (settings) => {
	settings.nativeOrigins = undefined;
});

export const capturesPreferences = configured("the app captures account preferences at sign-in", (settings) => {
	settings.mount = { ...settings.mount, accountPreferences: true };
});

export function siblingOrigins(allow: readonly string[]) {
	return configured("the app lists its separate frontend beside its own page", (settings) => {
		settings.siblingOrigins = allow;
	});
}

export function publicUrl(url: string) {
	return configured(`PUBLIC_URL is ${url}`, (settings) => {
		settings.env.PUBLIC_URL = url;
	});
}

export const userWithoutEmailVerified = configured("the app's session provider leaves emailVerified off its user", (settings) => {
	settings.user = ({ id, ...user }) => ({ ...user, emailVerified: undefined, id });
});

export const userWithoutAccounts = configured("the app's session provider leaves providerAccounts off its user", (settings) => {
	settings.user = (user) => ({ ...user, providerAccounts: undefined });
});

export const usualSessionTimes = configured("a session lasts a week and is renewed once a day, as Better Auth has it", (settings) => {
	settings.options = { ...settings.options, session: {} };
});

export const originRequired = configured("the app refuses a caller that sends no Origin", (settings) => {
	settings.missingOrigin = "reject";
});

export function behindProxy({ publicHost = "app.example", trustedAddress = "127.0.0.1" } = {}) {
	return [
		configured(`the host trusts the proxy at ${trustedAddress}, and Better Auth knows its own address`, (settings) => {
			settings.env.TRUSTED_PROXY = trustedAddress;
			settings.options = { ...settings.options, "baseURL": "http://127.0.0.1" };
		}),
		app.trait("listening", `a real proxy at 127.0.0.1 forwards the public address https://${publicHost}`, function* (state) {
			const host = started(state);
			const proxy = yield* forwardingProxy(host.baseUrl, {
				headers: { host: "internal.test", "x-forwarded-host": publicHost, "x-forwarded-proto": "https" },
			});
			host.baseUrl = proxy.url;
		}),
	];
}

export function ownBaseUrl(url: string) {
	return configured(`the app gives Better Auth the address ${url}`, (settings) => {
		settings.options = { ...settings.options, "baseURL": url };
	});
}

export function devServer(address: string) {
	return app.trait("listening", `a dev server at ${address} serves the page and passes its calls on`, function* (state) {
		const host = started(state);
		const proxy = yield* forwardingProxy(host.baseUrl, { headers: { host: address } });
		host.baseUrl = proxy.url;
	});
}

export function signedIn(...names: string[]) {
	return app.trait("accounts", `${names.join(" and ")} hold a session and a linked GitHub account`, function* (state) {
		for (const name of names) {
			state.accounts.set(name, yield* mintGitHubMember(started(state), name));
		}
	});
}

export function passwordMemberAs(people: Readonly<Record<string, string>>) {
	const line = Object.entries(people).map(([name, role]) => `${name}, ${role},`);
	return app.trait("accounts", `${line.join(" and ")} hold a password, a linked GitHub account and a session`, function* (state) {
		for (const [name, role] of Object.entries(people)) {
			state.accounts.set(name, yield* mintPasswordMember(started(state), name, { role }));
		}
	});
}

export function passwordMember(...names: string[]) {
	return app.trait("accounts", `${names.join(" and ")} hold a password, a linked GitHub account and a session`, function* (state) {
		for (const name of names) {
			state.accounts.set(name, yield* mintPasswordMember(started(state), name));
		}
	});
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
