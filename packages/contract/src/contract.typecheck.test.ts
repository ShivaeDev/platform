import { Effect, Schema, Stream } from "effect";
import type { Rpc, RpcClient, RpcGroup } from "effect/rpc";
import type { RpcClientError } from "effect/rpc/RpcClientError";
import { expectTypeOf } from "vitest";
import type { InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { contract } from "#contract.ts";
import { command, query, stream } from "#operation.ts";
import type { MissingReadPolicy, QueryReadDenied } from "#readPolicyErrors.ts";
import { Denied, type Guard, type Note, type NoteMissing, Notes } from "#test/notes.ts";
import type { WebSocketRequired } from "#WebSocketRequired.ts";

type Rpcs = RpcGroup.Rpcs<typeof Notes>;
type Changes = Rpc.ExtractTag<Rpcs, "notes.$changes">;
declare const client: RpcClient.RpcClient.Flat<Rpcs, RpcClientError>;

const changes = client("notes.$changes", { queries: [{ payload: { id: 1 }, query: "get" }] });
expectTypeOf(changes).toEqualTypeOf<
	Stream.Stream<
		| QueryReadDenied
		| { readonly _tag: "Syncing" }
		| { readonly _tag: "Synced"; readonly ids: readonly number[] }
		| { readonly _tag: "Unchanged"; readonly queryIndex: number }
		| { readonly _tag: "Result"; readonly query: "get"; readonly queryIndex: number; readonly value: Note }
		| { readonly _tag: "Result"; readonly query: "list"; readonly queryIndex: number; readonly value: readonly Note[] },
		Denied | NoteMissing | InternalServerError | ServiceUnavailable | MissingReadPolicy | QueryReadDenied | WebSocketRequired | RpcClientError
	>
>();
expectTypeOf<Rpc.Payload<Changes>>().toEqualTypeOf<{
	readonly queries: readonly (
		| { readonly query: "get"; readonly payload: { readonly id: number } }
		| { readonly query: "list"; readonly payload: Schema.Void["Type"] }
	)[];
}>();
expectTypeOf<Rpc.Middleware<Changes>>().toEqualTypeOf<Guard>();

const Empty = contract("empty", {});
type EmptyChanges = RpcGroup.Rpcs<typeof Empty>;
expectTypeOf<EmptyChanges["_tag"]>().toEqualTypeOf<"empty.$changes">();
expectTypeOf<Rpc.Middleware<EmptyChanges>>().toEqualTypeOf<never>();

expectTypeOf<RpcGroup.Rpcs<typeof Notes.application>>().toEqualTypeOf<Exclude<Rpcs, Changes>>();
expectTypeOf<Rpc.Middleware<RpcGroup.Rpcs<typeof Notes.application>>>().toEqualTypeOf<Guard>();
expectTypeOf<RpcGroup.Rpcs<typeof Empty.application>>().toEqualTypeOf<never>();
const Explicit = Notes.omit("notes.$changes");
expectTypeOf(Notes.application).toEqualTypeOf<typeof Explicit>();

const Mixed = contract("mixed", {
	commands: [command("write", { invalidates: () => [] })],
	queries: [query("read", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.Number })],
	streams: [stream("follow", { reads: () => [], success: Schema.String })],
});
type MixedRead = Rpc.ExtractTag<RpcGroup.Rpcs<typeof Mixed>, "mixed.read">;
expectTypeOf<Rpc.ErrorExit<MixedRead>>().toEqualTypeOf<
	InternalServerError | ServiceUnavailable | QueryReadDenied | MissingReadPolicy | WebSocketRequired
>();
const handlers = Mixed.application.of({
	"mixed.follow": () => Stream.empty,
	"mixed.read": () => Effect.succeed(1),
	"mixed.write": () => Effect.void,
});
Mixed.application.toLayer(Effect.succeed(handlers));
expectTypeOf<RpcGroup.Rpcs<typeof Mixed.application>["_tag"]>().toEqualTypeOf<"mixed.read" | "mixed.write" | "mixed.follow">();
// @ts-expect-error The full contract still requires its changes stream handler.
Mixed.toLayer(handlers);

// @ts-expect-error Subscriptions only name declared queries.
client("notes.$changes", { queries: [{ payload: { id: 1, title: "Changed" }, query: "rename" }] });
// @ts-expect-error Query payload schemas also type subscription references.
client("notes.$changes", { queries: [{ payload: { id: "one" }, query: "get" }] });
// @ts-expect-error Raw keys are not a subscription payload.
client("notes.$changes", { keys: [] });

const Pushed = contract("pushed", {
	queries: [
		query("read", {
			readPolicy: () => Effect.succeed(true),
			reads: () => [],
			rejections: { Denied },
			success: Schema.BigIntFromString,
		}),
		query("text", { readPolicy: () => Effect.succeed(true), reads: () => [], success: Schema.String }),
	],
});
type PushedChanges = Rpc.ExtractTag<RpcGroup.Rpcs<typeof Pushed>, "pushed.$changes">;
expectTypeOf<Rpc.SuccessChunk<PushedChanges>>().toEqualTypeOf<
	| QueryReadDenied
	| { readonly _tag: "Syncing" }
	| { readonly _tag: "Synced"; readonly ids: readonly number[] }
	| { readonly _tag: "Result"; readonly query: "text"; readonly queryIndex: number; readonly value: string }
	| { readonly _tag: "Unchanged"; readonly queryIndex: number }
	| {
			readonly _tag: "Result";
			readonly query: "read";
			readonly queryIndex: number;
			readonly value: bigint;
	  }
>();
expectTypeOf<Rpc.ErrorExit<PushedChanges>>().toEqualTypeOf<
	MissingReadPolicy | QueryReadDenied | WebSocketRequired | Denied | InternalServerError | ServiceUnavailable
>();
