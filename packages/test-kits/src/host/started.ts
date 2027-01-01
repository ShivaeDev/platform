import { Context, Effect, Layer, Option, Scope } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { AccountPreferencesStore } from "@shivaedev/identity/server/account-preferences/service.ts";
import type { AuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import type { Part } from "@shivaedev/server/ModuleLayer.ts";
import type { WebOptions } from "@shivaedev/server/WebOptions.ts";
import { type WebHost, webHost } from "@shivaedev/server/webHost.ts";
import type { PostgresTestDatabase } from "@shivaedev/test-sql/server/database.ts";
import { forwardingProxy } from "@shivaedev/test-story/server/forwardingProxy.ts";
import { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { requireErasableAccounts } from "#host/requireErasableAccounts.ts";
import { type StoryApp, type StoryProcess, type StoryProcessOptions, storyApp, storyProcess } from "#host/storyProcess.ts";
import { type MintOptions, mintUser } from "#identity/adapters/betterAuth.ts";

const PUBLIC_URL = "https://app.example";
const PROXIED = { "HOST": "0.0.0.0", "PUBLIC_URL": PUBLIC_URL, "TRUSTED_PROXY": "127.0.0.1" };
// A deployment's proxy keeps the public address in these headers and calls the app by an internal name.
const FORWARDED = { "host": "internal.test", "x-forwarded-host": new URL(PUBLIC_URL).host, "x-forwarded-proto": "https" };

interface PersonOptions<TAuth> extends MintOptions<TAuth> {
	readonly timezone?: string | undefined;
}

export interface StartedHostOptions extends StoryProcessOptions {
	readonly behindProxy?: boolean;
}

// One person's browser, which arrives at the app with the cookies of a sign-in.
const signedInVisitor = Effect.fnUntraced(function* <TAuth extends AuthDeclaration>(
	auth: TAuth,
	visitor: () => ReturnType<typeof httpVisitor>,
	origin: string,
	name: string,
	options?: PersonOptions<TAuth>,
) {
	const { cookies, user } = yield* mintUser(auth, { origin }, name, options);
	const person = yield* visitor();
	yield* person.seedCookies(cookies);
	const access = auth.roles === undefined ? {} : yield* Effect.orDie(auth.roles.resolve(options?.role ?? auth.defaultRole));
	return { ...person, user: { ...user, ...access } };
});

export interface StartedHost<TServices, TAuth extends AuthDeclaration> extends StoryProcess<TServices> {
	readonly baseUrl: string;
	readonly origin: string;
	readonly signedIn: (name: string, options?: PersonOptions<TAuth>) => ReturnType<typeof signedInVisitor<TAuth>>;
	readonly visitor: () => ReturnType<typeof httpVisitor>;
}

type AuthOf<TApp> = Extract<Part<TApp, "auth">, AuthDeclaration>;
type HostParameters<TApp extends StoryApp, TWeb extends WebOptions, E, R> = Parameters<typeof webHost<TApp, TWeb, E, R>>;
type Host<TApp, TWeb, E, R> = WebHost<TApp, TWeb, E, R>;

export function startedHost<const TApp extends StoryApp, TWeb extends WebOptions, E, R>(
	app: TApp & HostParameters<TApp, TWeb, E, R>[0],
	web: Effect.Effect<TWeb, E, R> & HostParameters<TApp, TWeb, E, R>[1],
	options?: StartedHostOptions,
): Effect.Effect<
	StartedHost<Layer.Success<Host<TApp, TWeb, E, R>>, AuthOf<TApp>>,
	Layer.Error<Host<TApp, TWeb, E, R>>,
	Layer.Services<Host<TApp, TWeb, E, R>> | PostgresTestDatabase | Scope.Scope
>;
export function startedHost(
	app: StoryApp,
	web: Effect.Effect<WebOptions, unknown, unknown>,
	{ behindProxy = false, env, replacements = Layer.empty }: StartedHostOptions = {},
): Effect.Effect<StartedHost<never, AuthDeclaration>, unknown, unknown> {
	return Effect.gen(function* () {
		const host = requireErasableAccounts(app.auth, (collector) => webHost(storyApp(app, Layer.merge(collector, replacements)), web));
		const started = yield* storyProcess(app, host, { "PORT": "0", ...(behindProxy ? PROXIED : {}), ...env });
		const address = Option.map(Context.getOption(started.context, HttpServer.HttpServer), (server) => server.address);
		if (Option.isNone(address) || !NetAddress.isInetAddress(address.value)) {
			return yield* Effect.die("A started host listens on a TCP port");
		}
		const listening = `http://127.0.0.1:${address.value.port}`;
		const baseUrl = behindProxy ? (yield* forwardingProxy(listening, { headers: FORWARDED })).url : listening;
		const origin = behindProxy ? PUBLIC_URL : baseUrl;
		function visitor() {
			return httpVisitor(baseUrl, { baseUrl: origin });
		}
		const scope = yield* Effect.scope;
		const people = new Map<string, Effect.Success<ReturnType<typeof signedInVisitor>>>();
		const signedIn: StartedHost<never, AuthDeclaration>["signedIn"] = Effect.fnUntraced(function* (name, options) {
			const known = people.get(name);
			if (known === undefined) {
				const person = yield* signedInVisitor(app.auth, visitor, origin, name, options).pipe(Scope.provide(scope));
				const preferences = Context.getOption(started.context, AccountPreferencesStore);
				if (Option.isSome(preferences)) {
					yield* preferences.value.set(person.user.id, { locale: "en", timezone: options?.timezone ?? "UTC", units: "metric" }).pipe(Effect.orDie);
				}
				people.set(name, person);
				return person;
			}
			return options === undefined ? known : yield* Effect.die(`${name} is signed in already; give the options with the first signedIn("${name}")`);
		});
		return { ...started, baseUrl, origin, signedIn, visitor };
	}).pipe(Effect.withSpan("TestKits.startedHost"));
}
