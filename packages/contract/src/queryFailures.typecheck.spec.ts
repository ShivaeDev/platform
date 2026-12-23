import type { Effect } from "effect";
import type * as Atom from "effect/reactivity/Atom";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { expectTypeOf } from "vitest";
import type { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { makeClient } from "#makeClient.ts";
import type { MissingReadPolicy, QueryReadDenied } from "#readPolicyErrors.ts";
import { type AccessDenied, type ClientOffline, type ListUnavailable, type NoteMissing, Records } from "#test/queryFailureContract.ts";
import type { WebSocketRequired } from "#WebSocketRequired.ts";

const api = makeClient({ records: Records }, { url: "https://app.test/rpc" }).api.records;
type QueryFailure = Atom.Failure<ReturnType<typeof api.get.query>>;
type Shared =
	AccessDenied | ClientOffline | InternalServerError | ServiceUnavailable | RpcClientError | QueryReadDenied | MissingReadPolicy | WebSocketRequired;

// Each query's atom fails only with its own rejection: a live subscription reruns that query alone.
expectTypeOf<QueryFailure>().toEqualTypeOf<NoteMissing | Shared>();
expectTypeOf<Atom.Failure<ReturnType<typeof api.list.query>>>().toEqualTypeOf<ListUnavailable | Shared>();
expectTypeOf<Effect.Error<ReturnType<typeof api.get.run>>>().toEqualTypeOf<NoteMissing | Shared>();
