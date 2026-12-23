import { Context, Effect, type Layer, Option, type Stream } from "effect";
import type { RpcGroup } from "effect/rpc";
import { expectTypeOf } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { contract } from "#contract.ts";
import type { LiveServer } from "#live-server/service.ts";
import { subscribe } from "#live-server/subscribe.ts";
import { query } from "#operation.ts";
import type { QuerySubscription } from "#querySubscription.ts";
import { authorizeReads, type QueryReadPolicy } from "#readPolicy.ts";
import type { MissingReadPolicies, QueryReadDenied } from "#readPolicyErrors.ts";
import { validateReadPolicies } from "#validateReadPolicies.ts";

class Database extends Context.Service<Database, boolean>()("@shivaedev/contract/test/PolicyDatabase") {}
const policy: QueryReadPolicy<void, ServiceUnavailable, Database> = () =>
	Effect.flatMap(Database, (available) =>
		available ? Effect.succeed(true) : Effect.fail(new ServiceUnavailable({ message: "Database unavailable" })),
	);
const Read = query("read", { readPolicy: policy, reads: () => [], rejections: { ServiceUnavailable } });
const Reads = contract("reads", { queries: [Read] });
const handlers = Reads.application.toLayer({ "reads.read": () => Effect.void });
expectTypeOf<Layer.Services<typeof handlers>>().toEqualTypeOf<Database>();
expectTypeOf<Effect.Error<ReturnType<typeof policy>>>().toEqualTypeOf<ServiceUnavailable>();
// @ts-expect-error Policy services must be installed even when the handler needs none.
const unprovided: Layer.Layer<Layer.Success<typeof handlers>> = handlers;
void unprovided;
// @ts-expect-error A policy can only fail with errors declared in the query's rejections.
query("undeclared", { readPolicy: policy, reads: () => [] });

declare const rpc: RpcGroup.Rpcs<typeof Reads.application>;
const authorized = authorizeReads(Effect.void, { payload: undefined, rpc }, Option.none());
expectTypeOf<Effect.Services<typeof authorized>>().toEqualTypeOf<Database>();

declare const subscription: QuerySubscription<ServiceUnavailable, Database>;
const updates = subscribe(subscription, () => Effect.asVoid(Database));
expectTypeOf<Effect.Services<typeof updates>>().toEqualTypeOf<typeof LiveServer.Identifier>();
expectTypeOf<Stream.Services<Effect.Success<typeof updates>>>().toEqualTypeOf<Database>();
expectTypeOf<Stream.Error<Effect.Success<typeof updates>>>().toEqualTypeOf<ServiceUnavailable | QueryReadDenied>();

const validated = validateReadPolicies(Reads);
expectTypeOf<Effect.Error<typeof validated>>().toEqualTypeOf<MissingReadPolicies>();
// @ts-expect-error Every query declares its read policy, including plain reads.
query("unprotected", { reads: () => [] });
