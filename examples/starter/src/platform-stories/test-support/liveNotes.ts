import { Effect } from "effect";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { makeClient } from "@shivaedev/contract/makeClient.ts";
import type { httpVisitor } from "@shivaedev/test-story/server/httpVisitor.ts";
import { Notes } from "#generated/modules/notes/Notes.ts";

export const liveNotes = Effect.fn("PlatformStories.liveNotes")(function* ({
	protocol,
}: Pick<Effect.Success<ReturnType<typeof httpVisitor>>, "protocol">) {
	const { notes } = makeClient({ notes: Notes }, { protocol }).api;
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(value) => Effect.sync(() => value.dispose()),
	);
	return {
		list: AtomRegistry.toStreamResult(registry, notes.list.query()),
		note: (id: number) => AtomRegistry.toStreamResult(registry, notes.get.query({ id })),
	};
});
