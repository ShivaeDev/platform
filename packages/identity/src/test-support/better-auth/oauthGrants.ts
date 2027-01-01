import { betterAuth } from "better-auth";
import { getMigrations } from "better-auth/db/migration";
import { admin, jwt, testUtils } from "better-auth/plugins";
import { DateTime, type Duration, Effect, Layer, Option } from "effect";
import { TestClock } from "effect/testing";
import { signedInUser } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";
import { betterAuthOauthGrants } from "#server/better-auth/adapters/oauthGrants.ts";
import { betterAuthOauthProvider } from "#server/better-auth/adapters/oauthProvider.ts";
import { sweepExpiredSessions } from "#server/better-auth/sweepExpiredSessions.ts";
import { OauthGrants } from "#server/oauthGrants.ts";
import { storyClock, withIdentityDatabase } from "#test/clock.ts";
import { postgres, testDatabase } from "#test/postgres.ts";

type Person = "alice" | "bob";

const HOUR = 3_600_000;

export const oauthGrants = storyKit({
	around: withIdentityDatabase,
	clock: storyClock,
	*create() {
		const database = yield* betterAuthDatabase();
		const options = {
			"baseURL": "http://localhost:3000",
			database,
			logger: { disabled: true },
			plugins: [admin(), jwt(), testUtils(), betterAuthOauthProvider({ consentPage: "/consent", loginPage: "/login", resourcePath: "/mcp" })],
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
		return { auth, context: yield* Layer.build(layer), declaration: { options }, denied, grantIds: new Map<string, string>(), people };
	},
	inspect: ({ people }) => ({ people: [...people.keys()] }),
	layer: postgres,
	name: "identity OAuth grants on PostgreSQL",
	runIf: testDatabase,
	stages: ["grants"],
	verbs: (engine) => {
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
			deny: (name: Person) =>
				Effect.sync(() => {
					engine.denied.add(id(name));
				}),
			list: (name: Person) =>
				Effect.flatMap(service, (grants) => grants.list(id(name))).pipe(
					Effect.map((grants) => grants.map(({ connectedAt, ...grant }) => ({ ...grant, connectedAt: DateTime.formatIso(connectedAt) }))),
				),
			revokeClient: (name: Person, client: string) => Effect.flatMap(service, (grants) => grants.revokeClient(id(name), client)),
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
			sweeps: () => sweepExpiredSessions(engine.declaration),
			timePasses: (duration: Duration.Input) => TestClock.adjust(duration),
		};
	},
});

export const existingGrants = oauthGrants.trait(
	"grants",
	"alice and bob consented to a phone client without a name an hour ago and to a desktop client now, and both have tokens that last two hours",
	function* (engine) {
		const { adapter } = yield* Effect.promise(() => engine.auth.$context);
		const now = DateTime.toDateUtc(yield* DateTime.now);
		// Minted grants isolate identity's lifecycle from the provider's OAuth flow.
		for (const { clientId, connectedAt, name } of [
			{ clientId: "phone", connectedAt: new Date(now.getTime() - HOUR) },
			{ clientId: "desktop", connectedAt: now, name: "Claude" },
		]) {
			yield* Effect.promise(() => adapter.create({ data: { clientId, name, redirectUris: ["http://localhost/callback"] }, model: "oauthClient" }));
			const expiresAt = new Date(connectedAt.getTime() + 2 * HOUR);
			for (const userId of engine.people.values()) {
				const consent = yield* Effect.promise(() =>
					adapter.create<{ id: string }>({
						data: { clientId, createdAt: connectedAt, scopes: ["mcp"], updatedAt: connectedAt, userId },
						model: "oauthConsent",
					}),
				);
				engine.grantIds.set(`${userId}-${clientId}`, consent.id);
				for (const model of ["oauthAccessToken", "oauthRefreshToken"]) {
					const token = `${userId}-${clientId}-${model}`;
					yield* Effect.promise(() =>
						adapter.create({ data: { clientId, createdAt: connectedAt, expiresAt, scopes: ["mcp"], token, userId }, model }),
					);
				}
			}
		}
	},
);
