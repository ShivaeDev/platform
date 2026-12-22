import { Effect, Layer, Option, Schema } from "effect";
import type { Headers, HttpRouter } from "effect/http";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import type { OriginRequest } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppDescription } from "#AppDescription.ts";
import type { AppModule } from "#AppModule.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { appHost } from "#appHost.ts";
import { appModules } from "#appModules.ts";
import { migrateApp } from "#migrateApp.ts";
import type { HostState } from "#test/app-host/state.ts";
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
import { webHost } from "#webHost.ts";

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
		handlers: handlers.pipe(Layer.provideMerge(ownSignIn)),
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

export function notesDescription({ coaching, published, statistics }: Modules, ledger: string[], release: Release = {}) {
	return {
		database: { settings: {} },
		modules: appModules([notesModule(ledger), coaching, published, statistics, release], { wording: APP_WORDS }),
	} satisfies AppDescription;
}

export function notesHost(modules: Modules, members: Members, ledger: string[], site: Site = {}) {
	return ({ browserErrors, browserTraces }: HostState) =>
		webHost(
			notesDescription(modules, ledger),
			Effect.succeed({
				...(browserErrors === undefined ? {} : { browserErrors }),
				...(browserTraces === undefined ? {} : { browserTraces }),
				...site,
				sessions: Layer.succeed(SessionPolicy, sessions(members)),
			}),
		);
}

// A deployment migrates the database and then starts the new release, while the hosts of the one before still answer.
export function releasedHost(modules: Modules, members: Members, ledger: string[], release: Release) {
	const app = notesDescription(modules, ledger, release);
	return () => Layer.unwrap(Effect.as(migrateApp(app), webHost(app, Effect.succeed({ sessions: Layer.succeed(SessionPolicy, sessions(members)) }))));
}

// Only the coaching module can be served without sessions; the other contracts need the middleware of a signed-in member to start.
export function hostWithoutSessions() {
	return webHost({ database: { settings: {} }, modules: appModules([coachingModule]) }, Effect.succeed({ policy: "loopback" }));
}

export function hostWithoutCalls({ routes }: Site) {
	return () => webHost({ database: { settings: {} } }, Effect.succeed(routes === undefined ? {} : { routes }));
}

export function hostWithoutDatabase(members: Members, ledger: string[]) {
	return () =>
		appHost({
			group: Visits,
			handlers: visits,
			requestServices: visitService.layer,
			services: Layer.succeed(Ledger, ledger),
			sessions: Layer.succeed(SessionPolicy, sessions(members)),
		});
}
