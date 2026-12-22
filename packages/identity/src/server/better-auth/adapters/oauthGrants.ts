import type { AuthContext } from "better-auth";
import { Clock, Effect, Layer, Option, Schema } from "effect";
import { AuthUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { OauthGrant, OauthGrants } from "#server/oauthGrants.ts";

export interface GrantStorage {
	readonly adapter: {
		readonly transaction: <A>(run: (adapter: Pick<AuthContext["adapter"], "deleteMany">) => Promise<A>) => Promise<A>;
	};
}

export interface OauthGrantAuth {
	readonly $context: Promise<{
		readonly adapter: GrantStorage["adapter"] & Pick<AuthContext["adapter"], "findOne" | "findMany">;
		readonly internalAdapter: Pick<AuthContext["internalAdapter"], "findUserById">;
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

function unavailable(cause: unknown) {
	return Object.assign(new AuthUnavailable({ message: "OAuth grant storage failed" }), { cause });
}

export function betterAuthOauthGrants(options: {
	readonly auth: OauthGrantAuth;
	readonly admitsUser: (userId: string) => Effect.Effect<boolean, AuthUnavailable>;
}) {
	const { auth, admitsUser } = options;
	const revoke = Effect.fn("Identity.revoke")(function* (userId: string, clientId?: string) {
		yield* Effect.tryPromise({
			catch: unavailable,
			try: async () => deleteGrants(await auth.$context, userId, clientId),
		});
	});
	return Layer.succeed(OauthGrants, {
		list: Effect.fn("OauthGrants.list")(function* (userId: string, page: { readonly limit: number; readonly offset?: number }) {
			const consents = yield* Effect.tryPromise({
				catch: unavailable,
				try: async () => {
					const { adapter } = await auth.$context;
					return adapter.findMany({
						...page,
						model: "oauthConsent",
						sortBy: { direction: "asc", field: "id" },
						where: [{ field: "userId", value: userId }],
					});
				},
			});
			return yield* Schema.decodeUnknownEffect(Schema.Array(OauthGrant))(consents).pipe(Effect.mapError(unavailable));
		}),
		resolveGrant: Effect.fn("OauthGrants.resolveGrant")(function* (grantId: string, userId: string, clientId: string) {
			const now = yield* Clock.currentTimeMillis;
			const subject = yield* Effect.tryPromise({
				catch: unavailable,
				try: async () => {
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
				},
			});
			if (subject === null || !(yield* admitsUser(subject.user.id))) {
				return Option.none();
			}
			const role: unknown = Reflect.get(subject.user, "role");
			const grant = yield* Schema.decodeUnknownEffect(OauthGrant)(subject.consent).pipe(Effect.mapError(unavailable));
			return Option.some({
				scopes: grant.scopes,
				user: {
					email: subject.user.email,
					emailVerified: subject.user.emailVerified,
					id: subject.user.id,
					name: subject.user.name,
					...(typeof role === "string" ? { role } : {}),
				},
			});
		}),
		revokeAllClients: (userId) => revoke(userId),
		revokeClient: (userId, clientId) => revoke(userId, clientId),
	});
}
