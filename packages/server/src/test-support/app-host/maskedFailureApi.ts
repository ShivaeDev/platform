import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { Rpc, RpcClient, RpcGroup, RpcSerialization } from "effect/rpc";
import { ConnectionError, SqlError } from "effect/sql/SqlError";
import { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

export class MaskedRejection extends Schema.TaggedError<MaskedRejection>()("MaskedRejection", {
	active: Schema.Boolean.annotate({ sensitive: true }),
	count: Schema.Number.annotate({ sensitive: true }),
	encoded: Schema.NumberFromString.check(Schema.isGreaterThan(0)).annotate({ redactionMask: "1", sensitive: true }),
	items: Schema.Array(Schema.String).annotate({ sensitive: true }),
	message: Schema.String,
	nil: Schema.Null.annotate({ sensitive: true }),
	optional: Schema.optionalKey(Schema.String.annotate({ sensitive: true })),
	positive: Schema.Number.check(Schema.isGreaterThan(0)).annotate({ redactionMask: 1, sensitive: true }),
	profile: Schema.Struct({ age: Schema.Number, city: Schema.String }).annotate({ sensitive: true }),
}) {}
export const maskedFailureApi = RpcGroup.make(
	Rpc.make("nativeDefect", { success: Schema.Void }),
	Rpc.make("lostConnection", { error: Schema.Union([InternalServerError, ServiceUnavailable]), success: Schema.Void }),
	Rpc.make("maskedFailure", { error: Schema.Union([MaskedRejection, InternalServerError]), success: Schema.Void }),
);
export const maskedFailureHandlers = rpcHandlers(maskedFailureApi, {
	lostConnection: () => Effect.fail(new SqlError({ reason: new ConnectionError({ cause: new Error("socket reset"), message: "Connection lost" }) })),
	maskedFailure: () =>
		Effect.fail(
			new MaskedRejection({
				active: true,
				count: 987_654_321,
				encoded: 987_123,
				items: ["private item"],
				message: "Cannot save",
				nil: null,
				positive: 456_789,
				profile: { age: 42, city: "private city" },
			}),
		),
	nativeDefect: () => Effect.die(new Error("The ledger is out of balance")),
});

export function receiveMaskedFailure(url: string) {
	const protocol = RpcClient.layerProtocolHttp({ url: `${url}/rpc` }).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
	return Effect.gen(function* () {
		const client = yield* RpcClient.make(maskedFailureApi);
		return yield* client.maskedFailure().pipe(
			Effect.match({
				onFailure: (failure) => (failure instanceof MaskedRejection ? { ...failure, message: failure.message } : failure),
				onSuccess: () => "succeeded instead of failing",
			}),
		);
	}).pipe(Effect.provide(protocol), Effect.scoped);
}
