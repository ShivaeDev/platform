import { Effect, Layer, Option, Schema } from "effect";
import type { Headers, HttpRouter } from "effect/http";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import type { OriginRequest } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import type { AppModule } from "#AppModule.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { appHost } from "#appDatabase.ts";
import { appHost as databaselessHost } from "#appHost.ts";
import { appModules } from "#appModules.ts";
import { databaseOf, type HostState } from "#test/app-host/state.ts";
import { ownSignIn, Roles } from "#test/notes-app/access.ts";
import { Api, Visits } from "#test/notes-app/contracts.ts";
import { handlers, visits } from "#test/notes-app/handlers.ts";
import { coachingModule, type coachingWithoutRule } from "#test/notes-app/journal.ts";
import { Ledger } from "#test/notes-app/Ledger.ts";
import type { publishedByFake, publishedByHand, publishedModule } from "#test/notes-app/published.ts";
import type { Release } from "#test/notes-app/releases.ts";
import type { siteRoutes } from "#test/notes-app/siteRoutes.ts";
import type { statisticsModule } from "#test/notes-app/statistics.ts";
import { migrations } from "#test/notes-app/tables.ts";
import { visitService } from "#test/notes-app/visit/service.ts";
import { APP_WORDS } from "#test/notes-app/wordsShown.ts";

export const DESK_ORIGIN = "https://desk.notes.example";
export const PHONE_ORIGIN = "capacitor://localhost";
export const PUBLIC_URL = "https://www.notes.example";
export const UNLISTED_HOSTNAME = "localhost";

export interface Members {
	readonly devices: Map<string, string>;
	readonly lookups: string[];
	readonly roles: Map<string, string>;
	store: "up" | "down" | "silent";
}

function deviceOf(headers: Headers.Headers) {
	const token = headers.authorization?.replace(/^Bearer /u, "") ?? /(?:^|; )session=(?<token>[^;]+)/u.exec(headers.cookie ?? "")?.groups?.token;
	return token === undefined ? "nobody" : decodeURIComponent(token);
}

export function sessions(members: Members): SessionPolicy["Service"] {
	return {
		nativeOrigins: Schema.decodeSync(NativeOrigins)([PHONE_ORIGIN, "https://localhost"]),
		origin: Object.assign(({ origin }: OriginRequest) => !Option.exists(origin, (from) => new URL(from).hostname === UNLISTED_HOSTNAME), {
			trustedOrigins: [DESK_ORIGIN],
		}),
		provider: {
			get: Effect.fnUntraced(function* (headers) {
				const device = deviceOf(headers);
				members.lookups.push(device);
				if (members.store === "down") {
					return yield* new AuthUnavailable({ message: "The session store is down" });
				}
				if (members.store === "silent") {
					return yield* Effect.never;
				}
				return Option.map(Option.fromUndefinedOr(members.devices.get(device)), (id) => ({
					user: { email: `${id}@notes.example`, emailVerified: true, id, name: id, role: members.roles.get(id) ?? "member" },
				}));
			}),
		},
		roles: Roles,
	};
}

export function notesModule(ledger: string[]) {
	return {
		group: Api,
		handlers: handlers.pipe(Layer.provideMerge(Layer.merge(authenticatedUserLayer(), ownSignIn))),
		migrations,
		name: "notes",
		requestServices: visitService.layer,
		services: Layer.effect(
			Ledger,
			Effect.sync(() => {
				ledger.push("the app opened");
				return ledger;
			}),
		),
	};
}

export interface Site {
	readonly aliasHosts?: readonly string[];
	readonly assets?: AssetOptions;
	readonly routes?: ReturnType<typeof siteRoutes>;
	readonly rpcPath?: HttpRouter.PathInput;
}

type Queues = Pick<AppModule, "queues">;

export interface Modules {
	coaching: typeof coachingModule | typeof coachingWithoutRule;
	published: (typeof publishedModule & Queues) | typeof publishedByFake | typeof publishedByHand;
	statistics: typeof statisticsModule & Queues;
}

export function notesHost({ coaching, published, statistics }: Modules, members: Members, ledger: string[], release: Release = {}, site: Site = {}) {
	return (state: HostState) =>
		Layer.unwrap(
			Effect.map(appModules([notesModule(ledger), coaching, published, statistics, release], { wording: APP_WORDS }), (modules) =>
				appHost({ ...modules, ...options(state), ...site, sessions: Layer.succeed(SessionPolicy, sessions(members)) }),
			),
		);
}

// Only the coaching module can be served without sessions; the other contracts need the middleware of a signed-in member to start.
export function hostWithoutSessions(state: HostState) {
	return Layer.unwrap(Effect.map(appModules([coachingModule]), (modules) => appHost({ ...modules, ...options(state), policy: "loopback" })));
}

export function hostWithoutCalls(members: Members, { routes }: Site) {
	return (state: HostState) =>
		appHost({
			...options(state),
			migrations,
			...(routes === undefined ? {} : { routes }),
			sessions: Layer.succeed(SessionPolicy, sessions(members)),
		});
}

// The visits need no table, so a host without a database serves them.
export function hostWithoutDatabase(members: Members, ledger: string[]) {
	return ({ config }: HostState) =>
		databaselessHost({
			config,
			group: Visits,
			handlers: visits,
			requestServices: visitService.layer,
			services: Layer.succeed(Ledger, ledger),
			sessions: Layer.succeed(SessionPolicy, sessions(members)),
		});
}

function options(state: HostState) {
	return {
		...(state.browserErrors === undefined ? {} : { browserErrors: state.browserErrors }),
		...(state.browserTraces === undefined ? {} : { browserTraces: state.browserTraces }),
		config: { ...state.config, buildVersion: "notes 1.0", databaseUrl: databaseOf(state).url },
		postgresSettings: {},
	};
}
