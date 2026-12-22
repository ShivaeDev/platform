import { Effect, Layer, Schema } from "effect";
import { Rpc, RpcGroup } from "effect/rpc";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { host } from "#test/app-host/story.ts";

const PrivateNote = Schema.String.annotate({ sensitive: true });
const PublicRefusal = Schema.Struct({ _tag: Schema.Literal("Refused"), note: Schema.String });

const notes = RpcGroup.make(
	Rpc.make("saveDiary", { error: Schema.Struct({ _tag: Schema.Literal("Refused"), note: PrivateNote }), success: Schema.Void }),
	Rpc.make("postToBoard", { error: PublicRefusal, success: Schema.Void }),
);
const refuse = Effect.fnUntraced(function* (place: string, note: string) {
	yield* Effect.logInfo(`${place} refused`).pipe(Effect.annotateLogs({ note }));
	yield* Effect.annotateCurrentSpan({ note });
	return yield* Effect.fail({ _tag: "Refused" as const, note });
});
const noteHandlers = rpcHandlers(notes, {
	postToBoard: () => refuse("board", "lunch at noon"),
	saveDiary: () => refuse("diary", "a private thought"),
});

export const diaryAndBoard = host.trait(
	"configured",
	"saveDiary refuses with a note its schema marks sensitive, and postToBoard refuses with a public note",
	(state) => {
		state.build = () => appHost({ config: state.config, group: notes, handlers: noteHandlers, policy: "loopback", services: Layer.empty });
	},
);

const ambiguous = RpcGroup.make(Rpc.make("readDiary", { error: PublicRefusal, success: Schema.Struct({ note: PrivateNote }) }));
const ambiguousHandlers = rpcHandlers(ambiguous, { readDiary: () => Effect.succeed({ note: "a private thought" }) });

export const noteBothPrivateAndPublic = host.trait(
	"configured",
	"readDiary answers with a note its schema marks sensitive and refuses with a public note",
	(state) => {
		state.build = () => appHost({ config: state.config, group: ambiguous, handlers: ambiguousHandlers, policy: "loopback", services: Layer.empty });
	},
);
