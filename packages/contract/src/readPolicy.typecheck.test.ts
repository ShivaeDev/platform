import { Context, Effect, type Layer } from "effect";
import { expectTypeOf } from "vitest";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { contract } from "#contract.ts";
import { query } from "#operation.ts";
import type { QueryReadPolicy } from "#readPolicy.ts";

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
// @ts-expect-error Every query declares its read policy, including plain reads.
query("unprotected", { reads: () => [] });
