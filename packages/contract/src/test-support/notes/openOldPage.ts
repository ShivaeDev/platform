import { Effect, Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Unauthorized } from "@shivaedev/errors/taxonomy.ts";
import { MaybeAuthenticated } from "@shivaedev/identity/middleware.ts";
import { answered } from "@shivaedev/test-story/server/answers.ts";
import { clientContract } from "#clientContract.ts";
import { makeClient } from "#makeClient.ts";
import type { Computer } from "#test/notes/openComputer.ts";
import { openRegistry, screenOf, sentence } from "#test/notes/screen.ts";

const text = { rejections: { Unauthorized }, success: Schema.String } as const;
const done = { rejections: { Unauthorized }, success: Schema.Void } as const;

// What the app's generator wrote before the deploy. Since then a command and a query are gone, two take other fields, and the lists answer in another shape.
const NotesBefore = clientContract({
	commands: ["archive", "write"],
	middleware: MaybeAuthenticated,
	name: "notes",
	payloads: { archive: { id: Schema.Number }, of: { person: Schema.String }, search: { word: Schema.String }, write: { text: Schema.String } },
	queries: ["lists", "mine", "of", "search"],
	wire: { archive: done, lists: { ...text, success: Schema.Array(Schema.String) }, mine: text, of: text, search: text, write: done },
});

export const openOldPage = Effect.fnUntraced(function* ({ runtime, url, webSocketConstructor }: Computer) {
	const registry = yield* openRegistry;
	const made = makeClient({ notes: NotesBefore }, { runtime, url: `${url}/rpc`, webSocketConstructor });
	const { notes } = made.api;
	const commands = { archive: notes.archive.run({ id: 1 }), write: notes.write.run({ text: "From before" }) };
	return {
		...screenOf(registry, {
			"a search": notes.search.query({ word: "milk" }),
			"alice's notes": notes.of.query({ person: "alice" }),
			"my lists": Atom.map(notes.lists.query(), AsyncResult.map(String)),
			"my notes": notes.mine.query(),
		}),
		sends: (command: keyof typeof commands) =>
			answered(
				Effect.suspend(() => AtomRegistry.getResult(registry, made.runtime.atom<void, unknown>(commands[command]))),
				sentence,
			),
	};
});
