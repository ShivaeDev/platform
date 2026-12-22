import { Effect } from "effect";
import { vi } from "vitest";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { ANDROID_ORIGIN, callers, NATIVE_ORIGIN } from "#test/app/callers.ts";
import { migratedApp, testDatabase } from "#test/app/database.ts";
import { doorVerbs } from "#test/app/doorVerbs.ts";
import { type AppSettings, type Host, startHost } from "#test/app/host.ts";
import { type Account, mintGitHubMember, mintPasswordMember } from "#test/app/people.ts";
import { recordVerbs } from "#test/app/recordVerbs.ts";
import { nativeShell } from "#test/app/shell.ts";
import { shellSocketVerbs } from "#test/app/shellSocketVerbs.ts";
import { shellVerbs } from "#test/app/shellVerbs.ts";
import { streamVerbs } from "#test/app/streamVerbs.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";

interface State {
	readonly accounts: Map<string, Account>;
	host?: Host;
	readonly settings: AppSettings;
}

function started(state: State) {
	if (state.host === undefined) {
		throw new Error("The app has not started");
	}
	return state.host;
}

export const app = storyKit({
	after: {
		*configured(state) {
			state.host = yield* startHost(state.settings);
		},
	},
	around: withIdentityDatabase,
	clock: storyClock,
	create: (): State => ({
		accounts: new Map(),
		settings: {
			accountPreferences: false,
			missingOrigin: "allow",
			nativeOrigins: [NATIVE_ORIGIN, ANDROID_ORIGIN],
			publicUrl: undefined,
			siblingOrigins: undefined,
			trustedProxy: undefined,
			user: (user) => user,
		},
	}),
	inspect: ({ accounts, host, settings }) => ({ accounts: [...accounts.keys()], lookups: host?.lookups, settings }),
	layer: migratedApp,
	name: "one app with members, on the real host",
	runIf: testDatabase,
	stages: ["configured", "accounts", "listening"],
	verbs: (state, story) => {
		const host = started(state);
		const known = callers(() => host.baseUrl, state.accounts);
		const shell = nativeShell(host);
		return {
			...doorVerbs(host, known, story.tell),
			...recordVerbs(host, known, story.tell),
			...shellSocketVerbs(host, shell, known, story.tell),
			...shellVerbs(host, shell, known, story.tell),
			...streamVerbs(host, known, story.tell),
		};
	},
});

function configured(line: string, change: (settings: AppSettings) => void) {
	return app.trait("configured", line, ({ settings }) => change(settings));
}

export const withoutPhoneApp = configured("the app has no phone app, so it declares no native origins", (settings) => {
	settings.nativeOrigins = undefined;
});

export const capturesPreferences = configured("the app captures account preferences at sign-in", (settings) => {
	settings.accountPreferences = true;
});

export function siblingOrigins(allow: readonly string[]) {
	return configured("the app lists its separate frontend beside its own page", (settings) => {
		settings.siblingOrigins = allow;
	});
}

export function publicUrl(url: string) {
	return configured(`PUBLIC_URL is ${url}`, (settings) => {
		settings.publicUrl = url;
	});
}

export const userWithoutEmailVerified = configured("the app's session provider leaves emailVerified off its user", (settings) => {
	settings.user = ({ id, ...user }) => ({ ...user, emailVerified: undefined, id });
});

export const originRequired = configured("the app refuses a caller that sends no Origin", (settings) => {
	settings.missingOrigin = "reject";
});

export function behindProxy({ publicHost = "app.example", trustedAddress = "127.0.0.1" } = {}) {
	return [
		configured(`the host trusts the proxy at ${trustedAddress}`, (settings) => {
			settings.trustedProxy = trustedAddress;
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

export function signedIn(...names: string[]) {
	return app.trait("accounts", `${names.join(" and ")} hold a session and a linked GitHub account`, function* (state) {
		for (const name of names) {
			state.accounts.set(name, yield* mintGitHubMember(started(state), name));
		}
	});
}

export function passwordMember(name: string) {
	return app.trait("accounts", `${name} is a member with a password`, function* (state) {
		state.accounts.set(name, yield* mintPasswordMember(started(state), name));
	});
}

export function accountLookupFails(times: number) {
	return app.trait("accounts", `the first ${times} account lookups fail`, (state) => {
		started(state).lookups.failingAccounts = times;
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
