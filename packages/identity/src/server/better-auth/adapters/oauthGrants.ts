import type { AuthContext } from "better-auth";
import { Effect, Layer, Option, Schema } from "effect";
import { type AdmittingAuth, admittedUser } from "#server/better-auth/adapters/admittedUser.ts";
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

export function betterAuthOauthGrants(options: AdmittingAuth & { readonly auth: OauthGrantAuth }) {
	const { auth } = options;
	const admitted = admittedUser(options);
	const namesOf = Effect.fnUntraced(function* (clientIds: readonly string[]) {
		const clients = yield* fromStorage(async () =>
			(await auth.$context).adapter.findMany({
				model: "oauthClient",
				where: [{ field: "clientId", operator: "in", value: [...clientIds] }],
			}),
		).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Clients)), Effect.catch(providerFailure));
		return new Map(clients.map(({ clientId, name }) => [clientId, name]));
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
			const names = yield* namesOf(consents.map(({ clientId }) => clientId));
			return consents.map(({ clientId, createdAt, scopes }) => ({ clientId, connectedAt: createdAt, name: names.get(clientId) ?? null, scopes }));
		}),
		resolveGrant: Effect.fn("OauthGrants.resolveGrant")(function* (grantId: string, userId: string, clientId: string) {
			const session = yield* admitted(userId);
			if (Option.isNone(session)) {
				return Option.none();
			}
			const consent = yield* fromStorage(async () =>
				(await auth.$context).adapter.findOne({
					model: "oauthConsent",
					where: [
						{ field: "id", value: grantId },
						{ field: "userId", value: userId },
						{ field: "clientId", value: clientId },
					],
				}),
			);
			if (consent === null) {
				return Option.none();
			}
			const { scopes } = yield* Schema.decodeUnknownEffect(Granted)(consent).pipe(Effect.catch(providerFailure));
			const names = yield* namesOf([clientId]);
			return Option.some({ ...session.value, program: { id: clientId, name: names.get(clientId) ?? null }, scopes });
		}),
		revokeClient: Effect.fn("OauthGrants.revokeClient")(function* (userId: string, clientId: string) {
			yield* fromStorage(async () => deleteGrants(await auth.$context, userId, clientId));
		}),
	});
}
