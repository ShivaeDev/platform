import type { AuthContext } from "better-auth";
import { Clock, Effect, Layer, Option, Schema } from "effect";
import type { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { fromStorage } from "#server/better-auth/adapters/fromStorage.ts";
import { OauthGrants } from "#server/oauthGrants.ts";
import { providerFailure } from "#server/providerFailure.ts";

const Consents = Schema.Array(Schema.Struct({ clientId: Schema.String, createdAt: Schema.DateTimeUtcFromDate, scopes: Schema.Array(Schema.String) }));
const Clients = Schema.Array(Schema.Struct({ clientId: Schema.String, name: Schema.NullishOr(Schema.String) }));
const Granted = Schema.Struct({ scopes: Schema.Array(Schema.String) });

export interface GrantStorage {
	readonly adapter: {
		readonly transaction: <A>(run: (adapter: Pick<AuthContext["adapter"], "deleteMany">) => Promise<A>) => Promise<A>;
	};
}

export interface OauthGrantAuth {
	readonly $context: Promise<{
		readonly adapter: GrantStorage["adapter"] & Pick<AuthContext["adapter"], "findOne" | "findMany">;
		readonly internalAdapter: Pick<AuthContext["internalAdapter"], "findAccounts" | "findUserById">;
	}>;
}

export async function deleteGrants({ adapter }: GrantStorage, userId: string, clientId?: string) {
	const where = [{ field: "userId", value: userId }, ...(clientId === undefined ? [] : [{ field: "clientId", value: clientId }])];
	await adapter.transaction(async (transaction) => {
		for (const model of ["oauthConsent", "oauthAccessToken", "oauthRefreshToken"]) {
			await transaction.deleteMany({ model, where });
		}
	});
}

export function betterAuthOauthGrants(options: {
	readonly auth: OauthGrantAuth;
	readonly admitsUser: (userId: string) => Effect.Effect<boolean, AuthUnavailable>;
}) {
	const { auth, admitsUser } = options;
	const revoke = Effect.fn("Identity.revoke")(function* (userId: string, clientId?: string) {
		yield* fromStorage(async () => deleteGrants(await auth.$context, userId, clientId));
	});
	return Layer.succeed(OauthGrants, {
		list: Effect.fn("OauthGrants.list")(function* (userId: string) {
			const { adapter } = yield* fromStorage(() => auth.$context);
			const consents = yield* fromStorage(() =>
				adapter.findMany({
					model: "oauthConsent",
					sortBy: { direction: "desc", field: "createdAt" },
					where: [{ field: "userId", value: userId }],
				}),
			).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Consents)), Effect.catch(providerFailure));
			if (consents.length === 0) {
				return [];
			}
			const clients = yield* fromStorage(() =>
				adapter.findMany({
					model: "oauthClient",
					where: [{ field: "clientId", operator: "in", value: consents.map(({ clientId }) => clientId) }],
				}),
			).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Clients)), Effect.catch(providerFailure));
			const names = new Map(clients.map(({ clientId, name }) => [clientId, name]));
			return consents.map(({ clientId, createdAt, scopes }) => ({ clientId, connectedAt: createdAt, name: names.get(clientId) ?? null, scopes }));
		}),
		resolveGrant: Effect.fn("OauthGrants.resolveGrant")(function* (grantId: string, userId: string, clientId: string) {
			const now = yield* Clock.currentTimeMillis;
			const subject = yield* fromStorage(async () => {
				const { adapter, internalAdapter } = await auth.$context;
				const user = await internalAdapter.findUserById(userId);
				if (user === null) {
					return null;
				}
				const banExpires: unknown = Reflect.get(user, "banExpires");
				if (Reflect.get(user, "banned") === true && !(banExpires instanceof Date && banExpires.getTime() < now)) {
					return null;
				}
				const consent = await adapter.findOne({
					model: "oauthConsent",
					where: [
						{ field: "id", value: grantId },
						{ field: "userId", value: userId },
						{ field: "clientId", value: clientId },
					],
				});
				return consent === null ? null : { consent, user };
			});
			if (subject === null || !(yield* admitsUser(subject.user.id))) {
				return Option.none();
			}
			const role: unknown = Reflect.get(subject.user, "role");
			const grant = yield* Schema.decodeUnknownEffect(Granted)(subject.consent).pipe(Effect.catch(providerFailure));
			return Option.some({
				scopes: grant.scopes,
				user: {
					email: subject.user.email,
					emailVerified: subject.user.emailVerified,
					id: subject.user.id,
					name: subject.user.name,
					providerAccounts: fromStorage(async () => (await auth.$context).internalAdapter.findAccounts(subject.user.id)),
					...(typeof role === "string" ? { role } : {}),
				},
			});
		}),
		revokeAllClients: (userId) => revoke(userId),
		revokeClient: (userId, clientId) => revoke(userId, clientId),
	});
}
