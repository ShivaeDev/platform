import { Effect, Layer, Schema } from "effect";
import { contract } from "@shivaedev/contract/contract.ts";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import { command } from "@shivaedev/contract/operation.ts";
import { heldReplies } from "@shivaedev/test-kits/contract/heldReplies.ts";
import { layerLiveMemoryProtocol } from "@shivaedev/test-kits/contract/liveMemoryProtocol.ts";

const Notes = contract("notes", {
	commands: [command("remove", { invalidates: () => [], payload: { id: Schema.Number }, success: Schema.Void })],
	queries: [],
});

// The app's client and the host that removes its notes, whose answers a story can hold back.
export const removals = Effect.gen(function* () {
	const host = layerLiveMemoryProtocol(Notes, Notes.application.toLayer({ "notes.remove": () => Effect.void }));
	const network = yield* heldReplies(Layer.succeedContext(yield* Layer.build(host)));
	const client = makeClient({ notes: Notes }, { protocol: network.protocol, url: "memory://notes" });
	return { activity: network.activity(client), client, holdsAnswer: network.holds("notes.remove") };
});

export type Removals = Effect.Success<typeof removals>;
