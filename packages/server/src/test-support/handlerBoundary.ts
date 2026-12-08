import { Effect, Layer, Schema, Stream } from "effect";
import { Rpc, RpcGroup, RpcTest } from "effect/rpc";
import { ConnectionError, SqlError } from "effect/sql/SqlError";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { Conflict, InternalServerError, ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { hostBoundary } from "#hostBoundary.ts";
import { rpcHandlers } from "#rpcHandlers.ts";

const Outcome = Schema.Literals(["success", "throws", "defect", "declared", "lost connection"]);
type Outcome = typeof Outcome.Type;
const declaration = {
	error: Schema.Union([Conflict, InternalServerError, ServiceUnavailable]),
	payload: { outcome: Outcome },
	success: Schema.String,
};
const Api = RpcGroup.make(
	Rpc.make("Read", declaration),
	Rpc.make("ForkRead", declaration),
	Rpc.make("Follow", { ...declaration, stream: true }),
	Rpc.make("ForkFollow", { ...declaration, stream: true }),
);

function perform(outcome: Outcome): Effect.Effect<string, Conflict | SqlError> {
	switch (outcome) {
		case "throws":
			throw new Error("database password=private-value");
		case "success":
			return Effect.succeed("a note");
		case "defect":
			return Effect.die(new Error("database unavailable"));
		case "declared":
			return Effect.fail(new Conflict({ field: "title", message: "Title is taken" }));
		case "lost connection":
			return Effect.fail(new SqlError({ reason: new ConnectionError({ cause: new Error("socket reset"), message: "Connection lost" }) }));
	}
}

const handlers = hostBoundary(
	Api,
	rpcHandlers(Api, {
		Follow: ({ outcome }) => Stream.fromEffect(perform(outcome)),
		ForkFollow: ({ outcome }) => Rpc.fork(Stream.fromEffect(perform(outcome))),
		ForkRead: ({ outcome }) => Rpc.fork(perform(outcome)),
		Read: ({ outcome }) => perform(outcome),
	}),
).pipe(Layer.provide(Layer.succeed(BoundaryWording, { message: "Notes unavailable", unavailable: "Notes are offline" })));

export const handlerBoundary = storyKit({
	*create() {
		const client = yield* RpcTest.makeClient(Api).pipe(Effect.provide(handlers));
		return { client };
	},
	name: "host boundary around served handlers",
	stages: [],
	verbs: ({ client }, story) => ({
		call: (method: "Read" | "ForkRead" | "Follow" | "ForkFollow", outcome: Outcome) => {
			story.tell(`the native client calls ${method} with ${outcome}`);
			const result =
				method === "Follow" || method === "ForkFollow"
					? Stream.runCollect(client[method]({ outcome }))
					: client[method]({ outcome }).pipe(Effect.map((value) => [value]));
			return result.pipe(Effect.match({ onFailure: (rejected) => ({ rejected }), onSuccess: (received) => ({ received }) }));
		},
	}),
});
