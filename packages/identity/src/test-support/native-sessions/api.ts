import { Effect, Option, Schema } from "effect";
import { HttpServerRequest } from "effect/http";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import { AuthUnavailable, Forbidden, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "@shivaedev/server/rpcHandlers.ts";
import { Identity, SessionUser, SessionUserWithProviderAccounts } from "#identity.ts";
import { AuthenticatedUserWithProviderAccounts } from "#middleware.ts";

const Profile = Schema.Struct({ email: Schema.String, id: Schema.String, name: Schema.String, role: Schema.NullOr(Schema.String) });

export const Api = contract("native", {
	keyScope: "session",
	queries: [
		query("accounts", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			rejections: { AuthUnavailable, Unauthorized },
			success: Schema.Array(Schema.Struct({ accountId: Schema.String, providerId: Schema.String })),
		}),
		query("profile", {
			payload: { owner: Schema.String },
			readPolicy: () => Effect.succeed(true),
			reads: () => [{ _tag: "List", collection: "profile" }],
			rejections: { Forbidden },
			success: Profile,
		}),
		query("restrictedProfile", {
			payload: { owner: Schema.String },
			readPolicy: ({ owner }, viewer) => Effect.succeed(Option.isSome(viewer) && viewer.value.id === owner),
			reads: () => [{ _tag: "List", collection: "profile" }],
			success: Profile,
		}),
	],
}).middleware(AuthenticatedUserWithProviderAccounts);

export const handlers = rpcHandlers(Api.application, {
	"native.accounts": () => Effect.flatMap(SessionUserWithProviderAccounts, (user) => user.providerAccounts),
	"native.profile": ({ owner }) =>
		Effect.gen(function* () {
			const identity = yield* Identity;
			const user = yield* SessionUser;
			if (identity.id !== owner) {
				return yield* new Forbidden({ message: "This profile belongs to another account" });
			}
			return { email: user.email, id: identity.id, name: user.name, role: user.role ?? null };
		}),
	"native.restrictedProfile": () => Effect.map(SessionUser, (user) => ({ ...user, role: user.role ?? null })),
});

export const diagnostic = Effect.gen(function* () {
	const request = yield* HttpServerRequest.HttpServerRequest;
	const encoded = `Bearer ${encodeURIComponent(request.headers.authorization?.slice(7) ?? "")}`;
	yield* Effect.logInfo({ authorization: request.headers.authorization, detail: request.headers.authorization, encoded });
	yield* Effect.annotateCurrentSpan("detail", request.headers.authorization);
	yield* Effect.annotateCurrentSpan("encoded", encoded);
	return "diagnostic";
});
