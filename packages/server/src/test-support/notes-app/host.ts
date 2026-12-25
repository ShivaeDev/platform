import { Effect, Layer, Option, Schema } from "effect";
import type { Headers } from "effect/http";
import { NativeOrigins } from "@shivaedev/identity/server/NativeOrigins.ts";
import type { OriginRequest } from "@shivaedev/identity/server/origin.ts";
import { SessionPolicy } from "@shivaedev/identity/server/SessionPolicy.ts";
import type { AppDescription } from "#AppDescription.ts";
import type { AppModule } from "#AppModule.ts";
import type { AssetOptions } from "#AssetOptions.ts";
import { appHost } from "#appHost.ts";
import { appModules } from "#appModules.ts";
import { migrateApp } from "#migrateApp.ts";
import { ownSignIn, Roles } from "#test/notes-app/access.ts";
import { Api, Visits } from "#test/notes-app/contracts.ts";
import type { forecastModule } from "#test/notes-app/forecast.ts";
import { handlers, visits } from "#test/notes-app/handlers.ts";
import { coachingModule, type coachingWithoutRule } from "#test/notes-app/journal.ts";
import { Ledger } from "#test/notes-app/Ledger.ts";
import type { publishedByFake, publishedByHand, publishedModule } from "#test/notes-app/published.ts";
import type { Release } from "#test/notes-app/releases.ts";
import { signInAccountsModule } from "#test/notes-app/signInAccountsModule.ts";
import type { siteRoutes } from "#test/notes-app/siteRoutes.ts";
import type { statisticsModule } from "#test/notes-app/statistics.ts";
import { migrations } from "#test/notes-app/tables.ts";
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
			get: (headers) =>
				Effect.sync(() => {
					const device = deviceOf(headers);
					members.lookups.push(device);
					return Option.map(Option.fromUndefinedOr(members.devices.get(device)), (id) => ({
						user: {
							email: `${id}@notes.example`,
							emailVerified: true,
							id,
							name: id,
							providerAccounts: Effect.succeed([{ accountId: `${id}-1`, providerId: "github" }]),
							role: members.roles.get(id) ?? "member",
						},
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
	readonly maxBodySize?: number;
	readonly routes?: ReturnType<typeof siteRoutes>;
}

type Queues = Pick<AppModule, "queues">;

export interface Modules {
	coaching: typeof coachingModule | typeof coachingWithoutRule;
	forecast: ReturnType<typeof forecastModule>;
	published: (typeof publishedModule & Queues) | typeof publishedByFake | typeof publishedByHand;
	statistics: typeof statisticsModule & Queues;
}

export function notesDescription({ coaching, forecast, published, statistics }: Modules, ledger: string[], release: Release = {}) {
	return {
		database: {},
		modules: appModules([notesModule(ledger), coaching, forecast, published, statistics, signInAccountsModule, release], { wording: APP_WORDS }),
	} satisfies AppDescription;
}

export function notesHost(modules: Modules, members: Members, ledger: string[], site: Site = {}) {
	return () =>
		webHost(
			notesDescription(modules, ledger),
			Effect.succeed({
				...site,
				sessions: sessions(members),
			}),
		);
}

// A deployment migrates the database and then starts the new release, while the hosts of the one before still answer.
export function releasedHost(modules: Modules, members: Members, ledger: string[], release: Release) {
	const app = notesDescription(modules, ledger, release);
	return () => Layer.unwrap(Effect.as(migrateApp(app), webHost(app, Effect.succeed({ sessions: sessions(members) }))));
}

// Only the coaching module can be served without sessions; the other contracts need the middleware of a signed-in member to start.
export function hostWithoutSessions() {
	return webHost({ database: {}, modules: appModules([coachingModule]) }, Effect.succeed({ policy: "loopback" }));
}

export function hostWithoutCalls({ routes }: Site) {
	return () => webHost({ database: {} }, Effect.succeed(routes === undefined ? {} : { routes }));
}

export function hostWithoutDatabase(members: Members) {
	return () =>
		appHost({
			group: Visits,
			handlers: visits,
			sessions: Layer.succeed(SessionPolicy, sessions(members)),
		});
}
