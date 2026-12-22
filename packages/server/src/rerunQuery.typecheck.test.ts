import { Context, Effect, type Layer, Schema } from "effect";
import type { Rpc, RpcGroup } from "effect/rpc";
import { expectTypeOf } from "vitest";
import { contract } from "@shivaedev/contract/contract.ts";
import { query } from "@shivaedev/contract/operation.ts";
import type { MissingReadPolicy, QueryReadDenied } from "@shivaedev/contract/readPolicyErrors.ts";
import type { QueryRequest } from "@shivaedev/contract/serverMetadata.ts";
import type { WebSocketRequired } from "@shivaedev/contract/WebSocketRequired.ts";
import type { AuthUnavailable, Forbidden, InternalServerError, ServiceUnavailable, Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { Authenticated } from "@shivaedev/identity/middleware.ts";
import { rerunQuery } from "#rerunQuery.ts";

class Store extends Context.Service<Store, { readonly readable: boolean }>()("@shivaedev/server/rerun-test/Store") {}
class PolicyUnavailable extends Schema.TaggedError<PolicyUnavailable>()("PolicyUnavailable", {}) {}
class QueryUnavailable extends Schema.TaggedError<QueryUnavailable>()("QueryUnavailable", {}) {}
function readPolicy() {
	return Effect.flatMap(Store, ({ readable }) => (readable ? Effect.succeed(true) : Effect.fail(new PolicyUnavailable())));
}
const Api = contract("rerun", {
	queries: [
		query("compare", { readPolicy, reads: () => [], rejections: { PolicyUnavailable, QueryUnavailable }, success: Schema.String }),
		query("other", { readPolicy, reads: () => [], rejections: { PolicyUnavailable }, success: Schema.Number }),
	],
}).middleware(Authenticated);

declare const options: Parameters<Rpc.Handler<string>["handler"]>[1];
declare const request: QueryRequest;
const compared = Api.application.omit("rerun.other");
const rerun = rerunQuery(compared, options)(request);

expectTypeOf<Effect.Services<typeof rerun>>().toEqualTypeOf<Rpc.Handler<"rerun.compare"> | Store>();
expectTypeOf<Effect.Error<typeof rerun>>().toEqualTypeOf<
	| PolicyUnavailable
	| QueryUnavailable
	| QueryReadDenied
	| MissingReadPolicy
	| AuthUnavailable
	| Forbidden
	| Unauthorized
	| WebSocketRequired
	| InternalServerError
	| ServiceUnavailable
>();

declare const handlers: Layer.Layer<Rpc.ToHandler<RpcGroup.Rpcs<typeof Api.application>>>;
const applicationRerun = rerunQuery(Api.application, options)(request).pipe(Effect.provide(handlers));
expectTypeOf<Effect.Services<typeof applicationRerun>>().toEqualTypeOf<Store>();
