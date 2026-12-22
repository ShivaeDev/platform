import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin, jwt, testUtils } from "better-auth/plugins";
import { Clock, DateTime, Effect, Layer, Option } from "effect";
import { SqlClient } from "effect/sql";
import * as TestClock from "effect/testing/TestClock";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthOauthGrants } from "#server/better-auth/adapters/oauthGrants.ts";
import { betterAuthOauthProvider } from "#server/better-auth/adapters/oauthProvider.ts";
import { OauthGrants } from "#server/oauthGrants.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

type Person = "alice" | "bob";

export const HOUR = 3_600_000;

function failure<A>(effect: Effect.Effect<A, AuthUnavailable>) {
	return effect.pipe(
		Effect.match({
			onFailure: (error) => (error instanceof AuthUnavailable && error.cause !== undefined ? "auth unavailable with cause" : "missing cause"),
			onSuccess: () => "succeeded",
		}),
	);
}

export const oauthGrants = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	*create() {
		const database = yield* betterAuthDatabase();
		const options = {
			"baseURL": "http://localhost:3000",
			database,
			logger: { disabled: true },
			plugins: [
				admin(),
				jwt(),
				testUtils(),
				betterAuthOauthProvider({ consentPage: "/consent", loginPage: "/login", resource: "http://localhost:3000/mcp" }),
			],
			secret: "identity-grant-story-secret-with-at-least-32-characters",
		};
		yield* Effect.promise(async () => (await getMigrations(options)).runMigrations());
		const auth = betterAuth(options);
		const people = new Map<Person, string>();
		for (const name of ["alice", "bob"] as const) {
			const session = yield* signedInUser(auth, { email: `${name}@grants.test`, name });
			people.set(name, session.user.id);
		}
		const denied = new Set<string>();
		const layer = betterAuthOauthGrants({ admitsUser: (id) => Effect.sync(() => !denied.has(id)), auth });
		return { auth, context: yield* Layer.build(layer), denied, grantIds: new Map<string, string>(), people, sql: yield* SqlClient.SqlClient };
	},
	inspect: ({ people }) => ({ people: [...people.keys()] }),
	layer: postgres,
	name: "identity OAuth grants on PostgreSQL",
	runIf: testDatabase,
	stages: ["grants"],
	verbs: (engine, story) => {
		function id(name: Person) {
			const found = engine.people.get(name);
			if (found === undefined) {
				throw new Error(`${name} has no identity`);
			}
			return found;
		}
		const service = Effect.provideContext(OauthGrants, engine.context);
		function grantOf(name: Person, client: string) {
			return engine.grantIds.get(`${id(name)}-${client}`) ?? "";
		}
		return {
			ban: Effect.fnUntraced(function* (name: Person, length: "for good" | "for an hour") {
				story.tell(`${name} is banned ${length}`);
				const now = yield* Clock.currentTimeMillis;
				const { internalAdapter } = yield* Effect.promise(() => engine.auth.$context);
				const banExpires = length === "for good" ? null : new Date(now + HOUR);
				yield* Effect.promise(() => internalAdapter.updateUser(id(name), { banExpires, banned: true }));
			}),
			deny: (name: Person) =>
				Effect.sync(() => {
					story.tell(`admission denies ${name}`);
					engine.denied.add(id(name));
				}),
			// What each call of the service says while the grant storage is away.
			failures: () =>
				Effect.flatMap(service, (grants) =>
					Effect.all({
						"list": failure(grants.list(id("alice"), { limit: 100 })),
						"lookup": failure(grants.resolveGrant(grantOf("alice", "desktop"), id("alice"), "desktop")),
						"revoke all": failure(grants.revokeAllClients(id("alice"))),
						"revoke client": failure(grants.revokeClient(id("alice"), "desktop")),
					}),
				),
			list: (name: Person) =>
				Effect.flatMap(service, (grants) => grants.list(id(name), { limit: 100 })).pipe(
					Effect.map((grants) => [...grants].sort((a, b) => a.clientId.localeCompare(b.clientId))),
				),
			revokeAllClients: (name: Person) => {
				story.tell(`${name} revokes every client`);
				return Effect.flatMap(service, (grants) => grants.revokeAllClients(id(name)));
			},
			revokeClient: (name: Person, client: string) => {
				story.tell(`${name} revokes ${client}`);
				return Effect.flatMap(service, (grants) => grants.revokeClient(id(name), client));
			},
			storageFails: () => {
				story.tell("grant storage becomes unavailable");
				return engine.sql`alter table "oauthConsent" rename to "unavailableConsent"`;
			},
			storedTokens: Effect.fnUntraced(function* (name: Person) {
				const { adapter } = yield* Effect.promise(() => engine.auth.$context);
				const where = [{ field: "userId", value: id(name) }];
				return yield* Effect.promise(async () => ({
					access: await adapter.count({ model: "oauthAccessToken", where }),
					refresh: await adapter.count({ model: "oauthRefreshToken", where }),
				}));
			}),
			subject: (name: Person, client: string, granted: { readonly client?: string; readonly name?: Person } = {}) =>
				Effect.flatMap(service, (grants) => grants.resolveGrant(grantOf(granted.name ?? name, granted.client ?? client), id(name), client)).pipe(
					Effect.map(Option.match({ onNone: () => "refused", onSome: (grant) => grant.user.name })),
				),
			timePasses: (milliseconds: number) => {
				story.tell(`${milliseconds} milliseconds pass`);
				return TestClock.adjust(milliseconds);
			},
		};
	},
});

export const existingGrants = oauthGrants.trait(
	"grants",
	"alice and bob already consented to desktop and phone clients with stored tokens",
	function* (engine) {
		const { adapter } = yield* Effect.promise(() => engine.auth.$context);
		const now = DateTime.toDateUtc(yield* DateTime.now);
		const expiresAt = new Date(now.getTime() + HOUR);
		// Minted grants isolate identity's lifecycle from the provider's OAuth flow.
		for (const clientId of ["desktop", "phone"]) {
			yield* Effect.promise(() => adapter.create({ data: { clientId, redirectUris: ["http://localhost/callback"] }, model: "oauthClient" }));
			for (const userId of engine.people.values()) {
				const consent = yield* Effect.promise(() =>
					adapter.create<{ id: string }>({ data: { clientId, createdAt: now, scopes: ["mcp"], updatedAt: now, userId }, model: "oauthConsent" }),
				);
				engine.grantIds.set(`${userId}-${clientId}`, consent.id);
				for (const model of ["oauthAccessToken", "oauthRefreshToken"]) {
					const token = `${userId}-${clientId}-${model}`;
					yield* Effect.promise(() => adapter.create({ data: { clientId, createdAt: now, expiresAt, scopes: ["mcp"], token, userId }, model }));
				}
			}
		}
	},
);
