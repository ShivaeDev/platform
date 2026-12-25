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

// The app's client and the host that removes its notes, whose answers a story can hold back or break.
export const removals = Effect.gen(function* () {
	let broken = false;
	const remove = Effect.suspend(() => (broken ? Effect.die(new Error("The notes are gone")) : Effect.void));
	const host = layerLiveMemoryProtocol(Notes, Notes.application.toLayer({ "notes.remove": () => remove }));
	const network = yield* heldReplies(Layer.succeedContext(yield* Layer.build(host)));
	const client = makeClient({ notes: Notes }, { protocol: network.protocol, url: "memory://notes" });
	const breaks = Effect.sync(() => {
		broken = true;
	});
	return { breaks, holdsAnswer: network.holds("notes.remove"), watched: { activity: network.activity(client), app: client, sync: Effect.void } };
});

export type Removals = Effect.Success<typeof removals>;
export type NotesClient = Removals["watched"]["app"];
