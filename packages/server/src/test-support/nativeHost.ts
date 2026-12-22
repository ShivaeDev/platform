import { Effect, Layer, Schema, Stream } from "effect";
import { Rpc, RpcGroup, RpcTest } from "effect/rpc";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostBoundary } from "#hostBoundary.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { wordsShown } from "#test/notes-app/wordsShown.ts";

const declaration = { error: InternalServerError, success: Schema.String };
const Api = RpcGroup.make(
	Rpc.make("note", declaration),
	Rpc.make("notes", { ...declaration, stream: true }),
	Rpc.make("feed", { ...declaration, stream: true }),
);

function broken(): never {
	throw new Error("database password=private-value");
}

const handlers = rpcHandlers(Api, {
	feed: () => Rpc.fork(Stream.concat(Stream.succeed("Buy milk"), Stream.sync(broken))),
	note: (): Effect.Effect<string> => broken(),
	notes: (): Stream.Stream<string> => broken(),
}).pipe(Layer.provide(Layer.succeed(BoundaryWording, { message: "Your notes are safe. Please try that again." })));

export const nativeHost = storyKit({
	*create() {
		return { client: yield* RpcTest.makeClient(Api).pipe(Effect.provide(hostBoundary(Api, handlers))) };
	},
	name: "native RPC host",
	stages: [],
	verbs: ({ client }, story) => ({
		reads: (what: "a note" | "the notes" | "the feed") => {
			story.tell(`someone reads ${what}`);
			const read = {
				"a note": client.note(),
				"the feed": Stream.mkString(client.feed()),
				"the notes": Stream.mkString(client.notes()),
			};
			return answered(read[what], wordsShown);
		},
	}),
});
