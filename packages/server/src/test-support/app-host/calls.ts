import { Effect, Layer, Logger, Redacted, Schema } from "effect";
import { Rpc, RpcGroup, RpcMiddleware } from "effect/rpc";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

export const VISITOR_ADDRESS = "203.0.113.7";

class MaskedRejection extends Schema.TaggedError<MaskedRejection>()("MaskedRejection", {
	active: Schema.Boolean.annotate({ sensitive: true }),
	count: Schema.Number.annotate({ sensitive: true }),
	encoded: Schema.NumberFromString.check(Schema.isGreaterThan(0)).annotate({ redactionMask: "1", sensitive: true }),
	items: Schema.Array(Schema.String).annotate({ sensitive: true }),
	message: Schema.String,
	nil: Schema.Null.annotate({ sensitive: true }),
	positive: Schema.Number.check(Schema.isGreaterThan(0)).annotate({ redactionMask: 1, sensitive: true }),
	profile: Schema.Struct({ age: Schema.Number, city: Schema.String }).annotate({ sensitive: true }),
}) {}

const PrivateNote = Schema.String.annotate({ sensitive: true });
const PublicRefusal = Schema.Struct({ _tag: Schema.Literal("Refused"), note: Schema.String });
const PublicFailure = Schema.Struct({
	items: Schema.Array(Schema.Number),
	nested: Schema.Unknown,
	note: Schema.String,
	wide: Schema.Record(Schema.String, Schema.String),
});
// The host's own list of sensitive keys names customerRef.
const secrets = {
	customerRef: Schema.String,
	sealed: Schema.RedactedFromValue(Schema.String),
	sensitiveNote: PrivateNote,
	visible: Schema.String,
};
const Rejected = Schema.Struct({ _tag: Schema.Literal("Rejected"), ...secrets });

class Lookup extends RpcMiddleware.Service<Lookup>()("@shivaedev/server/test/Lookup") {}

export const Calls = RpcGroup.make(
	Rpc.make("crash", { error: Rejected, payload: secrets, success: Schema.Void }),
	Rpc.make("echo", { payload: { text: Schema.String }, success: Schema.String }),
	Rpc.make("exportLink", { success: Schema.Struct({ expiresAt: Schema.Date, path: Schema.String }) }),
	Rpc.make("guarded", { error: InternalServerError, success: Schema.Void }).middleware(Lookup),
	Rpc.make("handOver", { payload: { order: Schema.String }, success: Schema.Void }),
	Rpc.make("maskedFailure", { error: Schema.Union([MaskedRejection, InternalServerError]), success: Schema.Void }),
	Rpc.make("postToBoard", { error: PublicRefusal, success: Schema.Void }),
	Rpc.make("publicFailure", { error: PublicFailure, payload: PublicFailure, success: Schema.Void }),
	Rpc.make("reject", { error: Rejected, payload: secrets, success: Schema.Void }),
	Rpc.make("saveDiary", { error: Schema.Struct({ _tag: Schema.Literal("Refused"), note: PrivateNote }), success: Schema.Void }),
	Rpc.make("saveOrder", { error: Schema.Literal("refused"), payload: { comment: Schema.String }, success: Schema.Void }),
);

const recorded = Effect.fnUntraced(function* (payload: Schema.Struct.Type<typeof secrets>) {
	const diagnostic = { ...payload, sealed: Redacted.value(payload.sealed) };
	yield* Effect.logInfo("diagnostic").pipe(Effect.annotateLogs(diagnostic));
	yield* Effect.annotateCurrentSpan(diagnostic);
	return diagnostic;
});

const refuse = Effect.fnUntraced(function* (place: string, note: string) {
	yield* Effect.logInfo(`${place} refused`).pipe(Effect.annotateLogs({ note }));
	yield* Effect.annotateCurrentSpan({ note });
	return yield* Effect.fail({ _tag: "Refused" as const, note });
});

export const callHandlers = rpcHandlers(Calls, {
	crash: (payload) =>
		Effect.flatMap(recorded(payload), (diagnostic) => Effect.die(Object.assign(new Error("crashed with token=hidden-token"), diagnostic))),
	echo: ({ text }) => Effect.as(Effect.logInfo(`echoed ${text.length} characters`), text),
	exportLink: () => Effect.succeed({ expiresAt: new Date(Number.NaN), path: "/exports/hidden-key" }),
	guarded: () => Effect.void,
	handOver: () => Effect.void.pipe(Effect.withSpan("visitor request", { attributes: { "client.address": VISITOR_ADDRESS }, kind: "server" })),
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
	postToBoard: () => refuse("board", "lunch at noon"),
	publicFailure: (payload) => Effect.fail(payload),
	reject: (payload) => Effect.andThen(recorded(payload), Effect.fail({ _tag: "Rejected" as const, ...payload })),
	saveDiary: () => refuse("diary", "a private thought"),
	saveOrder: () => Effect.fail("refused" as const),
}).pipe(Layer.merge(Layer.succeed(Lookup, () => Effect.die(new Error("Cannot reach postgres://app:hidden-password@localhost/db")))));

// Effect's tracer logger makes each log an event of its span and copies the log's annotations onto it.
export const logsAsEvents = Logger.layer([Logger.tracerLogger], { mergeWithExisting: true });

export const NoteBothPrivateAndPublic = RpcGroup.make(Rpc.make("readDiary", { error: PublicRefusal, success: Schema.Struct({ note: PrivateNote }) }));
export const noteHandlers = rpcHandlers(NoteBothPrivateAndPublic, { readDiary: () => Effect.succeed({ note: "a private thought" }) });
